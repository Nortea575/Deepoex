import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { link, lstat, open, readFile, rename, unlink } from 'node:fs/promises';

function document(path, content, info) {
  const bom = content.startsWith('\uFEFF');
  const text = bom ? content.slice(1) : content;
  const lines = [], breaks = [];
  for (const match of text.matchAll(/([^\r\n]*)(\r\n|\n|\r|$)/g)) {
    if (!match[0]) break;
    lines.push(match[1]);
    breaks.push(match[2]);
  }
  const endings = new Set(breaks);
  endings.delete('');
  const eol = endings.size > 1 ? 'mixed' : endings.has('\r\n') ? 'CRLF'
    : endings.has('\n') ? 'LF' : endings.has('\r') ? 'CR' : '';
  const view = { path, exists: info !== null, modified: info?.mtimeMs ?? null,
    bom, eol, finalBreak: !!breaks.at(-1), lines };
  return { content, view, breaks, mode: info?.mode };
}

async function readDocument(file) {
  let info;
  try {
    info = await lstat(file);
  } catch (error) {
    if (error.code === 'ENOENT') return document(file, '', null);
    throw error;
  }
  if (!info.isFile()) throw new Error('fileType', { cause: file });
  if (info.size > 1024 * 1024) throw new Error('tooLarge', { cause: file });
  const bytes = await readFile(file);
  let content;
  try {
    content = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch {
    throw new Error('badText', { cause: file });
  }
  if (content.includes('\0')) throw new Error('badText', { cause: file });
  return document(file, content, info);
}

// Longest common subsequence. One direction byte per changed-region cell;
// equal prefixes/suffixes (including completely identical files) cost no matrix.
function align(left, right) {
  const rows = [];
  let a = 0, b = 0, endA = left.length, endB = right.length;
  while (a < endA && b < endB && left[a] === right[b]) rows.push([++a, ++b, true]);
  while (endA > a && endB > b && left[endA - 1] === right[endB - 1]) { endA--; endB--; }
  const n = endA - a, m = endB - b;
  if (n * m > 16_000_000 || left.length + right.length > 40_000) throw new Error('tooLarge');
  const direction = new Uint8Array(n * m);
  const length = new Uint32Array(m + 1);
  for (let i = n - 1; i >= 0; i--) {
    let diagonal = 0;
    for (let j = m - 1; j >= 0; j--) {
      const below = length[j];
      if (left[a + i] === right[b + j]) length[j] = diagonal + 1;
      else if (below < length[j + 1]) {
        length[j] = length[j + 1];
        direction[i * m + j] = 2;
      } else direction[i * m + j] = 1;
      diagonal = below;
    }
  }
  // Zip unmatched lines for display only: adding on the left never implies
  // permission to remove the line visually opposite it on the right.
  function changes(untilA, untilB) {
    while (a < untilA || b < untilB) rows.push([a < untilA ? ++a : 0, b < untilB ? ++b : 0, false]);
  }
  const start = a;
  let i = 0, j = 0;
  while (i < n && j < m) {
    const step = direction[i * m + j];
    if (step === 1) i++;
    else if (step === 2) j++;
    else {
      changes(start + i, start + j);
      rows.push([++a, ++b, true]);
      i++; j++;
    }
  }
  changes(endA, endB);
  while (a < left.length) rows.push([++a, ++b, true]);
  return rows;
}

function comparison(source, target) {
  const left = source.view, right = target.view;
  const rows = align(left.lines, right.lines);
  let additions = 0, removals = 0;
  for (const [a, b, same] of rows) {
    if (!same && a) additions++;
    if (!same && b) removals++;
  }
  const kind = !left.exists ? 'noSource' : !right.exists ? 'create'
    : source.content === target.content ? 'same' : additions || removals ? 'different' : 'format';
  return { left, right, rows, additions, removals, kind };
}

function merge(source, target, picks) {
  if (!Array.isArray(picks) || !picks.length) throw new Error('badSelection');
  const changes = new Set(picks);
  const out = [];
  const eol = target.breaks.find(Boolean) || source.breaks.find(Boolean) || '\n';
  const left = source.view.lines, right = target.view.lines;
  let additions = [], original = [], removals = 0;
  // Within a change block, fill explicit removals first. For pure additions
  // keep the two paragraphs intact instead of interleaving their lines.
  function flush() {
    if (!original.length && !additions.length) return;
    let next = 0;
    if (!removals) out.push(...additions);
    for (const line of original) {
      if (line) out.push(line);
      else if (--removals === 0) out.push(...additions.slice(next));
      else if (next < additions.length) out.push(additions[next++]);
    }
    additions = []; original = [];
  }
  for (const [a, b, same] of align(left, right)) {
    if (same) {
      flush();
      out.push([right[b - 1], target.breaks[b - 1]]);
      continue;
    }
    if (a && changes.delete('+' + a)) additions.push([left[a - 1], source.breaks[a - 1] ? eol : '']);
    if (b && changes.delete('-' + b)) {
      removals++;
      original.push(null);
    } else if (b) {
      original.push([right[b - 1], target.breaks[b - 1]]);
    }
  }
  flush();
  if (changes.size) throw new Error('badSelection');
  const bom = target.view.exists ? target.view.bom : source.view.bom;
  return (bom ? '\uFEFF' : '') + out.map(([text, ending], index) =>
    text + (ending || (index + 1 < out.length ? eol : ''))).join('');
}

export function createRules(sourceFile, targetFile) {
  // A proof binds a confirmation to exactly the bytes that were previewed.
  // No editable file paths, replacement text or persistent tokens cross the RPC.
  const key = randomBytes(32);
  let writing = false;

  async function snapshot() {
    const [source, target] = await Promise.all([readDocument(sourceFile), readDocument(targetFile)]);
    const version = createHash('sha256').update(JSON.stringify([
      source.view.modified, source.content, target.view.modified, target.content,
    ])).digest('hex');
    return { source, target, version };
  }

  async function compare() {
    const { source, target, version } = await snapshot();
    return { ...comparison(source, target), version };
  }

  async function plan(input) {
    const { source, target, version } = await snapshot();
    if (input?.version !== version) throw new Error('changed');
    if (!source.view.exists) throw new Error('noSource');
    if (input.mode !== 'all' && input.mode !== 'selected') throw new Error('badSelection');
    const result = input.mode === 'all' ? source.content : merge(source, target, input.picks);
    if (target.view.exists && result === target.content) throw new Error('noChanges');
    if (Buffer.byteLength(result) > 1024 * 1024) throw new Error('tooLarge');
    const proof = createHmac('sha256', key).update(version).update(input.mode).update(result).digest('hex');
    return { result, target, proof, version };
  }

  async function preview(input) {
    const { result, target, proof } = await plan(input);
    return { ...comparison(document(targetFile, result), target), proof };
  }

  async function confirm(input, signal) {
    if (writing) throw new Error('inProgress');
    writing = true;
    try {
      const { result, target, proof, version } = await plan(input);
      if (input.proof !== proof) throw new Error('expired');
      signal.throwIfAborted();
      const tmp = `${targetFile}.${randomUUID()}.tmp`;
      const handle = await open(tmp, 'wx', target.view.exists ? target.mode & 0o777 : 0o600);
      let staged = true;
      try {
        try {
          await handle.writeFile(result, 'utf8');
          await handle.sync();
        } finally {
          await handle.close();
        }
        if ((await snapshot()).version !== version) throw new Error('changed');
        signal.throwIfAborted();
        if (target.view.exists) {
          await rename(tmp, targetFile);
          staged = false;
        } else {
          // A newly created DSH file must not replace a concurrent creation.
          await link(tmp, targetFile);
        }
      } finally {
        if (staged) await unlink(tmp);
      }
      return await compare();
    } finally {
      writing = false;
    }
  }
  return { compare, preview, confirm };
}

export function createFileEditor(resolveTarget) {
  const key = randomBytes(32);
  let writing = false;

  async function snapshot(id) {
    const targetInfo = await resolveTarget(id);
    const target = await readDocument(targetInfo.file);
    const version = createHash('sha256').update(JSON.stringify([
      id, targetInfo.workspaceVersion, targetInfo.file, target.view.modified, target.content,
    ])).digest('hex');
    return { ...targetInfo, target, version };
  }

  async function read(id) {
    const { workspace, target, version, workspaceVersion } = await snapshot(id);
    return { workspace, file: target.view, content: target.content, version, workspaceVersion };
  }

  async function preview(input) {
    if (typeof input?.content !== 'string') throw new Error('badText');
    if (input.content.includes('\0')) throw new Error('badText');
    if (Buffer.byteLength(input.content) > 1024 * 1024) throw new Error('tooLarge');
    const { target, version, workspaceVersion, file } = await snapshot(input.workspaceId);
    if (input.workspaceVersion !== workspaceVersion || input.version !== version) throw new Error('changed');
    const planned = document(file, input.content, { mode: target.view.exists ? target.mode : null });
    const proof = createHmac('sha256', key).update(version).update(workspaceVersion).update(input.content).digest('hex');
    return { workspaceId: input.workspaceId, file: target.view, planned: planned.view,
      content: input.content, version, workspaceVersion, proof };
  }

  async function confirm(input, signal) {
    if (writing) throw new Error('inProgress');
    if (typeof input?.workspaceId !== 'string' || typeof input.workspaceVersion !== 'string' ||
        typeof input.version !== 'string' || typeof input.proof !== 'string') throw new Error('badSelection');
    writing = true;
    try {
      const { file, target, version, workspaceVersion } = await snapshot(input.workspaceId);
      if (input.workspaceVersion !== workspaceVersion || input.version !== version) throw new Error('changed');
      if (typeof input.content !== 'string' || input.content.includes('\0')) throw new Error('badText');
      if (Buffer.byteLength(input.content) > 1024 * 1024) throw new Error('tooLarge');
      const proof = createHmac('sha256', key).update(version).update(workspaceVersion).update(input.content).digest('hex');
      if (input.proof !== proof) throw new Error('expired');
      signal.throwIfAborted();
      const tmp = `${file}.${randomUUID()}.tmp`;
      const handle = await open(tmp, 'wx', target.view.exists ? target.mode & 0o777 : 0o600);
      let staged = true;
      try {
        try {
          await handle.writeFile(input.content, 'utf8');
          await handle.sync();
        } finally {
          await handle.close();
        }
        const current = await snapshot(input.workspaceId);
        if (current.version !== version || current.workspaceVersion !== workspaceVersion) throw new Error('changed');
        signal.throwIfAborted();
        if (target.view.exists) {
          await rename(tmp, file);
          staged = false;
        } else {
          await link(tmp, file);
        }
      } finally {
        if (staged) await unlink(tmp);
      }
      return await read(input.workspaceId);
    } finally {
      writing = false;
    }
  }

  return { read, preview, confirm };
}

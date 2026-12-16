import { createHash, randomUUID } from 'node:crypto';
import { copyFileSync, constants, lstatSync, readFileSync, readdirSync, realpathSync, renameSync, unlinkSync, rmdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';

const validId = /^[a-zA-Z0-9_-]{1,180}$/;
const generation = /^session(?:\.v[1234])?\.jsonl(?:\.zstd)?$/;
const idleTimeout = 30_000;
function check(ok, code = 'deleteLayout') { if (!ok) throw new Error(code); }

// Never follow a junction, symlink or hard link when selecting a deletion target.
function verify(path, directory = false) {
  const stat = lstatSync(path);
  check((directory ? stat.isDirectory() : stat.isFile() && stat.nlink === 1) && realpathSync.native(path) === path);
}

function inspectFiles({ home, project, id }) {
  check(resolve(home) === home && /^(?:_no-cwd|--[A-Za-z0-9._~-]+--)$/.test(project) && validId.test(id));
  const root = join(home, 'sessions'), storage = join(home, 'storages');
  verify(root, true); verify(storage, true);
  const names = [];
  for (const folder of readdirSync(root, { withFileTypes: true })) {
    check(folder.name !== '.segments' && !folder.isSymbolicLink());
    if (!folder.isDirectory()) continue;
    for (const child of readdirSync(join(root, folder.name), { withFileTypes: true })) {
      check(!child.isSymbolicLink());
      if (child.isDirectory()) names.push(folder.name + '/' + child.name);
    }
  }
  const dir = join(root, project, id);
  check(names.includes(project + '/' + id)); verify(dir, true);
  const logs = readdirSync(dir).sort();
  check(logs.length && logs.every(name => generation.test(name)));
  const hash = createHash('sha256').update(JSON.stringify([home, project, id, names.sort()]));
  const files = logs.map(name => join(dir, name));
  for (const path of files) {
    verify(path);
    const stat = lstatSync(path, { bigint: true });
    hash.update(JSON.stringify([basename(path), String(stat.ino), String(stat.mtimeNs), String(stat.size)]));
  }
  const entries = readdirSync(storage);
  const updates = [];
  // The JSON per-record migration retains the original single-unit snapshot.
  if (entries.includes('session_projcache.json')) {
    const path = join(storage, 'session_projcache.json'); verify(path);
    const data = JSON.parse(readFileSync(path, 'utf8'));
    check(data.unit.name === 'session_projcache' && [3, 4, 5, 6, 7].includes(data.unit.version));
    const records = data.tables.sessions;
    check(records && typeof records === 'object' && !Array.isArray(records));
    if (Object.hasOwn(records, id)) {
      delete records[id];
      updates.push({ path, data });
    }
  }
  const cache = join(storage, 'session_projcache', 'sessions');
  if (entries.includes('session_projcache')) {
    verify(dirname(cache), true);
    if (readdirSync(dirname(cache)).includes('sessions')) {
      verify(cache, true);
      for (const name of readdirSync(cache)) {
        if (name !== id + '.json' && !name.startsWith(id + '.json.bak.')) continue;
        const path = join(cache, name); verify(path); files.push(path);
      }
    }
  }
  return { fingerprint: hash.digest('hex'), files, dir, updates };
}

async function createDeletePlan(ctx, input, signal) {
  const id = input?.sessionId;
  check(typeof id === 'string' && validId.test(id));
  const rows = await ctx.get('sessionPersistence').list({ signal });
  signal.throwIfAborted();
  const targets = rows.filter(row => row.header.id === id);
  check(targets.length === 1 && targets[0].location?.kind === 'jsonl');
  const path = targets[0].location.path;
  const project = basename(dirname(dirname(path)));
  const home = dirname(dirname(dirname(dirname(path))));
  check(path === join(home, 'sessions', project, id, basename(path)) && generation.test(basename(path)));
  const plan = { home, project, id };
  plan.fingerprint = inspectFiles(plan).fingerprint;
  return plan;
}

export async function deleteSession(ctx, input, signal) {
  const plan = await createDeletePlan(ctx, input, signal);
  signal.throwIfAborted();
  const agents = ctx.get('agents');
  const sessions = ctx.get('sessions');
  const agent = agents?.get(plan.id);
  const session = sessions?.get(plan.id);
  if (agent !== undefined || session !== undefined) {
    const timeout = AbortSignal.timeout(idleTimeout);
    const waitSignal = AbortSignal.any([signal, timeout]);
    let onAbort;
    const aborted = new Promise((_, reject) => {
      onAbort = () => reject(signal.aborted ? signal.reason : new Error('sessionBusy'));
      waitSignal.addEventListener('abort', onAbort, { once: true });
    });
    try {
      agent?.cancel({ kind: 'user' }, { keepInbox: true });
      if (agent) await Promise.race([agent.whenIdle(), aborted]);
      const seq = session?.seq;
      if (session) await Promise.race([sessions.flush(session), aborted]);
      signal.throwIfAborted();
      check(!timeout.aborted, 'sessionBusy');
      check(agents?.get(plan.id) === agent && agent?.status !== 'running' &&
        sessions?.get(plan.id) === session && session?.seq === seq, 'sessionBusy');
      // Cancellation may have appended closing events. Revalidate the same target.
      plan.fingerprint = inspectFiles(plan).fingerprint;
    } finally {
      waitSignal.removeEventListener('abort', onAbort);
    }
  }
  const deleted = executeDelete(plan);
  for (const workspace of ctx.workspaceRegistry.list()) {
    if (workspace.sessionIds.includes(plan.id)) await workspace.detachSession(plan.id);
  }
  await ctx.workspaceRegistry.unarchiveSession(plan.id);
  await ctx.workspaceRegistry.unpinSession(plan.id);
  return { deleted, live: agent !== undefined || session !== undefined };
}

export function executeDelete(plan) {
  const { fingerprint, dir, files, updates } = inspectFiles(plan);
  check(fingerprint === plan.fingerprint, 'Session changed / 会话已变化，请重新确认');
  const staged = [], prepared = [];
  try {
    for (const { path, data } of updates) {
      const temp = path + '.' + randomUUID() + '.tmp';
      const backup = temp + '.previous';
      writeFileSync(temp, JSON.stringify(data, null, 2) + '\n', { flag: 'wx', flush: true });
      const entry = { path, temp, backup }; prepared.push(entry);
      copyFileSync(path, backup, constants.COPYFILE_EXCL);
      entry.saved = true;
    }
    for (const file of files) {
      const stage = file + '.' + randomUUID() + '.deleting';
      renameSync(file, stage); staged.push([file, stage]);
    }
    for (const entry of prepared) {
      renameSync(entry.temp, entry.path); entry.published = true;
    }
  } catch (error) {
    for (const entry of prepared.reverse()) {
      if (entry.published) renameSync(entry.backup, entry.path);
      else {
        unlinkSync(entry.temp);
        if (entry.saved) unlinkSync(entry.backup);
      }
    }
    for (const [file, stage] of staged.reverse()) renameSync(stage, file);
    throw error;
  }
  for (const entry of prepared) unlinkSync(entry.backup);
  for (const [, stage] of staged) unlinkSync(stage);
  rmdirSync(dir);
  return plan.id;
}

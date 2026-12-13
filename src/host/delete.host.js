import { createHash, randomUUID } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { copyFileSync, constants, lstatSync, readFileSync, readdirSync, realpathSync, renameSync, unlinkSync, rmdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(import.meta.url);
const validId = /^[a-zA-Z0-9_-]{1,180}$/;
const generation = /^session(?:\.v[1234])?\.jsonl(?:\.zstd)?$/;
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
  if (entries.includes('schedule.json')) {
    const path = join(storage, 'schedule.json'); verify(path);
    const data = JSON.parse(readFileSync(path, 'utf8'));
    check(data.unit.name === 'schedule' && [1, 2].includes(data.unit.version));
    check(!JSON.stringify(data.tables.tasks).includes(JSON.stringify(id)), 'deleteRelated');
  }
  const workspace = join(storage, 'workspace.json'); verify(workspace);
  const data = JSON.parse(readFileSync(workspace, 'utf8'));
  check(data.unit.name === 'workspace' && data.unit.version === 2 && data.global.initialized && !data.global.pendingMutation);
  const lists = Object.values(data.tables.workspaces).map(row => row.sessionIds);
  check(lists.flat().filter(value => value === id).length <= 1);
  let changed = false;
  for (const list of [...lists, data.global.archivedSessionIds ?? [], data.global.pinnedSessionIds ?? []]) {
    check(Array.isArray(list));
    const index = list.indexOf(id);
    if (index >= 0) { list.splice(index, 1); changed = true; }
    check(!list.includes(id));
  }
  if (changed) updates.push({ path: workspace, data });
  return { fingerprint: hash.digest('hex'), files, dir, updates };
}

// Preflight is read-only. Neither the Web process nor an apply hook deletes files.
export async function createDeletePlan(ctx, input, signal) {
  const id = input?.sessionId;
  check(typeof id === 'string' && validId.test(id));
  const config = ctx.get('storageDomain')?.config;
  check(config);
  check(['workspace', 'session_projcache', 'schedule'].every(name => (config.routes?.[name] ?? config.backend) === 'json'));
  check(ctx.get('sessionQuery')?.config?.path === ':memory:');
  const activity = await ctx.waterfall('workspace/session-activity', { sessionId: id }, () => Promise.resolve([]));
  check(!activity.length, 'deleteBusy');
  const rows = await ctx.get('sessionPersistence').list({ signal });
  signal.throwIfAborted();
  const targets = rows.filter(row => row.header.id === id);
  check(targets.length === 1 && targets[0].location?.kind === 'jsonl');
  check(!rows.some(row => row.header.parentSession === id) && !['subagent','side'].includes(targets[0].header.origin), 'deleteRelated');
  const path = targets[0].location.path;
  const project = basename(dirname(dirname(path)));
  const home = dirname(dirname(dirname(dirname(path))));
  check(path === join(home, 'sessions', project, id, basename(path)) && generation.test(basename(path)));
  check(resolve(ctx.get('storage').backend.get('json').root) === join(home, 'storages'));
  const plan = { home, project, id, pid: process.pid };
  plan.fingerprint = inspectFiles(plan).fingerprint;
  return Buffer.from(JSON.stringify(plan)).toString('base64url');
}

let queued = false;
export async function prepareDelete(ctx, input, signal) {
  const token = await createDeletePlan(ctx, input, signal);
  signal.throwIfAborted();
  check(!queued, 'deleteQueued');
  queued = true;
  try {
    // Launch only the machine installation, never a workspace-local executable.
    const node = join(process.env.ProgramFiles, 'nodejs', 'node.exe');
    verify(node); verify(script);
    const child = spawn(node, [script, '--wait-delete', token], {
      cwd: dirname(script), detached: true, windowsHide: true, stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
      env: { SystemRoot: process.env.SystemRoot, TEMP: process.env.TEMP, TMP: process.env.TMP }
    });
    await new Promise((resolveReady, reject) => {
      const timer = setTimeout(() => { child.kill(); reject(Error('workerTimeout')); }, 8000);
      child.once('error', error => { clearTimeout(timer); reject(error); });
      child.once('exit', () => { clearTimeout(timer); queued = false; reject(Error('workerExit')); });
      child.once('message', message => {
        clearTimeout(timer);
        if (message !== 'ready' || signal.aborted) { child.kill(); reject(Error('cancelled')); return; }
        child.send('commit', error => {
          if (error) { child.kill(); reject(error); return; }
          child.disconnect(); child.unref(); resolveReady();
        });
      });
    });
    return { queued: true };
  } catch (error) {
    queued = false; signal.throwIfAborted();
    return { command: `node '${script.replaceAll("'", "''")}' --delete-offline ${token}` };
  }
}

function waitForExit(token) {
  const plan = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));
  const until = Date.now() + 30 * 60 * 1000;
  const timer = setInterval(() => {
    if (Date.now() >= until) { clearInterval(timer); return; }
    try { process.kill(plan.pid, 0); }
    catch (error) {
      clearInterval(timer);
      if (error.code !== 'ESRCH') throw error;
      // Let Desktop helper processes finish. A restart or concurrent Host vetoes deletion.
      setTimeout(() => executeOffline(token), 3000);
    }
  }, 1000);
}

function requireOffline(pid) {
  check(process.platform === 'win32' && Number.isSafeInteger(pid) && pid > 0);
  const query = `Get-CimInstance Win32_Process -ErrorAction Stop | Where-Object { $_.ProcessId -ne ${process.pid} -and ($_.ProcessId -eq ${pid} -or $_.Name -eq 'DeepSeek Harness.exe' -or ($_.Name -match '^(node|dsh|electron)\\.exe$' -and ($_.Name -eq 'dsh.exe' -or $_.CommandLine -match '\\bdsh\\b|DeepSeek Harness'))) } | Select-Object -ExpandProperty ProcessId`;
  const running = execFileSync(join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'), ['-NoProfile','-NonInteractive','-Command', query], { encoding: 'utf8', windowsHide: true, timeout: 8000 });
  check(!running.trim(), 'Exit DSH completely first / 请先完全退出 DSH');
}

export function executeOffline(token, offline = requireOffline) {
  const plan = JSON.parse(Buffer.from(token, 'base64url').toString('utf8'));
  offline(plan.pid);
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

if (process.argv[1] && resolve(process.argv[1]) === script) {
  if (process.argv[2] === '--delete-offline') console.log('Deleted / 已删除:', executeOffline(process.argv[3]));
  if (process.argv[2] === '--wait-delete' && process.send) {
    process.once('message', message => { if (message === 'commit') waitForExit(process.argv[3]); });
    process.send('ready');
  }
}

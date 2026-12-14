import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { channel } from 'node:diagnostics_channel';
import { once } from 'node:events';
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdirSync, mkdtempSync, realpathSync, readFileSync, writeFileSync, existsSync, rmSync, linkSync, lstatSync } from 'node:fs';
import vm from 'node:vm';
import { prepareDelete, createDeletePlan, executeOffline } from '../src/host/delete.host.js';

const base = tmpdir();
const id = 'session-123', other = id + '-2';
function fake(t) {
  const home = realpathSync.native(mkdtempSync(join(base, 'delete-test-')));
  t.after(() => {
    assert.ok(home.startsWith(join(realpathSync.native(base), 'delete-test-')));
    rmSync(home, { recursive: true });
  });
  const storage = join(home, 'storages');
  const cache = join(storage, 'session_projcache', 'sessions');
  mkdirSync(cache, { recursive: true });
  const rows = [id, other].map(key => {
    const dir = join(home, 'sessions', '--demo--', key);
    mkdirSync(dir, { recursive: true });
    const path = join(dir, 'session.v3.jsonl.zstd');
    writeFileSync(path, 'fake'); writeFileSync(join(dir, 'session.jsonl.zstd'), 'old');
    writeFileSync(join(cache, key + '.json'), '{}');
    return { header: { id: key }, location: { kind: 'jsonl', path } };
  });
  const workspace = join(storage, 'workspace.json');
  writeFileSync(workspace, JSON.stringify({ unit: { name: 'workspace', version: 2 }, global: { initialized: true, archivedSessionIds: [id], pinnedSessionIds: [other] }, tables: { workspaces: { a: { sessionIds: [other, id] } } } }));
  const ctx = { get(name) { return this[name]; }, storageDomain: { config: { backend: 'json' } }, storage: { backend: { get: () => ({ root: storage }) } }, sessionQuery: { config: { path: ':memory:' } }, sessionPersistence: { list: async () => rows }, waterfall: async () => [] };
  const prepare = async (sessionId = id) => createDeletePlan(ctx, { sessionId }, new AbortController().signal);
  return { rows, ctx, prepare, workspace, storage, cache };
}
test('read-only command; offline removes all generations, exact cache and indexes, preserving siblings', async t => {
  const { prepare, rows, workspace, cache } = fake(t);
  const token = await prepare();
  assert.ok(existsSync(rows[0].location.path));
  assert.throws(() => executeOffline(token, () => { throw Error('running'); }), /running/);
  assert.equal(executeOffline(token, pid => assert.equal(pid, process.pid)), id);
  assert.ok(!existsSync(join(rows[0].location.path, '..')));
  assert.ok(!existsSync(join(cache, id + '.json')));
  assert.ok(existsSync(join(cache, other + '.json')) && existsSync(rows[1].location.path));
  const data = JSON.parse(readFileSync(workspace));
  assert.deepEqual(data.global.archivedSessionIds, []);
  assert.deepEqual(data.global.pinnedSessionIds, [other]);
  assert.deepEqual(data.tables.workspaces.a.sessionIds, [other]);
  assert.throws(() => executeOffline(token, () => {}));
});
test('reject active sessions, children, traversal, unsupported providers and schedule links', async t => {
  const { prepare, ctx, rows, storage } = fake(t);
  await assert.rejects(prepare('../x'), /deleteLayout/);
  ctx.waterfall = async () => ['active']; await assert.rejects(prepare(), /deleteBusy/);
  ctx.waterfall = async () => []; rows[1].header.parentSession = id; await assert.rejects(prepare(), /deleteRelated/);
  delete rows[1].header.parentSession; rows[0].location.kind = 'sqlite'; await assert.rejects(prepare(), /deleteLayout/);
  rows[0].location.kind = 'jsonl'; ctx.sessionQuery.config.path = 'custom'; await assert.rejects(prepare(), /deleteLayout/);
  ctx.sessionQuery.config.path = ':memory:'; writeFileSync(join(storage, 'schedule.json'), JSON.stringify({ unit: { name: 'schedule', version: 2 }, tables: { tasks: { a: { sessionId: id } } } }));
  await assert.rejects(prepare(), /deleteRelated/);
});
test('reject changed logs, new forks and hard links', async t => {
  const { prepare, rows, workspace, cache } = fake(t);
  const before = readFileSync(workspace); const token = await prepare();
  writeFileSync(rows[0].location.path, 'changed');
  assert.throws(() => executeOffline(token, () => {}), /changed/);
  const fresh = await prepare(); mkdirSync(join(rows[1].location.path, '..', '..', 'new-child'));
  assert.throws(() => executeOffline(fresh, () => {}), /changed/);
  linkSync(rows[0].location.path, join(cache, 'alias')); await assert.rejects(prepare(), /deleteLayout/);
  assert.deepEqual(readFileSync(workspace), before);
});
test('native row, cancel and explicit confirmation only', async () => {
  const slots = {}, calls = [];
  const ctx = { effect: fn => fn(), locale: { register() {} }, connection: { rpc: { call: async (...args) => { calls.push(args); return { ok: true, value: { queued: true } }; } } }, slots: { inject: (_, fn) => fn(), register: ({ name }, fn) => { slots[name] = fn; } } };
  vm.runInNewContext(readFileSync(new URL('../src/client/controls.client.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../src/client/delete.client.js', import.meta.url), 'utf8') + '\ninstallDelete(ctx)', { ctx, channel: '/test', require: () => ({}), React: { useRef: () => ({ current: null }), useLayoutEffect() {}, useSyncExternalStore: (_, get) => get() }, h: (_, props, ...children) => ({ props, children }), AbortController });
  const t = k => k; const open = slots['sidebar.workspaces.session.menu.item']({ sessionId: id, displayTitle: 'Demo', useMenuOpenState: () => [true, () => {}], t }).props.onClick;
  const dialog = () => slots['shell.overlay']({ t }).children[1];
  open(); dialog().children.at(-1).children[0].props.onClick(); assert.equal(dialog(), null); assert.equal(calls.length, 0);
  open(); await dialog().children.at(-1).children[1].props.onClick();
  assert.equal(calls[0][1], 'prepareDelete'); assert.equal(calls[0][2].sessionId, id);
  assert.equal(dialog().children[3].children[0], 'queued');
});
const nodePath = process.platform === 'win32' && join(process.env.ProgramFiles, 'nodejs', 'node.exe');
const workerAvailable = nodePath && existsSync(nodePath) && realpathSync.native(nodePath) === nodePath
  && lstatSync(nodePath).nlink === 1;
test('real detached Node acknowledges a command, never deletes while host lives', {
  timeout: 12000, skip: workerAvailable ? false : 'No standalone Windows Node installation at the default path',
}, async t => {
  const { ctx, rows } = fake(t);
  const events = channel('child_process');
  let worker;
  function capture({ process }) { worker = process; }
  events.subscribe(capture);
  try {
    const reply = await prepareDelete(ctx, { sessionId: id }, new AbortController().signal);
    assert.deepEqual(reply, { queued: true });
    assert.ok(worker?.pid);
    await assert.rejects(prepareDelete(ctx, { sessionId: id }, new AbortController().signal), /deleteQueued/);
    assert.ok(existsSync(rows[0].location.path));
  } finally {
    events.unsubscribe(capture);
    if (worker?.pid && worker.exitCode === null && !worker.signalCode) {
      worker.ref(); const exit = once(worker, 'exit'); worker.kill(); await exit;
    }
  }
});
for (const includeTarget of [true, false]) {
  test(`v4 and v3 together; legacy cache contains target = ${includeTarget}`, async t => {
    const { rows, storage, prepare, cache, workspace } = fake(t);
    const path = join(rows[0].location.path, '..', 'session.v4.jsonl.zstd');
    writeFileSync(path, 'v4 fake'); rows[0].location.path = path;
    const legacy = join(storage, 'session_projcache.json');
    const sessions = { [other]: { preserved: true } };
    if (includeTarget) sessions[id] = { remove: true };
    const original = JSON.stringify({ unit: { name: 'session_projcache', version: 3 }, global: null, tables: { sessions } });
    writeFileSync(legacy, original);
    if (!includeTarget) {
      const data = JSON.parse(readFileSync(workspace));
      data.global.archivedSessionIds = []; data.tables.workspaces.a.sessionIds = [other];
      writeFileSync(workspace, JSON.stringify(data));
    }
    const before = readFileSync(workspace); const token = await prepare();
    assert.equal(readFileSync(legacy, 'utf8'), original);
    executeOffline(token, () => {});
    assert.deepEqual(JSON.parse(readFileSync(legacy)).tables.sessions, { [other]: { preserved: true } });
    if (!includeTarget) {
      assert.equal(readFileSync(legacy, 'utf8'), original);
      assert.deepEqual(readFileSync(workspace), before);
    }
    assert.ok(!existsSync(path) && !existsSync(join(cache, id + '.json')));
    assert.ok(existsSync(rows[1].location.path) && existsSync(join(cache, other + '.json')));
  });
}
test('process guard ignores worker and probe, detects actual host, desktop and CLI', { skip: process.platform !== 'win32' }, () => {
  const source = readFileSync(new URL('../src/host/delete.host.js', import.meta.url), 'utf8');
  const query = vm.runInNewContext(source.match(/const query = (`[^`]+`);/)[1], { process: { pid: 101 }, pid: 102 });
  const fakeProcesses = [
    [101, 'node.exe', 'node ./delete.host.js --wait-delete'],
    [102, 'other.exe', 'target pid'], [103, 'DeepSeek Harness.exe', 'desktop'],
    [104, 'node.exe', 'node dsh web'], [105, 'powershell.exe', 'Get-CimInstance DeepSeek Harness'],
    [106, 'node.exe', 'unrelated'], [107, 'dsh.exe', 'cli']
  ];
  const command = query.replace('Get-CimInstance Win32_Process -ErrorAction Stop', `ConvertFrom-Json -InputObject '${JSON.stringify(fakeProcesses.map(([ProcessId, Name, CommandLine]) => ({ ProcessId, Name, CommandLine })))}' | ForEach-Object { $_ }`);
  const result = execFileSync(join(process.env.SystemRoot, 'System32/WindowsPowerShell/v1.0/powershell.exe'), ['-NoProfile', '-NonInteractive', '-Command', command], { encoding: 'utf8' });
  assert.deepEqual(result.trim().split(/\s+/), ['102', '103', '104', '107']);
});

import { tmpdir } from 'node:os';
import test from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { mkdirSync, mkdtempSync, realpathSync, readFileSync, writeFileSync, existsSync, rmSync, linkSync } from 'node:fs';
import vm from 'node:vm';
import { deleteSession } from '../src/host/delete.host.js';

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
  function mutateWorkspace(fn) {
    const data = JSON.parse(readFileSync(workspace));
    fn(data);
    writeFileSync(workspace, JSON.stringify(data));
  }
  const ctx = {
    get(name) { return this[name]; },
    sessionPersistence: { list: async () => rows },
    workspaceRegistry: {
      list: () => Object.values(JSON.parse(readFileSync(workspace)).tables.workspaces).map(row => ({
        get sessionIds() { return row.sessionIds; },
        async detachSession(sessionId) { mutateWorkspace(data => { row.sessionIds = row.sessionIds.filter(value => value !== sessionId); data.tables.workspaces.a = row; }); },
      })),
      async unarchiveSession(sessionId) { mutateWorkspace(data => { data.global.archivedSessionIds = data.global.archivedSessionIds.filter(value => value !== sessionId); }); },
      async unpinSession(sessionId) { mutateWorkspace(data => { data.global.pinnedSessionIds = data.global.pinnedSessionIds.filter(value => value !== sessionId); }); },
    },
  };
  const remove = async (sessionId = id) => deleteSession(ctx, { sessionId }, new AbortController().signal);
  return { rows, ctx, remove, workspace, storage, cache };
}
test('confirmation deletes immediately, removing target logs and indexes while preserving siblings', async t => {
  const { remove, rows, workspace, cache } = fake(t);
  assert.deepEqual(await remove(), { deleted: id, live: false });
  assert.ok(!existsSync(join(rows[0].location.path, '..')));
  assert.ok(!existsSync(join(cache, id + '.json')));
  assert.ok(existsSync(join(cache, other + '.json')) && existsSync(rows[1].location.path));
  const data = JSON.parse(readFileSync(workspace));
  assert.deepEqual(data.global.archivedSessionIds, []);
  assert.deepEqual(data.global.pinnedSessionIds, [other]);
  assert.deepEqual(data.tables.workspaces.a.sessionIds, [other]);
});
test('stops and waits for a live agent before deleting its files', async t => {
  const { remove, ctx, rows } = fake(t);
  let release;
  const idle = new Promise(resolve => { release = resolve; });
  let markWaiting;
  const waiting = new Promise(resolve => { markWaiting = resolve; });
  const events = [];
  const agent = {
    status: 'running',
    cancel(cause, options) { events.push(['cancel', cause.kind, options.keepInbox]); },
    whenIdle() { events.push('wait'); markWaiting(); return idle; },
  };
  ctx.agents = { get: value => value === id ? agent : undefined };
  const session = { seq: 1 };
  ctx.sessions = {
    get: value => value === id ? session : undefined,
    async flush(value) {
      assert.equal(value, session);
      assert.ok(existsSync(rows[0].location.path));
      writeFileSync(rows[0].location.path, 'final log');
    },
  };
  const pending = remove();
  await waiting;
  assert.deepEqual(events, [['cancel', 'user', true], 'wait']);
  assert.ok(existsSync(rows[0].location.path));
  agent.status = 'idle';
  release();
  assert.deepEqual(await pending, { deleted: id, live: true });
  assert.ok(!existsSync(join(rows[0].location.path, '..')));
});
test('does not delete when a live session resumes work during the flush', async t => {
  const { remove, ctx, rows } = fake(t);
  const agent = { status: 'idle', cancel() {}, async whenIdle() {} };
  const session = { seq: 1 };
  ctx.agents = { get: () => agent };
  ctx.sessions = { get: () => session, async flush() { session.seq++; } };
  await assert.rejects(remove(), /sessionBusy/);
  assert.ok(existsSync(rows[0].location.path));
});
test('does not delete if the request is aborted while waiting for idle', async t => {
  const { ctx, rows } = fake(t);
  const controller = new AbortController();
  ctx.agents = { get: () => ({ cancel() {}, whenIdle() {
    controller.abort(new Error('request aborted'));
    return new Promise(() => {});
  } }) };
  await assert.rejects(deleteSession(ctx, { sessionId: id }, controller.signal), /request aborted/);
  assert.ok(existsSync(rows[0].location.path));
});
test('keeps logs when the idle deadline expires', async t => {
  const { ctx, remove, rows } = fake(t);
  const deadline = new AbortController();
  t.mock.method(AbortSignal, 'timeout', ms => {
    assert.equal(ms, 30_000);
    return deadline.signal;
  });
  ctx.agents = { get: () => ({ cancel() {}, whenIdle() {
    deadline.abort();
    return new Promise(() => {});
  } }) };
  await assert.rejects(remove(), /sessionBusy/);
  assert.ok(existsSync(rows[0].location.path));
});
test('deletes associated sessions and scheduled tasks, while rejecting invalid ids and providers', async t => {
  const invalid = fake(t);
  await assert.rejects(invalid.remove('../x'), /deleteLayout/);
  invalid.rows[0].location.kind = 'sqlite';
  await assert.rejects(invalid.remove(), /deleteLayout/);

  const linked = fake(t);
  linked.rows[1].header.parentSession = id;
  writeFileSync(join(linked.storage, 'schedule.json'), JSON.stringify({ unit: { name: 'schedule', version: 2 }, tables: { tasks: { a: { sessionId: id } } } }));
  assert.deepEqual(await linked.remove(), { deleted: id, live: false });
});
test('reject hard-linked target logs', async t => {
  const { remove, rows, cache } = fake(t);
  linkSync(rows[0].location.path, join(cache, 'alias'));
  await assert.rejects(remove(), /deleteLayout/);
});
test('native row, cancel and one explicit confirmation', async () => {
  const slots = {}, calls = [];
  const ctx = { effect: fn => fn(), locale: { register() {} }, sessions: { refresh: async () => {} }, connection: { rpc: { call: async (...args) => { calls.push(args); return { ok: true, value: { deleted: true } }; } } }, slots: { inject: (_, fn) => fn(), register: ({ name }, fn) => { slots[name] = fn; } } };
  vm.runInNewContext(readFileSync(new URL('../src/client/controls.client.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../src/client/delete.client.js', import.meta.url), 'utf8') + '\ninstallDelete(ctx)', { ctx, channel: '/test', require: () => ({}), React: { useRef: () => ({ current: null }), useLayoutEffect() {}, useSyncExternalStore: (_, get) => get() }, h: (_, props, ...children) => ({ props, children }), AbortController });
  const t = k => k; const open = slots['sidebar.workspaces.session.menu.item']({ sessionId: id, displayTitle: 'Demo', useMenuOpenState: () => [true, () => {}], t }).props.onClick;
  const dialog = () => slots['shell.overlay']({ t }).children[1];
  open(); dialog().children.at(-1).children[0].props.onClick(); assert.equal(dialog(), null); assert.equal(calls.length, 0);
  open(); await dialog().children.at(-1).children[1].props.onClick();
  assert.equal(calls[0][1], 'deleteSession'); assert.equal(calls[0][2].sessionId, id);
  assert.equal(dialog().children[3].children[0], 'deleted');
});
for (const includeTarget of [true, false]) {
  test(`v4 and v3 together; legacy cache contains target = ${includeTarget}`, async t => {
    const { rows, storage, remove, cache, workspace } = fake(t);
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
    const before = readFileSync(workspace);
    assert.deepEqual(await remove(), { deleted: id, live: false });
    assert.deepEqual(JSON.parse(readFileSync(legacy)).tables.sessions, { [other]: { preserved: true } });
    if (!includeTarget) {
      assert.equal(readFileSync(legacy, 'utf8'), original);
      assert.deepEqual(readFileSync(workspace), before);
    }
    assert.ok(!existsSync(path) && !existsSync(join(cache, id + '.json')));
    assert.ok(existsSync(rows[1].location.path) && existsSync(join(cache, other + '.json')));
  });
}

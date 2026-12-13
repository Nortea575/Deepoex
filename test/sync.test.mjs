import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, sep } from 'node:path';
import test from 'node:test';
import { apply } from '../src/host/index.js';
import { createRules } from '../src/host/rules.js';

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'deepoex-sync-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const codex = join(root, 'codex');
  const dsh = join(root, 'dsh');
  await mkdir(codex);
  await mkdir(dsh);
  return { root, codex, dsh, source: join(codex, 'AGENTS.md'), target: join(dsh, 'AGENTS.md') };
}

function connect(t, { codex, dsh }, workspaceRegistry) {
  let handle;
  const previous = { CODEX_HOME: process.env.CODEX_HOME, DSH_HOME: process.env.DSH_HOME };
  try {
    process.env.CODEX_HOME = codex;
    process.env.DSH_HOME = dsh;
    const createSession = t.mock.fn();
    t.after(() => assert.equal(createSession.mock.callCount(), 0));
    apply({
      sessions: { create: createSession },
      connection: { rpc: { handle(channel, handler) {
        assert.equal(channel, '/deepoex-v1');
        handle = handler;
      } } },
      workspaceRegistry,
      effect: setup => t.after(setup()),
    });
  } finally {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
  const { signal } = new AbortController();
  return (action, input, kind = 'owner') => handle(action, input, signal, { principal: { kind }, signal });
}

test('non-owners cannot scan, register or access rules', async t => {
  const rpc = connect(t, await fixture(t), {});
  for (const action of ['scan', 'register', 'compare', 'preview', 'confirm']) {
    const reply = await rpc(action, {}, 'guest');
    assert.equal(reply.ok, false);
    assert.equal(reply.error.code, 'ownerOnly');
  }
});

test('scan deduplicates in project order; registration only adds current selected roots without sessions', async t => {
  const dirs = await fixture(t);
  const [a, b, existing, removed, unselected] = ['a', 'b', 'existing', 'removed', 'unselected']
    .map(name => join(dirs.root, name));
  for (const dir of [a, b, existing, removed, unselected]) await mkdir(dir);
  const state = join(dirs.codex, '.codex-global-state.json');
  const local = {
    other: { rootPaths: [a + sep, b, existing, removed, unselected, state, join(dirs.root, 'missing')] },
    first: { name: ' First ', rootPaths: [a] },
  };
  const save = () => writeFile(state, JSON.stringify({ 'local-projects': local, 'project-order': ['first'] }));
  await save();
  const registered = [{ path: await realpath(existing) }];
  const create = t.mock.fn((path, name) => registered.unshift({ path, name }));
  const rpc = connect(t, dirs, { list: () => registered, create });
  const scan = await rpc('scan');
  assert.equal(scan.ok, true);
  assert.equal(create.mock.callCount(), 0);
  const { rows, duplicates } = scan.value;
  assert.equal(duplicates, 1);
  assert.deepEqual(rows.map(row => row.reason ?? row.status), [
    'pending', 'pending', 'synced', 'pending', 'pending', 'notFolder', 'notFound',
  ]);
  assert.equal(rows[0].name, 'First');
  assert.equal((await rpc('register', { ids: [a] })).error.code, 'badSelection');
  local.other.rootPaths = local.other.rootPaths.filter(path => path !== removed);
  await save();
  const ids = rows.filter(row => row.path !== unselected).map(row => row.id);
  const result = await rpc('register', { ids });
  assert.equal(result.ok, true);
  assert.equal(result.value.added, 2);
  assert.equal(result.value.skipped, 4);
  assert.equal(result.value.failed, 0);
  assert.deepEqual(create.mock.calls.map(call => call.arguments), [
    [await realpath(b), 'b'], [await realpath(a), 'First'],
  ]);
  assert.equal((await rpc('register', { ids })).value.added, 0);
  assert.equal(create.mock.callCount(), 2);
});

test('selected additions preserve adjacent target lines, BOM and line endings; proof binds the preview', async t => {
  const { source, target } = await fixture(t);
  const original = '\uFEFFheader\r\nlocal\r\nend';
  await writeFile(source, 'header\nnew\nend\n');
  await writeFile(target, original);
  const rules = createRules(source, target);
  const { version } = await rules.compare();
  const plan = { version, mode: 'selected', picks: ['+2'] };
  const { left, proof } = await rules.preview(plan);
  assert.deepEqual(left.lines, ['header', 'new', 'local', 'end']);
  const { signal } = new AbortController();
  await assert.rejects(rules.confirm(plan, signal), { message: 'expired' });
  await assert.rejects(rules.confirm({ ...plan, proof, picks: ['+2', '-2'] }, signal), { message: 'expired' });
  assert.equal(await readFile(target, 'utf8'), original);
  await rules.confirm({ ...plan, proof }, signal);
  assert.equal(await readFile(target, 'utf8'), '\uFEFFheader\r\nnew\r\nlocal\r\nend');
});

test('full sync creates the missing target only after confirmation', async t => {
  const dirs = await fixture(t);
  const text = '\uFEFFone\r\ntwo\n';
  await writeFile(dirs.source, text);
  const rpc = connect(t, dirs, {});
  const { value: comparison } = await rpc('compare');
  assert.equal(comparison.kind, 'create');
  const plan = { mode: 'all', version: comparison.version };
  const { value: preview } = await rpc('preview', plan);
  assert.deepEqual(await readdir(dirs.dsh), []);
  const confirmed = await rpc('confirm', { ...plan, proof: preview.proof });
  assert.equal(confirmed.value.kind, 'same');
  assert.equal(await readFile(dirs.target, 'utf8'), text);
  assert.deepEqual(await readdir(dirs.dsh), ['AGENTS.md']);
});

for (const side of ['source', 'target']) {
  test(`confirmation rejects a changed ${side} and leaves both files untouched`, async t => {
    const dirs = await fixture(t);
    await writeFile(dirs.source, 'new');
    await writeFile(dirs.target, 'old');
    const rules = createRules(dirs.source, dirs.target);
    const plan = { mode: 'all', version: (await rules.compare()).version };
    const { proof } = await rules.preview(plan);
    await writeFile(dirs[side], 'edited');
    await assert.rejects(rules.confirm({ ...plan, proof }, new AbortController().signal), { message: 'changed' });
    assert.equal(await readFile(dirs.source, 'utf8'), side === 'source' ? 'edited' : 'new');
    assert.equal(await readFile(dirs.target, 'utf8'), side === 'target' ? 'edited' : 'old');
  });
}

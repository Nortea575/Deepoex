import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createCategoryStore } from '../src/host/category-store.js';

async function fixture(t, name = 'deepoex-categories-') {
  const dir = await mkdtemp(join(tmpdir(), name));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'deepoex-workspace-categories.json');
  return { dir, file, store: createCategoryStore(file) };
}

test('missing record starts empty and creating a category yields a pinned ordered state', async t => {
  const { file, store } = await fixture(t);
  assert.deepEqual(await store.list(), { version: 1, categories: [] });
  const state = await store.create('  Development  ');
  assert.equal(state.version, 1);
  assert.equal(state.categories.length, 1);
  assert.match(state.categories[0].id, /^[0-9a-f-]{36}$/);
  assert.deepEqual({ name: state.categories[0].name, workspaceIds: state.categories[0].workspaceIds }, {
    name: 'Development', workspaceIds: [],
  });
  assert.deepEqual(await createCategoryStore(file).list(), state);
  assert.deepEqual(JSON.parse(await readFile(file, 'utf8')), state);
});

test('names are trimmed and limited; empty, control, long and case-insensitive duplicates are rejected', async t => {
  const { store } = await fixture(t);
  for (const value of ['', '   ', '\n\t', 'a'.length && 'x'.repeat(61), 'bad\nname', null, 42]) {
    await assert.rejects(() => Promise.resolve().then(() => store.create(value)), { message: 'badCategoryName' });
  }
  const first = await store.create('Work');
  await assert.rejects(() => store.create('work'), { message: 'categoryNameTaken' });
  await assert.rejects(() => store.create(' WORK '), { message: 'categoryNameTaken' });
  await assert.rejects(() => Promise.resolve().then(() => store.rename(first.categories[0].id, 'x'.repeat(61))), { message: 'badCategoryName' });
  await assert.rejects(() => Promise.resolve().then(() => store.rename('00000000-0000-0000-0000-000000000000', 'Other')), { message: 'badCategory' });
  const renamed = await store.rename(first.categories[0].id, '  WORK  ');
  assert.equal(renamed.categories[0].name, 'WORK');
  assert.equal((await store.list()).categories.length, 1);
});

test('move swaps neighbors in order and ignores moves beyond either edge', async t => {
  const { store } = await fixture(t);
  for (const name of ['一', '二', '三']) await store.create(name);
  let state = await store.list();
  const ids = state.categories.map(category => category.id);
  state = await store.move(ids[2], -1);
  assert.deepEqual(state.categories.map(category => category.name), ['一', '三', '二']);
  state = await store.move(ids[0], 1);
  assert.deepEqual(state.categories.map(category => category.name), ['三', '一', '二']);
  state = await store.move(ids[0], -1);
  assert.deepEqual(state.categories.map(category => category.name), ['一', '三', '二']);
  state = await store.move(ids[2], 1);
  assert.deepEqual(state.categories.map(category => category.name), ['一', '二', '三']);
  assert.throws(() => store.move(ids[0], 0), { message: 'badCategory' });
  await assert.rejects(() => Promise.resolve().then(() => store.move('00000000-0000-0000-0000-000000000000', 1)), { message: 'badCategory' });
});

test('tags are many-to-many and independent: assign twice, add to another category, remove from one only', async t => {
  const { file, store } = await fixture(t);
  let state = await store.create('开发');
  state = await store.create('客户');
  const [dev, client] = state.categories;
  state = await store.toggle(dev.id, 'workspace-a');
  assert.deepEqual(state.categories[0].workspaceIds, ['workspace-a']);
  state = await store.toggle(client.id, 'workspace-a');
  assert.deepEqual(state.categories.map(category => category.workspaceIds), [['workspace-a'], ['workspace-a']]);
  state = await store.toggle(dev.id, 'workspace-b');
  assert.deepEqual(state.categories.map(category => category.workspaceIds), [['workspace-a', 'workspace-b'], ['workspace-a']]);
  state = await store.toggle(dev.id, 'workspace-a');
  assert.deepEqual(state.categories.map(category => category.workspaceIds), [['workspace-b'], ['workspace-a']]);
  const reloaded = await createCategoryStore(file).list();
  assert.deepEqual(reloaded, state);
});

test('invalid workspace ids and unknown targets are rejected without changing the record', async t => {
  const { store } = await fixture(t);
  let state = await store.create('开发');
  const id = state.categories[0].id;
  const before = JSON.stringify(await store.list());
  for (const workspaceId of ['', null, 123, 'x'.repeat(257)]) {
    await assert.rejects(() => Promise.resolve().then(() => store.toggle(id, workspaceId)), { message: 'badWorkspace' });
  }
  await assert.rejects(() => Promise.resolve().then(() => store.toggle('00000000-0000-0000-0000-000000000000', 'ws')), { message: 'badCategory' });
  await assert.rejects(() => Promise.resolve().then(() => store.remove('00000000-0000-0000-0000-000000000000')), { message: 'badCategory' });
  assert.equal(JSON.stringify(await store.list()), before);
});

test('deleting a category removes only that category and its assignments', async t => {
  const { store } = await fixture(t);
  let state = await store.create('A');
  state = await store.create('B');
  state = await store.toggle(state.categories[0].id, 'workspace-a');
  state = await store.toggle(state.categories[1].id, 'workspace-a');
  state = await store.remove(state.categories[0].id);
  assert.deepEqual(state.categories.map(category => category.name), ['B']);
  assert.deepEqual(state.categories[0].workspaceIds, ['workspace-a']);
});

test('concurrent mutations are serialized without losing updates', async t => {
  const { store } = await fixture(t);
  await Promise.all(['A', 'B', 'C', 'D', 'E'].map(name => store.create(name)));
  const names = (await store.list()).categories.map(category => category.name);
  assert.deepEqual(names, ['A', 'B', 'C', 'D', 'E']);
});

test('corrupt, oversized-shape or unsupported records reject and are never overwritten', async t => {
  const { file, store } = await fixture(t);
  for (const raw of ['{oops', '{"version":2,"categories":[]}', '{"version":1,"categories":[{"id":"dup","name":"A"}]}',
    '{"version":1,"categories":[{"id":"00000000-0000-0000-0000-000000000000","name":"A","workspaceIds":["x","x"]}]}']) {
    await writeFile(file, raw);
    await assert.rejects(() => store.list(), { message: 'badCategoryStore' });
    await assert.rejects(() => Promise.resolve().then(() => store.create('新分类')), { message: 'badCategoryStore' });
    assert.equal(await readFile(file, 'utf8'), raw);
  }
});

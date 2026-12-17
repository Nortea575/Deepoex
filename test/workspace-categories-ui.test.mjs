import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const distClient = new URL('../dist/client.js', import.meta.url);
const noop = () => {};
const tick = () => new Promise(resolve => setImmediate(resolve));
const flush = async (count = 10) => { for (let index = 0; index < count; index++) await tick(); };
const clone = value => JSON.parse(JSON.stringify(value));

function loadBuiltPlugin(ReactImpl) {
  const source = readFileSync(distClient, 'utf8');
  let definition;
  new Function('window', source)({ __ModuleLoader__: { load(value) { definition = value; } } });
  return definition.factory(request => {
    assert.equal(request, 'react');
    return ReactImpl;
  });
}

// Hooks keep state, refs and effects across renders. There is no DOM: tests
// invoke the real handlers from the returned React element tree.
function fakeHooks() {
  const states = [];
  const refs = [];
  const effectSlots = [];
  let effectCalls = [];
  let effectCursor = 0;
  let stateCursor = 0;
  let refCursor = 0;
  const same = (left, right) => left !== undefined && right !== undefined
    && left.length === right.length && left.every((value, index) => Object.is(value, right[index]));
  const React = {
    Fragment: Symbol('react.fragment'),
    createElement(type, props, ...children) { return { type, props: props ?? {}, children }; },
    useCallback(fn) { return fn; },
    useId() { return ':r0:'; },
    useRef(initial) {
      const index = refCursor++;
      if (!(index in refs)) refs[index] = { current: initial };
      return refs[index];
    },
    useState(initial) {
      const index = stateCursor++;
      if (!(index in states)) states[index] = typeof initial === 'function' ? initial() : initial;
      return [states[index], next => { states[index] = typeof next === 'function' ? next(states[index]) : next; }];
    },
    useSyncExternalStore(_subscribe, getSnapshot) { return getSnapshot(); },
    useEffect(fn, deps) {
      const index = effectCursor++;
      effectCalls.push({ index, fn, deps });
    },
    useLayoutEffect() {},
  };
  return {
    React,
    beginRender() { stateCursor = 0; refCursor = 0; effectCursor = 0; effectCalls = []; },
    commitEffects() {
      for (const call of effectCalls) {
        const slot = effectSlots[call.index];
        if (slot && call.deps !== undefined && same(slot.deps, call.deps)) continue;
        if (slot?.cleanup) slot.cleanup();
        const cleanup = call.fn();
        effectSlots[call.index] = { deps: call.deps, cleanup: typeof cleanup === 'function' ? cleanup : null };
      }
    },
  };
}

function allElements(node, out = []) {
  if (Array.isArray(node)) for (const child of node) allElements(child, out);
  else if (node !== null && typeof node === 'object') {
    if ('type' in node) out.push(node);
    if (Array.isArray(node.children)) allElements(node.children, out);
  }
  return out;
}

function textNodes(node, out = []) {
  if (Array.isArray(node)) for (const child of node) textNodes(child, out);
  else if (typeof node === 'string' || typeof node === 'number') out.push(String(node));
  else if (node !== null && typeof node === 'object' && Array.isArray(node.children)) textNodes(node.children, out);
  return out;
}
const textOf = element => textNodes(element).join('');
const byClass = (root, name) => allElements(root).filter(element => element.props.className?.split(' ').includes(name));
const byAria = (root, label) => allElements(root).filter(element => element.props['aria-label'] === label);
const byText = (root, text) => allElements(root).filter(element => textOf(element) === text);
const dragEvent = (half = 'before') => ({
  preventDefault: noop, stopPropagation: noop, clientY: half === 'before' ? 105 : 135,
  dataTransfer: { effectAllowed: '', dropEffect: '', setData: noop },
  currentTarget: { getBoundingClientRect: () => ({ top: 100, height: 40, bottom: 140, left: 0, right: 200 }) },
});

function harness(options = {}) {
  const fake = fakeHooks();
  const plugin = loadBuiltPlugin(fake.React);
  const categories = { value: clone(options.categories ?? []) };
  const sessions = {
    ids: Object.keys(options.sessions ?? {}), byId: clone(options.sessions ?? {}), phase: 'ready',
    projectionsBySession: clone(options.projectionsBySession ?? {}),
  };
  let workspaceSnapshot = {
    items: clone(options.workspaces ?? []), archivedSessionIds: options.archivedSessionIds ?? ['s2'], pinnedSessionIds: [], phase: 'ready', state: 'idle', error: null,
    ...options.snapshot,
  };
  const calls = { rpc: [], openSession: [], startSession: [], menuOpen: [], pickDirectory: 0, create: [], rename: [], delete: [], insertBefore: [], expand: 0, bindScroller: [] };
  let nextCategory = 1;
  const ok = () => ({ ok: true, value: { version: 1, categories: clone(categories.value) } });
  async function rpc(action, input) {
    calls.rpc.push({ action, input });
    if (action === 'categoriesRead') return ok();
    if (action === 'categoryCreate') {
      categories.value = [...categories.value, { id: 'new-' + nextCategory++, name: input.name.trim(), workspaceIds: [] }];
      return ok();
    }
    if (action === 'categoryRename') {
      categories.value = categories.value.map(category => category.id === input.id ? { ...category, name: input.name.trim() } : category);
      return ok();
    }
    if (action === 'categoryDelete') {
      categories.value = categories.value.filter(category => category.id !== input.id);
      return ok();
    }
    if (action === 'categoryMove') {
      const index = categories.value.findIndex(category => category.id === input.id);
      const target = index + input.direction;
      if (target >= 0 && target < categories.value.length) {
        const next = categories.value.slice();
        [next[index], next[target]] = [next[target], next[index]];
        categories.value = next;
      }
      return ok();
    }
    if (action === 'categoryToggle') {
      categories.value = categories.value.map(category => {
        if (category.id !== input.id) return category;
        const has = category.workspaceIds.includes(input.workspaceId);
        return {
          ...category,
          workspaceIds: has ? category.workspaceIds.filter(id => id !== input.workspaceId)
            : [...category.workspaceIds, input.workspaceId],
        };
      });
      return ok();
    }
    return { ok: false, error: { code: 'unexpectedAction', message: action } };
  }
  let seat;
  const sessionStatuses = options.sessionStatus ?? new Map();
  const ctx = {
    locale: { register: () => noop, bind: () => key => key },
    effect: fn => fn(),
    slots: {
      inject: (_name, callback) => callback(),
      register: (registration, component) => {
        if (registration.name === 'sidebar.workspaces') seat = { registration, component };
        return noop;
      },
    },
    inject: (_deps, callback) => callback(ctx),
    get: () => undefined,
    sessions: {
      subagentAddress: () => undefined,
      list: { subscribe: noop, getSnapshot: () => sessions },
      refresh: async () => {},
    },
    connection: { rpc: { call: (_channel, action, input) => rpc(action, input) } },
    workspaces: {
      list: { subscribe: noop, getSnapshot: () => workspaceSnapshot },
      create: async input => {
        calls.create.push(input.path);
        const workspace = { workspaceId: 'created-' + calls.create.length, title: input.path.split('/').at(-1), path: input.path, sessionIds: [] };
        workspaceSnapshot = { ...workspaceSnapshot, items: [...workspaceSnapshot.items, workspace] };
        return workspace;
      },
      rename: async (workspaceId, title) => {
        calls.rename.push([workspaceId, title]);
        workspaceSnapshot = { ...workspaceSnapshot, items: workspaceSnapshot.items.map(workspace => workspace.workspaceId === workspaceId ? { ...workspace, title } : workspace) };
        return workspaceSnapshot.items.find(workspace => workspace.workspaceId === workspaceId);
      },
      delete: async workspaceId => {
        calls.delete.push(workspaceId);
        workspaceSnapshot = { ...workspaceSnapshot, items: workspaceSnapshot.items.filter(workspace => workspace.workspaceId !== workspaceId) };
      },
      insertBefore: async (workspaceId, beforeWorkspaceId) => {
        calls.insertBefore.push([workspaceId, beforeWorkspaceId]);
        const items = workspaceSnapshot.items.slice();
        const moving = items.splice(items.findIndex(workspace => workspace.workspaceId === workspaceId), 1)[0];
        const target = beforeWorkspaceId === undefined ? items.length : items.findIndex(workspace => workspace.workspaceId === beforeWorkspaceId);
        items.splice(target, 0, moving);
        workspaceSnapshot = { ...workspaceSnapshot, items };
      },
    },
    uiWorkspace: {
      openSession: id => calls.openSession.push(id),
      startSession: id => calls.startSession.push(id),
      pickDirectory: async () => { calls.pickDirectory++; return options.pickPath ?? 'D:/NewProject'; },
      forkSession: noop,
    },
    contextMenus: { open: (target, point) => calls.menuOpen.push({ target, point }) },
    layout: {}, uiWorkspaceService: {},
  };
  plugin.apply(ctx);
  assert.ok(seat, 'sidebar.workspaces was registered');
  assert.equal(seat.registration.priority, -1);
  let tree;
  function render() {
    fake.beginRender();
    tree = seat.component({
      wide: options.wide ?? true,
      expandSidebar: () => { calls.expand++; },
      useSectionScroller: () => ({ bindScrollerRef: element => { calls.bindScroller.push(element); } }),
      useSessionStatus: selector => selector(sessionStatuses),
      t: key => key,
    });
    fake.commitEffects();
    return tree;
  }
  return {
    render, calls, categories, fake, sessions,
    snapshot: () => workspaceSnapshot,
  };
}

const sampleCategories = [
  { id: 'dev', name: '开发', workspaceIds: ['w1'] },
  { id: 'client', name: '客户项目', workspaceIds: [] },
  { id: 'empty', name: '空分类', workspaceIds: [] },
];
const sampleWorkspaces = [
  { workspaceId: 'w1', title: 'Alpha', path: 'D:/work/alpha', sessionIds: ['s1', 's2'], createdAt: '2026-01-01', updatedAt: '2026-01-01' },
  { workspaceId: 'w2', title: 'Beta', path: 'D:/work/beta', sessionIds: ['s3'], createdAt: '2026-01-01', updatedAt: '2026-01-01' },
];
const sampleSessions = {
  s1: { id: 's1', displayTitle: '修复分类', running: true, blank: false, retainedBy: { mainView: 1 } },
  s2: { id: 's2', displayTitle: '已归档会话', running: false, blank: false },
  s3: { id: 's3', displayTitle: 'Beta 的任务', running: false, blank: false },
};

test('quiet default expands only the focused category and active workspace; empty sections stay hidden', {
  skip: existsSync(distClient) ? false : 'npm run build first',
}, async () => {
  const h = harness({
    categories: sampleCategories.map(category => category.id === 'client' ? { ...category, workspaceIds: ['w1'] } : category),
    workspaces: sampleWorkspaces, sessions: sampleSessions,
  });
  let tree = h.render();
  assert.ok(byClass(tree, 'dpx-wc-root').length === 1);
  await flush();
  tree = h.render();
  let cats = byClass(tree, 'dpx-wc-cat');
  assert.deepEqual(cats.map(section => section.props['data-category-id']), ['dev', 'client', '__deepoex_unclassified__']);
  assert.deepEqual(cats.map(section => textOf(byClass(section, 'dpx-wc-cat-name')[0])), ['开发', '客户项目', 'unclassified']);
  assert.deepEqual(cats.map(section => byClass(section, 'dpx-wc-cat-head')[0].props['aria-expanded']), [true, false, false]);
  // Empty categories are still managed but no longer take up sidebar space.
  assert.equal(cats.some(section => section.props['data-category-id'] === 'empty'), false);
  assert.equal(byClass(cats[0], 'dpx-wc-ws-title').map(textOf).join(), 'Alpha');
  assert.equal(byClass(cats[0], 'dpx-wc-session-title').map(textOf).join(), '修复分类');
  assert.equal(byClass(cats[1], 'dpx-wc-ws-title').length, 0, 'collapsed category does not render child rows');
  assert.equal(byClass(cats[2], 'dpx-wc-ws-title').length, 0, 'other sections are collapsed by default');
  // The idle row keeps its actions in the DOM; CSS reveals them on hover or
  // keyboard focus so touch and keyboard users can still reach them.
  assert.equal(byClass(cats[0], 'dpx-wc-ws-actions').length, 1);
  assert.equal(byClass(cats[0], 'dpx-wc-grip').length, 1);

  // Expanding another category reveals the same active workspace there.
  byClass(cats[1], 'dpx-wc-cat-head')[0].props.onClick();
  tree = h.render();
  cats = byClass(tree, 'dpx-wc-cat');
  assert.deepEqual(cats.map(section => byClass(section, 'dpx-wc-cat-head')[0].props['aria-expanded']), [true, true, false]);
  assert.deepEqual(byClass(cats[1], 'dpx-wc-ws-title').map(textOf), ['Alpha']);
  assert.deepEqual(byClass(cats[1], 'dpx-wc-session-title').map(textOf), ['修复分类']);
  assert.equal(cats.at(-1).props['data-unclassified'], 'true');

  // Unclassified opens to its workspace, but a non-active workspace keeps its
  // sessions folded until the user opens it.
  byClass(cats[2], 'dpx-wc-cat-head')[0].props.onClick();
  tree = h.render();
  cats = byClass(tree, 'dpx-wc-cat');
  assert.deepEqual(byClass(cats[2], 'dpx-wc-ws-title').map(textOf), ['Beta']);
  assert.equal(byClass(cats[2], 'dpx-wc-session-title').length, 0);
  byClass(cats[2], 'dpx-wc-ws-toggle')[0].props.onClick();
  tree = h.render();
  cats = byClass(tree, 'dpx-wc-cat');
  assert.deepEqual(byClass(cats[2], 'dpx-wc-session-title').map(textOf), ['Beta 的任务']);
  assert.equal(h.calls.rpc[0].action, 'categoriesRead');
});

test('workspace row menu offers multi-select category checkboxes and toggling persists through RPC', async () => {
  const h = harness({ categories: sampleCategories, workspaces: sampleWorkspaces, sessions: sampleSessions });
  h.render();
  await flush();
  let tree = h.render();
  const trigger = byAria(tree, 'categoriesFor')[0];
  trigger.props.onClick({ preventDefault: noop, stopPropagation: noop });
  tree = h.render();
  let boxes = allElements(byClass(tree, 'dpx-wc-menu')[0]).filter(el => el.type === 'input' && el.props.type === 'checkbox');
  assert.equal(boxes.length, 3);
  assert.deepEqual(boxes.map(box => box.props.checked), [true, false, false]);
  boxes[1].props.onChange();
  await flush();
  tree = h.render();
  boxes = allElements(byClass(tree, 'dpx-wc-menu')[0]).filter(el => el.type === 'input' && el.props.type === 'checkbox');
  assert.deepEqual(boxes.map(box => box.props.checked), [true, true, false]);
  assert.deepEqual(h.calls.rpc.filter(call => call.action === 'categoryToggle').map(call => call.input), [
    { id: 'client', workspaceId: 'w1' },
  ]);
  const client = byClass(tree, 'dpx-wc-cat').find(section => section.props['data-category-id'] === 'client');
  assert.equal(byClass(client, 'dpx-wc-cat-head')[0].props['aria-expanded'], false);
  byClass(client, 'dpx-wc-cat-head')[0].props.onClick();
  tree = h.render();
  assert.deepEqual(byClass(byClass(tree, 'dpx-wc-cat').find(section => section.props['data-category-id'] === 'client'), 'dpx-wc-ws-title').map(textOf), ['Alpha']);
});

test('collapsed sidebar renders the rail control and asks the shell to expand', async () => {
  const h = harness({ wide: false, categories: sampleCategories, workspaces: sampleWorkspaces, sessions: sampleSessions });
  let tree = h.render();
  assert.equal(byClass(tree, 'dpx-wc-root').length, 0);
  assert.equal(byClass(tree, 'dpx-wc-rail').length, 1);
  byAria(tree, 'expand')[0].props.onClick();
  assert.equal(h.calls.expand, 1);
  await flush();
  tree = h.render();
  assert.equal(byClass(tree, 'dpx-wc-rail').length, 1);
});

test('workspace list binds the shell scroller and derives its typography from DSH font size', async () => {
  const h = harness({ categories: sampleCategories, workspaces: sampleWorkspaces, sessions: sampleSessions });
  const tree = h.render();
  const scroller = byClass(tree, 'dpx-wc-scroll')[0];
  assert.equal(typeof scroller.props.ref, 'function');
  const element = { kind: 'scroll-element' };
  scroller.props.ref(element);
  assert.deepEqual(h.calls.bindScroller, [element]);
  const source = readFileSync(distClient, 'utf8');
  assert.ok(source.includes('font-size:var(--dpx-wc-text)'));
  assert.ok(source.includes('--dpx-wc-text:calc(var(--dsh-content-font-size,14px) * .928571)'));
  assert.ok(source.includes('flex:none;flex-direction:column'));
  assert.ok(source.includes('max-height:100cqh'));
  assert.ok(source.includes('.dpx-wc-ws-actions{display:flex;align-items:center;flex:0 0 auto;padding-right:2px;opacity:0;transition:opacity 120ms ease}'));
  assert.ok(source.includes('.dpx-wc-ws-row:hover .dpx-wc-ws-actions,.dpx-wc-ws-row:focus-within .dpx-wc-ws-actions{opacity:1}'));
  await flush();
});

test('dragging a category grip reorders categories through RPC and shows a drop indicator', async () => {
  const h = harness({ categories: sampleCategories, workspaces: sampleWorkspaces, sessions: sampleSessions });
  h.render();
  await flush();
  let tree = h.render();
  byAria(tree, 'manageAria')[0].props.onClick();
  tree = h.render();
  const orderedRows = () => byClass(tree, 'dpx-wc-manage-row').filter(row => row.props.draggable === true);
  const rowNamed = name => orderedRows().find(row => textOf(row).includes(name));
  assert.equal(orderedRows().length, 3);
  assert.equal(byClass(tree, 'dpx-wc-grip').length, 3);
  rowNamed('空分类').props.onDragStart(dragEvent());
  tree = h.render();
  assert.ok(byClass(tree, 'dpx-wc-dragging').some(row => textOf(row).includes('空分类')));
  rowNamed('开发').props.onDragOver(dragEvent('before'));
  tree = h.render();
  assert.ok(rowNamed('开发').props.className.includes('dpx-wc-drop-before'));
  rowNamed('开发').props.onDrop(dragEvent('before'));
  await flush();
  tree = h.render();
  assert.deepEqual(h.categories.value.map(category => category.name), ['空分类', '开发', '客户项目']);
  assert.deepEqual(h.calls.rpc.filter(call => call.action === 'categoryMove').map(call => call.input), [
    { id: 'empty', direction: -1 }, { id: 'empty', direction: -1 },
  ]);
  assert.equal(byClass(tree, 'dpx-wc-dragging').length, 0);
  assert.deepEqual(orderedRows().map(row => textOf(byClass(row, 'dpx-wc-manage-name')[0])), ['空分类', '开发', '客户项目']);
});

test('dragging a workspace row reorders it within the category and persists the host order', async () => {
  const categories = [{ id: 'dev', name: '开发', workspaceIds: ['w1', 'w2'] }, { id: 'client', name: '客户项目', workspaceIds: [] }];
  const h = harness({ categories, workspaces: sampleWorkspaces, sessions: sampleSessions });
  h.render();
  await flush();
  let tree = h.render();
  const rowNamed = name => byClass(tree, 'dpx-wc-ws-row').find(row => textOf(row).includes(name));
  assert.ok(byClass(tree, 'dpx-wc-ws-row').every(row => row.props.draggable === true));
  assert.equal(byClass(tree, 'dpx-wc-grip').length, 2);
  rowNamed('Beta').props.onDragStart(dragEvent());
  tree = h.render();
  assert.ok(rowNamed('Beta').props.className.includes('dpx-wc-dragging'));
  rowNamed('Alpha').props.onDragOver(dragEvent('before'));
  tree = h.render();
  assert.ok(rowNamed('Alpha').props.className.includes('dpx-wc-drop-before'));
  rowNamed('Alpha').props.onDrop(dragEvent('before'));
  await flush();
  tree = h.render();
  assert.deepEqual(h.calls.insertBefore, [['w2', 'w1']]);
  assert.deepEqual(h.snapshot().items.map(workspace => workspace.workspaceId), ['w2', 'w1']);
  assert.deepEqual(byClass(byClass(tree, 'dpx-wc-cat')[0], 'dpx-wc-ws-title').map(textOf), ['Beta', 'Alpha']);
  assert.equal(byClass(tree, 'dpx-wc-dragging').length, 0);
});

test('dropping a dragged workspace on another category heading adds that label without moving the workspace', async () => {
  const h = harness({
    categories: sampleCategories.map(category => category.id === 'client' ? { ...category, workspaceIds: ['w1'] } : category),
    workspaces: sampleWorkspaces, sessions: sampleSessions,
  });
  h.render();
  await flush();
  let tree = h.render();
  byClass(byClass(tree, 'dpx-wc-cat').find(section => section.props['data-category-id'] === '__deepoex_unclassified__'), 'dpx-wc-cat-head')[0].props.onClick();
  tree = h.render();
  const rowNamed = name => byClass(tree, 'dpx-wc-ws-row').find(row => textOf(row).includes(name));
  rowNamed('Beta').props.onDragStart(dragEvent());
  tree = h.render();
  const headerFor = index => byClass(byClass(tree, 'dpx-wc-cat')[index], 'dpx-wc-cat-head')[0];
  headerFor(1).props.onDragOver(dragEvent());
  tree = h.render();
  assert.ok(headerFor(1).props.className.includes('dpx-wc-cat-drop'));
  headerFor(1).props.onDrop(dragEvent());
  await flush();
  tree = h.render();
  assert.deepEqual(h.calls.rpc.filter(call => call.action === 'categoryToggle').map(call => call.input), [
    { id: 'client', workspaceId: 'w2' },
  ]);
  assert.deepEqual(h.categories.value.find(category => category.id === 'client').workspaceIds, ['w1', 'w2']);
  const client = byClass(tree, 'dpx-wc-cat').find(section => section.props['data-category-id'] === 'client');
  assert.equal(byClass(client, 'dpx-wc-cat-head')[0].props['aria-expanded'], false);
  byClass(client, 'dpx-wc-cat-head')[0].props.onClick();
  tree = h.render();
  assert.deepEqual(byClass(byClass(tree, 'dpx-wc-cat').find(section => section.props['data-category-id'] === 'client'), 'dpx-wc-ws-title').map(textOf), ['Alpha', 'Beta']);
  assert.equal(h.calls.insertBefore.length, 0);
  assert.equal(byClass(tree, 'dpx-wc-cat-drop').length, 0);
});

test('inline category picker follows a workspace between sections and stays usable for more labels', async () => {
  const h = harness({
    categories: sampleCategories.map(category => ({ ...category, workspaceIds: [] })),
    workspaces: sampleWorkspaces, sessions: sampleSessions,
  });
  h.render();
  await flush();
  let tree = h.render();
  const workspace1Trigger = byAria(tree, 'categoriesFor')[0];
  workspace1Trigger.props.onClick({ preventDefault: noop, stopPropagation: noop });
  tree = h.render();
  let menu = byClass(tree, 'dpx-wc-menu')[0];
  assert.deepEqual(allElements(menu).filter(el => el.type === 'input').map(el => el.props.checked), [false, false, false]);
  allElements(menu).filter(el => el.type === 'input')[0].props.onChange();
  await flush();
  tree = h.render();
  assert.equal(byClass(tree, 'dpx-wc-menu').length, 1, 'menu remains open after the workspace moves to 开发');
  menu = byClass(tree, 'dpx-wc-menu')[0];
  assert.deepEqual(allElements(menu).filter(el => el.type === 'input').map(el => el.props.checked), [true, false, false]);
  allElements(menu).filter(el => el.type === 'input')[1].props.onChange();
  await flush();
  tree = h.render();
  menu = byClass(tree, 'dpx-wc-menu')[0];
  assert.deepEqual(allElements(menu).filter(el => el.type === 'input').map(el => el.props.checked), [true, true, false]);
  const cats = byClass(tree, 'dpx-wc-cat');
  assert.deepEqual(cats.map(section => section.props['data-category-id']), ['dev', 'client', '__deepoex_unclassified__']);
  assert.deepEqual(byClass(cats[0], 'dpx-wc-ws-title').map(textOf), ['Alpha']);
  assert.equal(byClass(cats[1], 'dpx-wc-cat-head')[0].props['aria-expanded'], false);
  byClass(cats[1], 'dpx-wc-cat-head')[0].props.onClick();
  tree = h.render();
  assert.deepEqual(byClass(byClass(tree, 'dpx-wc-cat')[1], 'dpx-wc-ws-title').map(textOf), ['Alpha']);
  byClass(byClass(tree, 'dpx-wc-cat')[2], 'dpx-wc-cat-head')[0].props.onClick();
  tree = h.render();
  assert.deepEqual(byClass(byClass(tree, 'dpx-wc-cat')[2], 'dpx-wc-ws-title').map(textOf), ['Beta']);
});

test('session rows open the real session, open the shared native session menu, and toggle batch deletion', async () => {
  const h = harness({ categories: sampleCategories, workspaces: sampleWorkspaces, sessions: sampleSessions });
  h.render();
  await flush();
  let tree = h.render();
  const open = byClass(tree, 'dpx-wc-session-open')[0];
  open.props.onClick();
  assert.deepEqual(h.calls.openSession, ['s1']);
  assert.equal(h.calls.startSession.length, 0);
  byClass(tree, 'dpx-wc-session-more')[0].props.onClick({
    preventDefault: noop, stopPropagation: noop, currentTarget: { getBoundingClientRect: () => ({ right: 120, bottom: 200 }) },
  });
  assert.deepEqual(h.calls.menuOpen, [{
    target: { kind: 'session', value: { sessionId: 's1', displayTitle: '修复分类' } }, point: { x: 120, y: 200 },
  }]);
  assert.equal(byClass(tree, 'dpx-wc-session-select')[0].props['aria-pressed'], false);
  byClass(tree, 'dpx-wc-session-select')[0].props.onClick();
  tree = h.render();
  assert.equal(byClass(tree, 'dpx-wc-session-select')[0].props['aria-pressed'], true);
});

test('archived filter hides, shows, or isolates archived rows; archived styling ignores live status and blocks opening', async () => {
  const h = harness({
    categories: sampleCategories, workspaces: sampleWorkspaces, sessions: sampleSessions,
    sessionStatus: new Map([['s2', {
      running: true, pendingInteraction: { kind: 'question' }, completionUnread: true, completionFailed: false,
    }]]),
  });
  h.render();
  await flush();
  let tree = h.render();
  assert.deepEqual(byClass(tree, 'dpx-wc-session-title').map(textOf), ['修复分类']);
  const filter = () => allElements(byClass(tree, 'dpx-wc-filter')[0]).find(child => child.type === 'select');
  assert.equal(filter().props.value, 'hide');
  assert.deepEqual(allElements(filter()).filter(child => child.type === 'option').map(option => option.props.value), ['hide', 'show', 'only']);
  filter().props.onChange({ target: { value: 'show' } });
  tree = h.render();
  assert.deepEqual(byClass(tree, 'dpx-wc-session-title').map(textOf), ['修复分类', '已归档会话']);
  const archivedRow = byClass(tree, 'dpx-wc-session').find(row => textOf(row).includes('已归档会话'));
  assert.equal(archivedRow.props.role, 'treeitem');
  assert.equal(archivedRow.props['aria-selected'], 'false');
  assert.equal(archivedRow.props['aria-disabled'], 'true');
  assert.equal(archivedRow.props['data-archived'], 'true');
  assert.equal(archivedRow.props['aria-description'], 'archivedLocked');
  assert.equal(byClass(archivedRow, 'dpx-wc-dot').length, 0, 'archived rows do not show pending or running dots');
  assert.equal(byClass(archivedRow, 'dpx-wc-pin').length, 0);
  assert.equal(textOf(byClass(archivedRow, 'dpx-wc-archived-tag')[0]), 'archivedBadge');
  assert.equal(byClass(tree, 'dpx-wc-session').find(row => textOf(row).includes('修复分类')).props['data-archived'], undefined);
  const archivedOpen = byClass(tree, 'dpx-wc-session-open').find(el => textOf(el).includes('已归档会话'));
  archivedOpen.props.onClick();
  assert.equal(h.calls.openSession.length, 0);
  tree = h.render();
  assert.ok(textNodes(tree).join('').includes('archivedLocked'));
  byAria(tree, 'dismiss')[0].props.onClick();
  tree = h.render();
  allElements(byClass(tree, 'dpx-wc-filter')[0]).find(child => child.type === 'select').props.onChange({ target: { value: 'only' } });
  tree = h.render();
  assert.deepEqual(byClass(tree, 'dpx-wc-session-title').map(textOf), ['已归档会话']);
  assert.deepEqual(byClass(tree, 'dpx-wc-ws-title').map(textOf), ['Alpha'], 'workspaces without archived rows disappear from archived-only');
  allElements(byClass(tree, 'dpx-wc-filter')[0]).find(child => child.type === 'select').props.onChange({ target: { value: 'hide' } });
  tree = h.render();
  assert.deepEqual(byClass(tree, 'dpx-wc-session-title').map(textOf), ['修复分类']);
});

test('session rows render native status precedence, live labels, archived state, and SkinManager-compatible roles', async () => {
  const recent = Date.now() - 30_000;
  const mk = (id, title, extra = {}) => ({ id, displayTitle: title, running: false, blank: false, updatedAt: recent, ...extra });
  const sessions = {
    idle: mk('idle', 'Idle', { retainedBy: { mainView: 1 } }),
    run: mk('run', 'Running', { running: true }),
    approve: mk('approve', 'Approve', { running: true }),
    plan: mk('plan', 'Plan'),
    question: mk('question', 'Question'),
    child: mk('child', 'Child'),
    unread: mk('unread', 'Unread'),
    fail: mk('fail', 'Fail'),
    archived: mk('archived', 'Archived', { running: true }),
    kid1: mk('kid1', 'kid1', { origin: 'subagent' }),
    kid2: mk('kid2', 'kid2', { origin: 'subagent', running: true }),
  };
  const status = (extra = {}) => ({
    running: false, pendingInteraction: undefined, completionUnread: false, completionFailed: false, ...extra,
  });
  const statuses = new Map([
    ['idle', status()],
    ['run', status({ running: true })],
    ['approve', status({ running: true, pendingInteraction: { kind: 'approval' } })],
    ['plan', status({ pendingInteraction: { kind: 'plan-review' } })],
    ['question', status({ pendingInteraction: { kind: 'question' } })],
    ['child', status()],
    ['kid1', status({ running: true })],
    ['kid2', status({ running: false })],
    ['unread', status({ completionUnread: true })],
    ['fail', status({ completionUnread: true, completionFailed: true })],
    ['archived', status({ running: true, pendingInteraction: { kind: 'question' }, completionUnread: true })],
  ]);
  const h = harness({
    categories: [],
    workspaces: [{ workspaceId: 'states', title: 'States', path: 'D:/states', sessionIds: ['idle', 'run', 'approve', 'plan', 'question', 'child', 'unread', 'fail', 'archived'] }],
    sessions,
    projectionsBySession: { child: { values: { subagentCatalog: [{ id: 'kid1' }, { id: 'kid2' }] } } },
    sessionStatus: statuses,
    archivedSessionIds: ['archived'],
    snapshot: { pinnedSessionIds: ['run', 'archived'] },
  });
  h.render();
  await flush();
  let tree = h.render();
  assert.equal(byClass(tree, 'dpx-wc-sections')[0].props.role, 'tree');
  assert.equal(byAria(tree, 'archiveFilter')[0].type, 'select');
  assert.deepEqual(byClass(tree, 'dpx-wc-cat-head').map(head => [head.props.role, head.props['aria-level'], head.props['aria-selected']]),
    [['treeitem', 1, 'false']]);
  assert.deepEqual(byClass(tree, 'dpx-wc-ws-row').map(row => [row.props.role, row.props['aria-level'], row.props['aria-expanded']]),
    [['treeitem', 2, true]]);
  assert.ok(byClass(tree, 'dpx-wc-session').every(row => row.props.role === 'treeitem' && row.props['aria-level'] === 3));
  allElements(byClass(tree, 'dpx-wc-filter')[0]).find(child => child.type === 'select').props.onChange({ target: { value: 'show' } });
  tree = h.render();
  const row = title => byClass(tree, 'dpx-wc-session').find(candidate => textOf(candidate).includes(title));
  const dot = title => byClass(row(title), 'dpx-wc-dot')[0];
  const meta = title => byClass(row(title), 'dpx-wc-session-meta')[0];
  assert.equal(dot('Idle'), undefined);
  assert.equal(row('Idle').props['aria-selected'], 'true');
  assert.equal(meta('Idle').props['data-state'], 'idle');
  assert.equal(textOf(meta('Idle')), 'timeNow');
  assert.equal(dot('Running').props['data-state'], 'ongoing');
  assert.equal(dot('Running').props['aria-label'], 'status.running');
  assert.equal(meta('Running').props['data-state'], 'idle');
  for (const [title, primary, compact] of [
    ['Approve', 'status.waitingApproval', 'status.compact.approval'],
    ['Plan', 'status.planReview', 'status.compact.planReview'],
    ['Question', 'status.waitingAnswer', 'status.compact.answer'],
  ]) {
    assert.equal(dot(title).props['data-state'], 'warning');
    assert.equal(dot(title).props['aria-label'], primary);
    assert.equal(meta(title).props['data-state'], 'warning');
    assert.equal(textOf(meta(title)), compact);
  }
  assert.equal(dot('Child').props['aria-label'], 'status.subagentsRunning.one');
  assert.equal(dot('Child').props['data-state'], 'ongoing');
  assert.equal(dot('Unread').props['data-state'], 'done');
  assert.equal(dot('Unread').props['aria-label'], 'status.unread');
  assert.equal(dot('Fail').props['data-state'], 'error');
  assert.equal(dot('Fail').props['aria-label'], 'status.failed');
  assert.equal(row('Archived').props['aria-disabled'], 'true');
  assert.equal(row('Archived').props['data-archived'], 'true');
  assert.equal(dot('Archived'), undefined);
  assert.equal(byClass(row('Archived'), 'dpx-wc-session-meta').length, 0);
  assert.equal(byClass(row('Archived'), 'dpx-wc-pin').length, 0);
  assert.equal(byClass(row('Running'), 'dpx-wc-pin').length, 1);
  assert.equal(byClass(row('Running'), 'dpx-wc-dot').length, 1);
});

test('collapsed categories and workspaces surface descendant status rollups until their sessions are visible', async () => {
  const h = harness({
    categories: sampleCategories, workspaces: sampleWorkspaces, sessions: sampleSessions,
    sessionStatus: new Map([['s3', {
      running: false, pendingInteraction: { kind: 'question' }, completionUnread: true, completionFailed: false,
    }]]),
  });
  h.render();
  await flush();
  let tree = h.render();
  const category = id => byClass(tree, 'dpx-wc-cat').find(section => section.props['data-category-id'] === id);
  const items = node => byClass(node, 'dpx-wc-rollup-item').map(item => [item.props['data-state'], textOf(item)]);
  let dev = category('dev');
  let unclassified = category('__deepoex_unclassified__');
  assert.equal(byClass(dev, 'dpx-wc-rollup-item').length, 0, 'visible running session needs no parent rollup');
  assert.deepEqual(items(unclassified), [['warning', '1']]);
  assert.equal(byClass(unclassified, 'dpx-wc-cat-head')[0].props['aria-expanded'], false);

  // Collapse the active workspace: both its own row and the expanded category
  // header now expose the hidden running state.
  byClass(dev, 'dpx-wc-ws-toggle')[0].props.onClick();
  tree = h.render();
  dev = category('dev');
  assert.deepEqual(items(byClass(dev, 'dpx-wc-ws-row')[0]), [['ongoing', '1']]);
  assert.deepEqual(items(byClass(dev, 'dpx-wc-cat-head')[0]), [['ongoing', '1']]);
  assert.equal(byClass(dev, 'dpx-wc-session').length, 0);

  // Expanding the workspace exposes the session row directly and removes both
  // redundant rollups.
  byClass(dev, 'dpx-wc-ws-toggle')[0].props.onClick();
  tree = h.render();
  dev = category('dev');
  assert.equal(byClass(dev, 'dpx-wc-rollup-item').length, 0);
  assert.equal(byClass(dev, 'dpx-wc-session').length, 1);

  // Collapsing the category still keeps the running count on its header.
  byClass(dev, 'dpx-wc-cat-head')[0].props.onClick();
  tree = h.render();
  dev = category('dev');
  assert.equal(byClass(dev, 'dpx-wc-cat-head')[0].props['aria-expanded'], false);
  assert.deepEqual(items(byClass(dev, 'dpx-wc-cat-head')[0]), [['ongoing', '1']]);
  assert.equal(byClass(dev, 'dpx-wc-session').length, 0);

  // The collapsed Unclassified category already summarizes the pending
  // session in its non-active workspace. Expanding it moves that summary to
  // both the category header (because the workspace is still folded) and the
  // workspace row itself.
  byClass(category('__deepoex_unclassified__'), 'dpx-wc-cat-head')[0].props.onClick();
  tree = h.render();
  unclassified = category('__deepoex_unclassified__');
  assert.deepEqual(items(byClass(unclassified, 'dpx-wc-cat-head')[0]), [['warning', '1']]);
  assert.deepEqual(items(byClass(unclassified, 'dpx-wc-ws-row')[0]), [['warning', '1']]);
  assert.equal(byClass(unclassified, 'dpx-wc-session').length, 0);

  byClass(unclassified, 'dpx-wc-ws-toggle')[0].props.onClick();
  tree = h.render();
  unclassified = category('__deepoex_unclassified__');
  assert.equal(byClass(unclassified, 'dpx-wc-rollup-item').length, 0);
  const session = byClass(unclassified, 'dpx-wc-session')[0];
  assert.equal(byClass(session, 'dpx-wc-dot')[0].props['data-state'], 'warning');
  assert.equal(textOf(byClass(session, 'dpx-wc-session-meta')[0]), 'status.compact.answer');
});

test('search input filters categories and shows a no-match state', async () => {
  const h = harness({ categories: sampleCategories, workspaces: sampleWorkspaces, sessions: sampleSessions });
  h.render();
  await flush();
  let tree = h.render();
  const search = byClass(tree, 'dpx-wc-search')[0];
  search.props.onChange({ target: { value: 'Beta 的任务' } });
  tree = h.render();
  const cats = byClass(tree, 'dpx-wc-cat');
  assert.equal(cats.length, 1);
  assert.equal(cats[0].props['data-category-id'], '__deepoex_unclassified__');
  assert.deepEqual(byClass(cats[0], 'dpx-wc-session-title').map(textOf), ['Beta 的任务']);
  byClass(tree, 'dpx-wc-search')[0].props.onChange({ target: { value: 'does-not-exist' } });
  tree = h.render();
  assert.ok(textNodes(tree).join('').includes('noMatches'));
});

test('sidebar category manager creates, renames, reorders, and deletes through RPC', async () => {
  const h = harness({ categories: sampleCategories, workspaces: sampleWorkspaces, sessions: sampleSessions });
  h.render();
  await flush();
  let tree = h.render();
  byAria(tree, 'manageAria')[0].props.onClick();
  tree = h.render();
  assert.ok(byAria(tree, 'newCategoryName').length === 1);
  byAria(tree, 'newCategoryName')[0].props.onChange({ target: { value: '学习' } });
  tree = h.render();
  const form = byAria(tree, 'newCategoryName')[0];
  // The nearest form owns submit. Locate it in the returned tree.
  const formNode = allElements(tree).find(el => el.type === 'form' && allElements(el).includes(form));
  formNode.props.onSubmit({ preventDefault: noop });
  await flush();
  tree = h.render();
  assert.deepEqual(h.categories.value.map(category => category.name), ['开发', '客户项目', '空分类', '学习']);
  assert.equal(h.calls.rpc.filter(call => call.action === 'categoryCreate').length, 1);

  byText(tree, 'rename')[0].props.onClick();
  tree = h.render();
  const edit = byAria(tree, 'rename')[0];
  assert.equal(edit.props.value, '开发');
  edit.props.onChange({ target: { value: '研发' } });
  tree = h.render();
  allElements(tree).find(el => el.type === 'form' && allElements(el).includes(byAria(tree, 'rename')[0])).props.onSubmit({ preventDefault: noop });
  await flush();
  tree = h.render();
  assert.equal(h.categories.value[0].name, '研发');
  assert.deepEqual(h.calls.rpc.filter(call => call.action === 'categoryRename').map(call => call.input), [{ id: 'dev', name: '研发' }]);

  byAria(tree, 'moveDown')[0].props.onClick();
  await flush();
  tree = h.render();
  assert.deepEqual(h.categories.value.map(category => category.name), ['客户项目', '研发', '空分类', '学习']);
  assert.deepEqual(h.calls.rpc.filter(call => call.action === 'categoryMove').map(call => call.input), [{ id: 'dev', direction: 1 }]);

  const deleteButtons = allElements(tree).filter(el => el.type === 'button' && textOf(el) === 'delete' && !el.props.disabled);
  deleteButtons[0].props.onClick();
  tree = h.render();
  byText(tree, 'confirmDelete')[0].props.onClick();
  await flush();
  tree = h.render();
  assert.deepEqual(h.categories.value.map(category => category.name), ['研发', '空分类', '学习']);
  assert.deepEqual(h.calls.rpc.filter(call => call.action === 'categoryDelete').map(call => call.input), [{ id: 'client' }]);
});

test('workspace menu renames, removes, reorders, starts sessions, and adds a picked workspace', async () => {
  const h = harness({ categories: sampleCategories, workspaces: sampleWorkspaces, sessions: sampleSessions });
  h.render();
  await flush();
  let tree = h.render();
  const plus = byAria(tree, 'newSession')[0];
  plus.props.onClick();
  assert.deepEqual(h.calls.startSession, ['w1']);
  await flush();
  tree = h.render();
  byAria(tree, 'addWorkspace')[0].props.onClick();
  await flush();
  tree = h.render();
  assert.equal(h.calls.pickDirectory, 1);
  assert.deepEqual(h.calls.create, ['D:/NewProject']);
  const unclassified = () => byClass(tree, 'dpx-wc-cat').find(section => section.props['data-category-id'] === '__deepoex_unclassified__');
  byClass(unclassified(), 'dpx-wc-cat-head')[0].props.onClick();
  tree = h.render();
  assert.ok(byClass(tree, 'dpx-wc-ws-title').map(textOf).includes('NewProject'));

  // Open Alpha's action menu, rename, then move it down within its category.
  const tagTriggers = byAria(tree, 'categoriesFor');
  tagTriggers[0].props.onClick({ preventDefault: noop, stopPropagation: noop });
  tree = h.render();
  let menu = byClass(tree, 'dpx-wc-menu')[0];
  byText(menu, 'rename')[0].props.onClick();
  tree = h.render();
  menu = byClass(tree, 'dpx-wc-menu')[0];
  const renameInput = byAria(menu, 'renameWorkspaceTitle')[0];
  renameInput.props.onChange({ target: { value: 'Alpha Renamed' } });
  tree = h.render();
  menu = byClass(tree, 'dpx-wc-menu')[0];
  allElements(menu).find(el => el.type === 'form').props.onSubmit({ preventDefault: noop });
  await flush();
  tree = h.render();
  assert.deepEqual(h.calls.rename, [['w1', 'Alpha Renamed']]);
  assert.ok(byClass(tree, 'dpx-wc-ws-title').map(textOf).includes('Alpha Renamed'));

  // Beta is the only workspace in Unclassified, then a second unclassified workspace is created and moved up.
  byAria(tree, 'addWorkspace')[0].props.onClick();
  await flush();
  tree = h.render();
  const betaTag = byAria(tree, 'categoriesFor').find(button => {
    const row = allElements(tree).find(el => el.props.className === 'dpx-wc-ws-row' && allElements(el).includes(button));
    return row && textOf(row).includes('Beta');
  });
  assert.ok(betaTag);
  betaTag.props.onClick({ preventDefault: noop, stopPropagation: noop });
  tree = h.render();
  const up = byAria(tree, 'moveWorkspaceUp')[0];
  assert.equal(up.props.disabled, true);
  const down = byAria(tree, 'moveWorkspaceDown')[0];
  assert.equal(down.props.disabled, false);
  down.props.onClick();
  await flush();
  tree = h.render();
  assert.deepEqual(h.calls.insertBefore, [['w2', 'created-2']]);

  // Remove a workspace: only the registration is deleted; its category data stays untouched.
  const alphaTag = byAria(tree, 'categoriesFor').find(button => {
    const row = allElements(tree).find(el => el.props.className === 'dpx-wc-ws-row' && allElements(el).includes(button));
    return row && textOf(row).includes('Alpha Renamed');
  });
  alphaTag.props.onClick({ preventDefault: noop, stopPropagation: noop });
  tree = h.render();
  menu = byClass(tree, 'dpx-wc-menu')[0];
  byText(menu, 'deleteWorkspace')[0].props.onClick();
  tree = h.render();
  menu = byClass(tree, 'dpx-wc-menu')[0];
  byText(menu, 'confirmRemove')[0].props.onClick();
  await flush();
  tree = h.render();
  assert.deepEqual(h.calls.delete, ['w1']);
  assert.deepEqual(h.categories.value[0].workspaceIds, ['w1']);
  assert.equal(byClass(tree, 'dpx-wc-ws-title').map(textOf).includes('Alpha Renamed'), false);
});

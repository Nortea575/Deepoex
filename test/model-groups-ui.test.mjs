import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';

const distClient = new URL('../dist/client.js', import.meta.url);
const noop = () => {};
const tick = () => new Promise(resolve => setImmediate(resolve));

function loadBuiltPlugin(ReactImpl) {
  const source = readFileSync(distClient, 'utf8');
  let definition;
  new Function('window', source)({ __ModuleLoader__: { load(value) { definition = value; } } });
  return definition.factory(request => {
    assert.equal(request, 'react');
    return ReactImpl;
  });
}

// A small hook shim: it preserves state and refs across re-renders and lets the
// tests invoke the real onClick/onChange handlers. There is no DOM or effect run.
function fakeHooks() {
  const states = [];
  const refs = [];
  let stateCursor = 0;
  let refCursor = 0;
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
    useEffect() {},
    useLayoutEffect() {},
  };
  return {
    React,
    beginRender() { stateCursor = 0; refCursor = 0; },
    hydrate(values) { states.splice(0, states.length, ...values); },
  };
}

const readySnapshot = (groups, extra = {}) => ({
  current: null, routable: null, groups, failures: [], status: 'ready', pending: null, error: null, ...extra,
});

function seatHarness(groups, extra = {}, config = undefined) {
  const fake = fakeHooks();
  const plugin = loadBuiltPlugin(fake.React);
  const snapshot = readySnapshot(groups, extra);
  const selectCalls = [];
  let registration;
  const registrations = [];
  const directory = {
    store: { subscribe: () => noop, getSnapshot: () => snapshot },
    load: () => Promise.resolve(snapshot),
    select: selection => { selectCalls.push(selection); return Promise.resolve({ ok: true }); },
  };
  const ctx = {
    locale: { register: () => noop, bind: () => key => key },
    effect: fn => fn(),
    slots: {
      inject: (_name, callback) => callback(),
      register: (options, component) => {
        registrations.push({ options, component });
        if (options.name === 'conversation.input.model') registration = component;
        return noop;
      },
    },
    inject: (_deps, callback) => callback(ctx),
    get: name => name === 'configForms' ? {
      whileServed: (_namespaces, register) => register(new Set(_namespaces)),
    } : undefined,
    modelDirectories: { directoryFor: sessionId => { assert.equal(sessionId, 'session-1'); return directory; } },
    sessions: { subagentAddress: () => undefined },
    connection: {}, layout: {}, uiWorkspace: {},
  };
  plugin.apply(ctx, config);
  assert.equal(typeof registration, 'function');
  return {
    selectCalls,
    registrations,
    fake,
    hydrate: fake.hydrate,
    render() {
      fake.beginRender();
      const wrapped = registration({
        sessionId: 'session-1', locked: false,
        t: key => ({ other: '其他', account: 'DeepSeek 账号' })[key] ?? key,
        useDocumentPortal: () => function Portal() { return null; },
      });
      return allElements(wrapped.type(wrapped.props));
    },
  };
}

function allElements(node, out = []) {
  if (Array.isArray(node)) {
    for (const child of node) allElements(child, out);
  } else if (node !== null && typeof node === 'object') {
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
const byClass = (elements, className) => elements.filter(element => element.props.className === className);
const hasClass = (elements, className) => elements.filter(element => element.props.className?.split(' ').includes(className));
const descendants = (element, predicate) => allElements(element).filter(predicate);
const vendorLabel = element => textOf(descendants(element, child => child.props.className === 'dpx-mg-model-name')[0]);
const vendorCount = element => textOf(descendants(element, child => child.props.className === 'dpx-mg-vendor-count')[0]);
const openSeat = seat => byClass(seat.render(), 'dpx-mg-trigger')[0].props.onClick();

function configRef(initial = false) {
  let value = initial;
  const listeners = new Set();
  return {
    get: () => value,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    set(next) {
      value = next;
      for (const listener of listeners) listener();
    },
    listenerCount: () => listeners.size,
  };
}

const searchGroups = [
  {
    id: 'magpie', name: 'Magpie',
    models: [
      { id: 'deepseek/v4', name: 'DeepSeek V4 Pro · OpenCode Go' },
      { id: 'gpt/5.4', name: 'GPT 5.4 Sol · OpenCode Zen Free' },
      { id: 'claude/opus', name: 'Claude Opus 4.6 · Antigravity (agy TUI)' },
      { id: 'kimi/k2', name: 'Kimi K2.5 Thinking · Kimi Work' },
      { id: 'qwen/q4', name: 'Qwen 4 Max · Qwen (China)' },
      { id: 'acme/omega-9', name: 'Friendly Chat · OpenCode Zen Free' },
      { id: 'misc/plain', name: 'Mystery Model' },
      { id: 'misc/blank', name: 'Blank Suffix ·   ' },
    ],
  },
  {
    id: 'magpie-responses', name: 'Magpie Responses',
    models: [
      { id: 'openai/gpt-5', name: 'GPT 5 Codex · ChatGPT' },
      { id: 'openai/gpt-4', name: 'GPT 4 Codex · OpenAI' },
      { id: 'deepseek/v4r', name: 'DeepSeek V4 Fast · OpenCode Go' },
      { id: 'misc/zeta', name: 'Zeta With Description · OpenCode Zen Free', description: 'zxqv-only-token' },
    ],
  },
  { id: 'some-other', name: 'Other Provider', models: [{ id: 'local/one', name: 'Local One · Whatever' }] },
];

const four = [
  {
    id: 'magpie', name: 'Magpie',
    models: [
      ...Array.from({ length: 12 }, (_, i) => ({ id: `m/go-${i}`, name: `M Go ${i} · OpenCode Go` })),
      ...Array.from({ length: 3 }, (_, i) => ({ id: `m/free-${i}`, name: `M Free ${i} · OpenCode Zen Free` })),
      { id: 'm/ag', name: 'M AG · Antigravity (agy TUI)' }, { id: 'm/kw', name: 'M KW · Kimi Work' }, { id: 'm/q', name: 'M Q · Qwen (China)' },
    ],
  },
  {
    id: 'magpie-responses', name: 'Magpie Responses',
    models: [
      ...Array.from({ length: 5 }, (_, i) => ({ id: `r/go-${i}`, name: `R Go ${i} · OpenCode Go` })),
      ...Array.from({ length: 4 }, (_, i) => ({ id: `r/cg-${i}`, name: `R CG ${i} · ChatGPT` })),
      ...Array.from({ length: 2 }, (_, i) => ({ id: `r/oa-${i}`, name: `R OA ${i} · OpenAI` })),
      { id: 'r/free', name: 'R Free · OpenCode Zen Free' },
    ],
  },
  {
    id: 'magpie-anthropic', name: 'Magpie Anthropic',
    models: Array.from({ length: 6 }, (_, i) => ({ id: `a/go-${i}`, name: `A Go ${i} · OpenCode Go` })),
  },
  { id: 'magpie-gemini', name: 'Magpie Gemini', models: [{ id: 'g/go', name: 'G Go · OpenCode Go' }] },
];

test('closed trigger renders without document and opens the grouped list', {
  skip: existsSync(distClient) ? false : 'run npm run build first',
}, () => {
  assert.equal(typeof document, 'undefined');
  const seat = seatHarness(searchGroups);
  let elements = seat.render();
  let [trigger] = byClass(elements, 'dpx-mg-trigger');
  assert.ok(trigger);
  assert.equal(trigger.props['aria-expanded'], false);
  assert.equal(byClass(elements, 'dpx-mg-menu').length, 0);

  trigger.props.onClick();
  elements = seat.render();
  [trigger] = byClass(elements, 'dpx-mg-trigger');
  assert.equal(trigger.props['aria-expanded'], true);
  assert.ok(byClass(elements, 'dpx-mg-menu')[0]);
  assert.deepEqual(byClass(elements, 'dpx-mg-provider-head').map(textOf), ['Magpie', 'Magpie Responses', 'Other Provider']);
});

test('group list shows clickable vendor entries and hides every Magpie model', {
  skip: existsSync(distClient) ? false : 'run npm run build first',
}, () => {
  const seat = seatHarness(searchGroups);
  openSeat(seat);
  let elements = seat.render();
  const [trigger] = byClass(elements, 'dpx-mg-trigger');
  const [menu] = byClass(elements, 'dpx-mg-menu');
  assert.equal(trigger.props['aria-controls'], menu.props.id);
  const [list] = byClass(elements, 'dpx-mg-groups');
  assert.equal(list.props.role, 'menu');
  assert.equal(list.props['aria-label'], 'model');
  assert.equal(list.props.hidden, false);
  assert.equal(elements.find(element => element.props.role === 'searchbox').props.value, '');

  const entries = hasClass(elements, 'dpx-mg-vendor-entry');
  assert.deepEqual(entries.map(vendorLabel), [
    'OpenCode Go', 'OpenCode Zen Free', 'Antigravity (agy TUI)', 'Kimi Work', 'Qwen (China)', '其他',
    'ChatGPT', 'OpenAI', 'OpenCode Go', 'OpenCode Zen Free',
  ]);
  assert.deepEqual(entries.map(vendorCount), ['1', '2', '1', '1', '1', '2', '1', '1', '1', '1']);
  assert.ok(entries.every(entry => entry.type === 'button' && entry.props.role === 'menuitem' && entry.props['aria-haspopup'] === 'menu'));

  const rows = elements.filter(element => element.props.role === 'menuitemradio');
  assert.deepEqual(rows.map(row => row.props.title), ['Local One · Whatever · local/one']);
  assert.equal(elements.some(element => element.props.title?.startsWith('Claude Opus')), false);
  assert.equal(byClass(elements, 'dpx-mg-vendor-head').length, 0, 'expand-all headings are gone');
});

test('clicking a vendor shows only its models and the back button returns to the group list', {
  skip: existsSync(distClient) ? false : 'run npm run build first',
}, async () => {
  const seat = seatHarness(searchGroups);
  openSeat(seat);
  let entries = hasClass(seat.render(), 'dpx-mg-vendor-entry');
  entries.find(entry => vendorLabel(entry) === 'OpenCode Zen Free').props.onClick();
  let elements = seat.render();

  const [back] = byClass(elements, 'dpx-mg-back');
  assert.ok(back);
  assert.equal(textOf(back), 'Magpie / OpenCode Zen Free');
  assert.equal(hasClass(elements, 'dpx-mg-vendor-entry').length, 0);
  assert.equal(byClass(elements, 'dpx-mg-provider-head').length, 0);
  let rows = elements.filter(element => element.props.role === 'menuitemradio');
  assert.deepEqual(rows.map(row => row.props.title), [
    'GPT 5.4 Sol · OpenCode Zen Free · gpt/5.4',
    'Friendly Chat · OpenCode Zen Free · acme/omega-9',
  ]);
  assert.equal(rows.every(row => row.props['aria-checked'] === false && row.props.tabIndex === -1), true);
  const [search] = elements.filter(element => element.props.role === 'searchbox');
  assert.equal(search.props.value, '');
  assert.equal(search.props['aria-activedescendant'], rows[0].props.id);
  assert.equal(rows[0].props.className.includes('dpx-mg-active'), true);
  assert.equal(rows[1].props.className.includes('dpx-mg-active'), false);

  rows[1].props.onClick();
  await tick();
  assert.deepEqual(seat.selectCalls, [{ provider: 'magpie', model: 'acme/omega-9' }]);
  assert.equal(byClass(seat.render(), 'dpx-mg-menu').length, 0, 'successful choice closes the menu');

  // Reopen and walk back with a fresh group-list instance.
  const backSeat = seatHarness(searchGroups);
  openSeat(backSeat);
  entries = hasClass(backSeat.render(), 'dpx-mg-vendor-entry');
  entries.find(entry => vendorLabel(entry) === 'OpenCode Zen Free').props.onClick();
  elements = backSeat.render();
  byClass(elements, 'dpx-mg-back')[0].props.onClick();
  elements = backSeat.render();
  assert.equal(hasClass(elements, 'dpx-mg-vendor-entry').length, 10);
  assert.equal(elements.filter(element => element.props.role === 'menuitemradio').length, 1);
});

test('single-vendor Magpie providers also show a vendor entry first, then only their models', {
  skip: existsSync(distClient) ? false : 'run npm run build first',
}, async () => {
  const seat = seatHarness(four);
  openSeat(seat);
  let elements = seat.render();
  let entries = hasClass(elements, 'dpx-mg-vendor-entry');
  assert.equal(entries.length, 11);
  assert.equal(elements.filter(element => element.props.role === 'menuitemradio').length, 0, 'no Magpie model is visible before opening a vendor');
  assert.deepEqual(entries.slice(9).map(vendorLabel), ['OpenCode Go', 'OpenCode Go']);
  assert.deepEqual(entries.slice(9).map(vendorCount), ['6', '1']);

  entries[9].props.onClick();
  elements = seat.render();
  assert.equal(textOf(byClass(elements, 'dpx-mg-back')[0]), 'Magpie Anthropic / OpenCode Go');
  let rows = elements.filter(element => element.props.role === 'menuitemradio');
  assert.equal(rows.length, 6);
  assert.deepEqual(rows.map(row => row.props.title), Array.from({ length: 6 }, (_, i) => `A Go ${i} · OpenCode Go · a/go-${i}`));

  await tick();
  rows[2].props.onClick();
  await tick();
  assert.deepEqual(seat.selectCalls, [{ provider: 'magpie-anthropic', model: 'a/go-2' }]);
});

test('search filters vendor entry counts, survives opening a group, and clearing restores that group', {
  skip: existsSync(distClient) ? false : 'run npm run build first',
}, async () => {
  const seat = seatHarness(searchGroups);
  openSeat(seat);
  let elements = seat.render();
  elements.find(element => element.props.role === 'searchbox').props.onChange({ target: { value: 'gpt' } });
  elements = seat.render();
  assert.deepEqual(byClass(elements, 'dpx-mg-provider-head').map(textOf), ['Magpie', 'Magpie Responses']);
  let entries = hasClass(elements, 'dpx-mg-vendor-entry');
  assert.deepEqual(entries.map(vendorLabel), ['OpenCode Zen Free', 'ChatGPT', 'OpenAI']);
  assert.deepEqual(entries.map(vendorCount), ['1', '1', '1']);
  assert.equal(elements.find(element => element.props.role === 'searchbox').props.value, 'gpt');

  entries[0].props.onClick();
  elements = seat.render();
  let [search] = elements.filter(element => element.props.role === 'searchbox');
  assert.equal(search.props.value, 'gpt');
  let rows = elements.filter(element => element.props.role === 'menuitemradio');
  assert.deepEqual(rows.map(row => row.props.title), ['GPT 5.4 Sol · OpenCode Zen Free · gpt/5.4']);

  const [clear] = byClass(elements, 'dpx-mg-search-clear');
  assert.ok(clear);
  clear.props.onClick();
  elements = seat.render();
  [search] = elements.filter(element => element.props.role === 'searchbox');
  assert.equal(search.props.value, '');
  rows = elements.filter(element => element.props.role === 'menuitemradio');
  assert.deepEqual(rows.map(row => row.props.title), [
    'GPT 5.4 Sol · OpenCode Zen Free · gpt/5.4', 'Friendly Chat · OpenCode Zen Free · acme/omega-9',
  ]);
});

test('root and effort panes keep the two entries and reasoning choices', {
  skip: existsSync(distClient) ? false : 'run npm run build first',
}, () => {
  const groups = JSON.parse(JSON.stringify(searchGroups));
  groups[0].models.find(model => model.id === 'qwen/q4').reasoning = {
    efforts: [{ id: 'low', name: 'Low' }, { id: 'high', name: 'High' }], defaultEffort: 'low',
  };
  const seat = seatHarness(groups, { current: { provider: 'magpie', model: 'qwen/q4' }, routable: true });
  openSeat(seat);
  let elements = seat.render();
  const [trigger] = byClass(elements, 'dpx-mg-trigger');
  assert.equal(trigger.props.title, 'Qwen 4 Max · Qwen (China) · Low');
  assert.equal(trigger.props['aria-label'], 'ariaEffort');
  let cells = elements.filter(element => element.props.role === 'menuitem' && element.props.className === 'dpx-mg-cell');
  assert.deepEqual(cells.map(cell => textOf(cell)), ['modelQwen 4 Max · Qwen (China)', 'effortLow']);
  cells[1].props.onClick();
  elements = seat.render();
  const levels = elements.filter(element => element.props.role === 'menuitemradio');
  assert.deepEqual(levels.map(level => level.props['aria-checked']), [true, false]);
  assert.deepEqual(levels.map(level => textOf(level)), ['Low', 'High']);
  assert.equal(hasClass(elements, 'dpx-mg-vendor-entry').length, 0);
});

test('a selection error stays beside the closed trigger and uses the inline alert while open', {
  skip: existsSync(distClient) ? false : 'run npm run build first',
}, () => {
  const seat = seatHarness(searchGroups);
  const boom = 'session/writer-held: session is busy';
  seat.hydrate([false, 'root', '', null, false, boom, null]);
  let elements = seat.render();
  assert.equal(byClass(elements, 'dpx-mg-menu').length, 0);
  const [overlay] = byClass(elements, 'dpx-mg-trigger-error');
  assert.ok(overlay);
  assert.equal(overlay.props.role, 'alert');
  assert.ok(descendants(overlay, element => element.children?.includes(boom)).length > 0);
  const [close] = byClass(allElements(overlay), 'dpx-mg-error-close');
  assert.ok(close);
  assert.equal(close.props['aria-label'], 'dismiss');
  assert.equal(typeof close.props.onClick, 'function');

  seat.hydrate([true, 'model', '', null, false, boom, null]);
  elements = seat.render();
  assert.equal(byClass(elements, 'dpx-mg-trigger-error').length, 0);
  assert.ok(elements.some(element => element.props.className === 'dpx-mg-error' && element.props.role === 'alert' && textOf(element).includes(boom)));

  seat.hydrate([false, 'root', '', null, false, null, null]);
  assert.equal(byClass(seat.render(), 'dpx-mg-trigger-error').length, 0);
});

const routeGroupModels = [
  {
    id: 'magpie', name: 'Magpie',
    models: [
      { id: 'group/deepseek-v4.1-flash-1214', name: 'Deepseek v4.1 flash 1214' },
      { id: 'deepseek/v4', name: 'DeepSeek V4 Pro · OpenCode Go' },
      { id: 'group/kimi', name: 'Kimi3.1 Pro' },
    ],
  },
  {
    id: 'magpie-responses', name: 'Magpie Responses',
    models: [
      { id: 'openai/gpt-5', name: 'GPT 5 Codex · ChatGPT' },
      { id: 'group/gpt-6-luna', name: 'GPT 6-luna' },
    ],
  },
  {
    id: 'some-other', name: 'Other Provider',
    models: [{ id: 'local/grouping-test', name: 'Grouping is not a route group · Other' }],
  },
];

test('the plugin config defaults off and keeps the ordinary grouped model menu', {
  skip: existsSync(distClient) ? false : 'run npm run build first',
}, () => {
  const settings = configRef(false);
  const seat = seatHarness(routeGroupModels, {}, { onlyReadMagpieRouteGroups: settings });
  openSeat(seat);
  const elements = seat.render();
  assert.deepEqual(byClass(elements, 'dpx-mg-provider-head').map(textOf), ['Magpie', 'Magpie Responses', 'Other Provider']);
  assert.ok(hasClass(elements, 'dpx-mg-vendor-entry').length > 0);
  assert.equal(elements.some(element => element.props.className === 'dpx-mg-route-groups'), false);
  assert.equal(elements.some(element => element.props.title === 'Deepseek v4.1 flash 1214 · group/deepseek-v4.1-flash-1214'), false);
});

test('only-read Magpie route groups lists just the three group/* choices and selects their original provider pair', {
  skip: existsSync(distClient) ? false : 'run npm run build first',
}, async () => {
  const settings = configRef(true);
  const seat = seatHarness(routeGroupModels, {}, { onlyReadMagpieRouteGroups: settings });
  openSeat(seat);
  let elements = seat.render();
  assert.deepEqual(byClass(elements, 'dpx-mg-provider-head').map(textOf), ['routeGroups']);
  assert.equal(hasClass(elements, 'dpx-mg-vendor-entry').length, 0);
  assert.equal(hasClass(elements, 'dpx-mg-route-groups').length, 1);
  let rows = elements.filter(element => element.props.role === 'menuitemradio');
  assert.deepEqual(rows.map(row => row.props.title), [
    'Deepseek v4.1 flash 1214 · group/deepseek-v4.1-flash-1214',
    'Kimi3.1 Pro · group/kimi',
    'GPT 6-luna · group/gpt-6-luna',
  ]);
  assert.deepEqual(rows.map(row => textOf(row)), [
    'Deepseek v4.1 flash 1214group/deepseek-v4.1-flash-1214',
    'Kimi3.1 Progroup/kimi',
    'GPT 6-lunagroup/gpt-6-luna',
  ]);
  assert.deepEqual(rows.map(row => row.props['aria-checked']), [false, false, false]);
  assert.equal(elements.some(element => element.props.title === 'DeepSeek V4 Pro · OpenCode Go · deepseek/v4'), false);
  assert.equal(elements.some(element => element.props.title === 'GPT 5 Codex · ChatGPT · openai/gpt-5'), false);
  assert.equal(seat.selectCalls.length, 0, 'opening the filtered menu neither switches nor writes anything');

  rows[2].props.onClick();
  await tick();
  assert.deepEqual(seat.selectCalls, [{ provider: 'magpie-responses', model: 'group/gpt-6-luna' }]);
});

test('switching the config in place re-renders between ordinary and route-group menus without losing the open list', {
  skip: existsSync(distClient) ? false : 'run npm run build first',
}, () => {
  const settings = configRef(false);
  const seat = seatHarness(routeGroupModels, {}, { onlyReadMagpieRouteGroups: settings });
  openSeat(seat);
  let elements = seat.render();
  assert.deepEqual(byClass(elements, 'dpx-mg-provider-head').map(textOf), ['Magpie', 'Magpie Responses', 'Other Provider']);
  settings.set(true);
  elements = seat.render();
  assert.deepEqual(byClass(elements, 'dpx-mg-provider-head').map(textOf), ['routeGroups']);
  assert.equal(elements.filter(element => element.props.role === 'menuitemradio').length, 3);
  settings.set(false);
  elements = seat.render();
  assert.deepEqual(byClass(elements, 'dpx-mg-provider-head').map(textOf), ['Magpie', 'Magpie Responses', 'Other Provider']);
  assert.equal(hasClass(elements, 'dpx-mg-vendor-entry').length > 0, true);
});

test('a current non-group model stays selected after enabling the mode; no silent switch and no fake checkmark', {
  skip: existsSync(distClient) ? false : 'run npm run build first',
}, async () => {
  const settings = configRef(true);
  const seat = seatHarness(routeGroupModels, {
    current: { provider: 'magpie', model: 'deepseek/v4' }, routable: true,
  }, { onlyReadMagpieRouteGroups: settings });
  openSeat(seat);
  let elements = seat.render();
  const [trigger] = byClass(elements, 'dpx-mg-trigger');
  assert.equal(trigger.props.title, 'DeepSeek V4 Pro · OpenCode Go');
  assert.equal(seat.selectCalls.length, 0);
  assert.ok(elements.some(element => element.props.className === 'dpx-mg-cell'));

  const [modelCell] = elements.filter(element => element.props.className === 'dpx-mg-cell');
  modelCell.props.onClick();
  elements = seat.render();
  const rows = elements.filter(element => element.props.role === 'menuitemradio');
  assert.equal(rows.length, 3);
  assert.deepEqual(rows.map(row => row.props['aria-checked']), [false, false, false]);
  assert.equal(seat.selectCalls.length, 0);
  rows[0].props.onClick();
  await tick();
  assert.deepEqual(seat.selectCalls, [{ provider: 'magpie', model: 'group/deepseek-v4.1-flash-1214' }]);
});

test('route-group mode shows an explicit empty state when no group/* model exists', {
  skip: existsSync(distClient) ? false : 'run npm run build first',
}, () => {
  const seat = seatHarness(searchGroups, {}, { onlyReadMagpieRouteGroups: configRef(true) });
  openSeat(seat);
  const elements = seat.render();
  assert.equal(byClass(elements, 'dpx-mg-provider-head').length, 0);
  assert.equal(hasClass(elements, 'dpx-mg-model-name').length, 0);
  assert.ok(elements.some(element => element.props.className === 'dpx-mg-empty' && textOf(element) === 'noModels'));
});

test('route-group search matches five group models by id subsequence and supports keyboard activation state', {
  skip: existsSync(distClient) ? false : 'run npm run build first',
}, async () => {
  const groups = [{
    id: 'magpie', name: 'Magpie',
    models: [
      { id: 'group/alpha', name: 'Alpha' }, { id: 'group/beta', name: 'Beta' },
      { id: 'group/gamma', name: 'Gamma' }, { id: 'group/delta', name: 'Delta' },
      { id: 'group/epsilon', name: 'Epsilon' }, { id: 'plain/omega', name: 'Omega' },
    ],
  }];
  const seat = seatHarness(groups, {}, { onlyReadMagpieRouteGroups: configRef(true) });
  openSeat(seat);
  let elements = seat.render();
  assert.equal(elements.filter(element => element.props.role === 'menuitemradio').length, 5);
  const [search] = elements.filter(element => element.props.role === 'searchbox');
  assert.ok(search);
  search.props.onChange({ target: { value: 'gama' } });
  elements = seat.render();
  assert.deepEqual(elements.filter(element => element.props.role === 'menuitemradio').map(row => row.props.title), ['Gamma · group/gamma']);
  const [activeRow] = elements.filter(element => element.props.role === 'menuitemradio' && element.props['aria-checked'] === false);
  assert.equal(activeRow.props.className.includes('dpx-mg-active'), true);
  assert.equal(byClass(elements, 'dpx-mg-provider-head').map(textOf).join(), 'routeGroups');
  activeRow.props.onClick();
  await tick();
  assert.deepEqual(seat.selectCalls, [{ provider: 'magpie', model: 'group/gamma' }]);
});

test('plugin page registers the Deepoex row configuration form and the bundle pointer to it', () => {
  const seat = seatHarness(routeGroupModels);
  const pluginsSlots = seat.registrations
    .filter(entry => entry.options.name.startsWith('plugins.'))
    .map(entry => ({ name: entry.options.name, key: entry.options.key, locale: entry.options.locale }));
  assert.deepEqual(pluginsSlots, [
    { name: 'plugins.row.config', key: '@deepoex/desktop#@deepoex/desktop:bridge', locale: '@deepoex/desktop:bridge:model-groups' },
    { name: 'plugins.bundle.config', key: '@deepoex/desktop', locale: '@deepoex/desktop:bridge:model-groups' },
  ]);
  const setting = seat.registrations.find(entry => entry.options.name === 'plugins.row.config').component;
  const t = key => key;
  seat.fake.beginRender();
  assert.equal(setting({ view: 'summary', form: undefined, t }), 'settingSummary');
  seat.fake.beginRender();
  const unavailable = setting({ view: 'page', form: undefined, t });
  const controls = allElements(unavailable);
  assert.equal(controls.find(element => element.props.role === 'switch').props.disabled, true);
  assert.ok(controls.some(element => element.props.className === 'dpx-rg-config-status' && textOf(element) === 'settingUnavailable'));
  const location = seat.registrations.find(entry => entry.options.name === 'plugins.bundle.config').component;
  seat.fake.beginRender();
  const pointer = allElements(location({ t }));
  assert.ok(pointer.some(element => element.props.className === 'dpx-rg-config-hint' && textOf(element) === 'settingLocation'));
  assert.equal(textOf(allElements(unavailable).find(element => element.props.className === 'dpx-rg-config-hint')), 'settingHint');
});

test('the config checkbox drafts a value and saves only through form.mutate with the route-group field op and revision', {
  skip: existsSync(distClient) ? false : 'run npm run build first',
}, async () => {
  const seat = seatHarness(routeGroupModels, {}, { onlyReadMagpieRouteGroups: configRef(false) });
  const setting = seat.registrations.find(entry => entry.options.name === 'plugins.row.config').component;
  const t = key => key;
  let state = { value: { onlyReadMagpieRouteGroups: false }, status: 'ready', writable: true, revision: 11 };
  const mutations = [];
  const form = {
    get state() { return state; },
    async mutate(ops, revision) {
      mutations.push({ ops, revision });
      state = { value: { onlyReadMagpieRouteGroups: ops[0].value }, status: 'ready', writable: true, revision: revision + 1 };
      return true;
    },
  };
  const renderSetting = () => {
    seat.fake.beginRender();
    return allElements(setting({ view: 'page', form, t }));
  };
  let elements = renderSetting();
  let toggle = elements.find(element => element.props.role === 'switch');
  let save = elements.find(element => element.props.className === 'dpx-rg-save');
  assert.equal(toggle.props.checked, false);
  assert.equal(toggle.props.disabled, false);
  assert.equal(save.props.disabled, true);
  assert.deepEqual(mutations, []);
  assert.equal(elements.some(element => /已保存/.test(textOf(element))), false, 'displaying the setting does not write it');

  toggle.props.onChange({ target: { checked: true } });
  elements = renderSetting();
  toggle = elements.find(element => element.props.role === 'switch');
  save = elements.find(element => element.props.className === 'dpx-rg-save');
  assert.equal(toggle.props.checked, true);
  assert.equal(save.props.disabled, false);
  assert.deepEqual(mutations, [], 'changing the checkbox is only a draft until Save is submitted');
  assert.equal(byClass(elements, 'dpx-mg-menu').length, 0);

  const formNode = elements.find(element => element.type === 'form' && element.props.className === 'dpx-rg-config');
  await formNode.props.onSubmit({ preventDefault: noop });
  assert.deepEqual(mutations, [{
    ops: [{ op: 'set', path: ['onlyReadMagpieRouteGroups'], value: true }], revision: 11,
  }]);
  elements = renderSetting();
  toggle = elements.find(element => element.props.role === 'switch');
  save = elements.find(element => element.props.className === 'dpx-rg-save');
  assert.equal(toggle.props.checked, true);
  assert.equal(save.props.disabled, true);
  assert.equal(elements.some(element => element.props.className === 'dpx-rg-config-error'), false);
});

import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import * as modelGroups from '../src/client/model-groups.js';
import {
  MAGPIE_PROVIDERS, buildGroupedProviders, isMagpieRouteGroup, matchesModel, orderProviders, routeGroupChoices, vendorOf,
} from '../src/client/model-groups.js';

const repeat = (vendor, count) => Array.from({ length: count }, () => vendor);

function modelsFor(provider, schedule) {
  return schedule.map((vendor, index) => {
    const tag = String(index + 1).padStart(2, '0');
    return { id: `${provider}/model-${tag}`, name: `${provider} Model ${tag} · ${vendor}` };
  });
}

const magpie = {
  id: 'magpie', name: 'Magpie',
  models: modelsFor('magpie', [
    ...repeat('OpenCode Go', 2), ...repeat('OpenCode Zen Free', 1), ...repeat('OpenCode Go', 4),
    ...repeat('Antigravity (agy TUI)', 1), ...repeat('OpenCode Go', 3), ...repeat('OpenCode Zen Free', 1),
    ...repeat('OpenCode Go', 2), ...repeat('Kimi Work', 1), ...repeat('Qwen (China)', 1),
    ...repeat('OpenCode Go', 1), ...repeat('OpenCode Zen Free', 1),
  ]),
};
const magpieResponses = {
  id: 'magpie-responses', name: 'Magpie Responses',
  models: modelsFor('magpie-responses', [
    ...repeat('OpenCode Go', 2), ...repeat('ChatGPT', 1), ...repeat('OpenCode Go', 2),
    ...repeat('OpenAI', 1), ...repeat('OpenCode Go', 1), ...repeat('ChatGPT', 2),
    ...repeat('OpenCode Zen Free', 1), ...repeat('ChatGPT', 1), ...repeat('OpenAI', 1),
  ]),
};
const magpieAnthropic = { id: 'magpie-anthropic', name: 'Magpie Anthropic', models: modelsFor('magpie-anthropic', repeat('OpenCode Go', 6)) };
const magpieGemini = { id: 'magpie-gemini', name: 'Magpie Gemini', models: modelsFor('magpie-gemini', repeat('OpenCode Go', 1)) };
const four = [magpie, magpieResponses, magpieAnthropic, magpieGemini];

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

const ids = list => list.map(item => item.id);
const deepFreeze = value => {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
};

test('Magpie provider list is the four frozen route ids', () => {
  assert.deepEqual([...MAGPIE_PROVIDERS], ['magpie', 'magpie-responses', 'magpie-anthropic', 'magpie-gemini']);
  assert.ok(Object.isFrozen(MAGPIE_PROVIDERS));
  assert.equal(Object.hasOwn(modelGroups, 'OTHER_VENDOR'), false, 'no reserved sentinel string is exported');
});

test('vendorOf uses the last spaced middle dot and trims; missing or empty suffixes are null', () => {
  assert.equal(vendorOf('Claude Opus 4.6 · Antigravity (agy TUI)'), 'Antigravity (agy TUI)');
  assert.equal(vendorOf('Prefix · Middle · Last'), 'Last');
  assert.equal(vendorOf('Name ·   Qwen (China)  '), 'Qwen (China)');
  assert.equal(vendorOf('Name · __other__'), '__other__', 'a real suffix is never treated as a sentinel');
  assert.equal(vendorOf('Name · '), null);
  assert.equal(vendorOf('Name ·    '), null);
  assert.equal(vendorOf('Name·Tail'), null);
  assert.equal(vendorOf('Plain name'), null);
});

test('matchesModel is a case-insensitive ordered subsequence over name or id only', () => {
  const model = { id: 'acme/omega-9', name: 'Friendly Chat · OpenCode Zen Free', description: 'zxqv hidden' };
  assert.equal(matchesModel(model, ''), true);
  assert.equal(matchesModel(model, '   '), true);
  assert.equal(matchesModel(model, 'frndly'), true);
  assert.equal(matchesModel(model, 'FRIENDLY'), true);
  assert.equal(matchesModel(model, '  FrIeNdLy  '), true);
  assert.equal(matchesModel(model, 'aom9'), true);
  assert.equal(matchesModel(model, 'ylr'), false);
  assert.equal(matchesModel(model, 'zxqv'), false);
  assert.equal(matchesModel(model, 'friendlyzzz'), false);
  assert.equal(matchesModel({ id: 'deepseek/v4', name: 'DeepSeek V4 Pro · OpenCode Go' }, 'v4'), true);
  assert.equal(matchesModel({ id: 'deepseek/v4', name: 'DeepSeek V4 Pro · OpenCode Go' }, '4v'), false);
});

test('account and official providers lead while other providers keep catalog order', () => {
  const groups = [
    { id: 'other-b', name: 'B', models: [] }, { id: 'deepseek-official', name: 'Official', models: [] },
    { id: 'other-a', name: 'A', models: [] }, { id: 'deepseek-account', name: 'Account', models: [] },
  ];
  assert.deepEqual(ids(orderProviders(groups)), ['deepseek-account', 'deepseek-official', 'other-b', 'other-a']);
  assert.deepEqual(ids(groups), ['other-b', 'deepseek-official', 'other-a', 'deepseek-account'], 'input order is untouched');
});

test('four Magpie providers group to the expected counts, order and 37 models', () => {
  const output = buildGroupedProviders(four);
  assert.deepEqual(ids(output), ['magpie', 'magpie-responses', 'magpie-anthropic', 'magpie-gemini']);
  assert.equal(output.reduce((sum, provider) => sum + provider.models.length, 0), 37);
  const [m, r, a, g] = output;
  assert.deepEqual([m.models.length, r.models.length, a.models.length, g.models.length], [18, 12, 6, 1]);

  assert.equal(m.grouped, true);
  assert.deepEqual(m.vendors.map(v => [v.id, v.count]), [
    ['OpenCode Go', 12], ['OpenCode Zen Free', 3], ['Antigravity (agy TUI)', 1], ['Kimi Work', 1], ['Qwen (China)', 1],
  ]);
  for (const vendor of m.vendors) {
    assert.equal(vendor.other, false);
    assert.equal(vendor.label, vendor.id);
    assert.equal(vendor.count, vendor.models.length);
    assert.equal(`${vendor.label} · ${vendor.count}`, `${vendor.id} · ${vendor.count}`);
    assert.ok(vendor.models.every(model => vendorOf(model.name) === vendor.id));
  }
  assert.equal(`${m.vendors[0].label} · ${m.vendors[0].count}`, 'OpenCode Go · 12');

  assert.equal(r.grouped, true);
  assert.deepEqual(r.vendors.map(v => [v.id, v.count]), [
    ['OpenCode Go', 5], ['ChatGPT', 4], ['OpenAI', 2], ['OpenCode Zen Free', 1],
  ]);

  assert.equal(a.grouped, true);
  assert.deepEqual(a.vendors.map(v => [v.id, v.count]), [['OpenCode Go', 6]]);
  assert.deepEqual(a.models, magpieAnthropic.models);
  assert.equal(g.grouped, true);
  assert.deepEqual(g.vendors.map(v => [v.id, v.count]), [['OpenCode Go', 1]]);
  assert.deepEqual(g.models, magpieGemini.models);
});

test('grouped output keeps original model references, order and coverage without duplicates', () => {
  const snapshot = JSON.stringify(four);
  const output = buildGroupedProviders(four);
  assert.equal(JSON.stringify(four), snapshot, 'input is not mutated');
  for (const provider of output) {
    const source = four.find(group => group.id === provider.id);
    assert.notEqual(provider, source);
    assert.equal(provider.id, source.id);
    assert.equal(provider.name, source.name);
    const listed = provider.grouped ? provider.vendors.flatMap(vendor => vendor.models) : provider.models;
    assert.deepEqual(provider.models, listed, 'models is the display-order flattening');
    assert.equal(new Set(listed).size, listed.length, 'no duplicate model rows');
    assert.equal(listed.length, source.models.length, 'no dropped model rows');
    assert.ok(listed.every(model => source.models.includes(model)), 'original object references are preserved');
    for (const vendor of provider.vendors) {
      const positions = vendor.models.map(model => source.models.indexOf(model));
      assert.deepEqual(positions, [...positions].sort((x, y) => x - y), 'models inside a vendor keep catalog order');
    }
  }
  const outputRefs = output.flatMap(provider => provider.models);
  const inputRefs = four.flatMap(provider => provider.models);
  assert.equal(new Set(outputRefs).size, 37);
  assert.ok(outputRefs.every(model => inputRefs.includes(model)));
});

test('frozen input works and grouped vendors use first appearance order with other last', () => {
  const groups = deepFreeze([{
    id: 'magpie', name: 'Magpie',
    models: [
      { id: 'a', name: 'Alpha · Vendor A' }, { id: 'b', name: 'Broken' },
      { id: 'c', name: 'Gamma · Vendor B' }, { id: 'd', name: 'Delta · ' },
      { id: 'e', name: 'Epsilon · Vendor A' }, { id: 'f', name: 'Zeta · Vendor A · Vendor C' },
      { id: 'g', name: 'Eta · Vendor B' },
    ],
  }]);
  const before = JSON.stringify(groups);
  const [out] = buildGroupedProviders(groups);
  assert.equal(JSON.stringify(groups), before);
  assert.equal(out.grouped, true);
  assert.deepEqual(out.vendors.map(vendor => vendor.id), ['Vendor A', 'Vendor B', 'Vendor C', null]);
  assert.deepEqual(out.vendors.map(vendor => vendor.other), [false, false, false, true]);
  assert.deepEqual(out.vendors.map(v => ids(v.models)), [['a', 'e'], ['c', 'g'], ['f'], ['b', 'd']]);
  assert.equal(out.vendors.at(-1).label, null);
  assert.deepEqual(out.vendors.at(-1), { id: null, other: true, label: null, models: [groups[0].models[1], groups[0].models[3]], count: 2 });
  assert.deepEqual(out.vendors.at(-1).models, [groups[0].models[1], groups[0].models[3]]);
});

test('every Magpie provider exposes vendor entries even with one real bucket or only the other bucket', () => {
  const groups = [
    { id: 'magpie', name: 'Magpie', models: [{ id: 'a', name: 'Only · Same' }, { id: 'b', name: 'Also · Same' }] },
    { id: 'magpie-gemini', name: 'Gemini', models: [{ id: 'c', name: 'No suffix' }, { id: 'd', name: 'Empty · ' }] },
  ];
  const output = buildGroupedProviders(groups);
  assert.equal(output[0].grouped, true);
  assert.deepEqual(output[0].vendors.map(v => [v.id, v.other, v.count]), [['Same', false, 2]]);
  assert.deepEqual(output[0].models, groups[0].models);
  assert.equal(output[1].grouped, true);
  assert.deepEqual(output[1].vendors.map(v => [v.id, v.other, v.count]), [[null, true, 2]]);
  assert.deepEqual(output[1].models, groups[1].models);
});

test('missing-suffix models form the other bucket without being mistaken for a real vendor', () => {
  const oneRealSuffix = [{
    id: 'magpie', name: 'Magpie',
    models: [
      { id: 'a', name: 'Alpha · Only Vendor' },
      { id: 'b', name: 'Broken without suffix' },
      { id: 'c', name: 'Empty suffix ·   ' },
      { id: 'd', name: 'Delta · Only Vendor' },
    ],
  }];
  const frozen = deepFreeze(JSON.parse(JSON.stringify(oneRealSuffix)));
  const [grouped] = buildGroupedProviders(frozen);
  assert.equal(grouped.grouped, true);
  assert.deepEqual(grouped.vendors.map(vendor => [vendor.id, vendor.other, vendor.count]), [
    ['Only Vendor', false, 2], [null, true, 2],
  ]);
  assert.deepEqual(ids(grouped.models), ['a', 'd', 'b', 'c'], 'vendor order puts other last');
  const [filtered] = buildGroupedProviders(frozen, 'only');
  assert.equal(filtered.grouped, true);
  assert.deepEqual(filtered.vendors.map(vendor => [vendor.id, vendor.other, vendor.count]), [['Only Vendor', false, 2]]);
  assert.deepEqual(ids(filtered.models), ['a', 'd']);

  const twoRealSuffixes = [{
    id: 'magpie', name: 'Magpie',
    models: [
      { id: 'a', name: 'Alpha · Vendor One' },
      { id: 'b', name: 'Broken without suffix' },
      { id: 'c', name: 'Gamma · Vendor Two' },
      { id: 'd', name: 'Empty suffix · ' },
      { id: 'e', name: 'Epsilon · Vendor One' },
    ],
  }];
  const [groupedTwo] = buildGroupedProviders(twoRealSuffixes);
  assert.equal(groupedTwo.grouped, true);
  assert.deepEqual(groupedTwo.vendors.map(vendor => [vendor.id, vendor.other, vendor.count]), [
    ['Vendor One', false, 2], ['Vendor Two', false, 1], [null, true, 2],
  ]);
  assert.deepEqual(ids(groupedTwo.vendors.at(-1).models), ['b', 'd']);
  assert.deepEqual(ids(groupedTwo.models), ['a', 'e', 'c', 'b', 'd']);
});

test('a real __other__ suffix is a normal vendor and stays separate from the missing-suffix bucket', () => {
  const groups = [{
    id: 'magpie', name: 'Magpie',
    models: [
      { id: 'a', name: 'Alpha · Real Vendor' },
      { id: 'b', name: 'Broken without suffix' },
      { id: 'c', name: 'Gamma · __other__' },
      { id: 'd', name: 'Empty suffix · ' },
      { id: 'e', name: 'Epsilon · Real Vendor' },
    ],
  }];
  const [out] = buildGroupedProviders(groups);
  assert.equal(out.grouped, true);
  assert.deepEqual(out.vendors.map(vendor => [vendor.id, vendor.other, vendor.label, vendor.count]), [
    ['Real Vendor', false, 'Real Vendor', 2],
    ['__other__', false, '__other__', 1],
    [null, true, null, 2],
  ]);
  assert.notEqual(out.vendors[1], out.vendors[2], 'the real label and the missing bucket are distinct');
  assert.deepEqual(ids(out.vendors[1].models), ['c']);
  assert.deepEqual(ids(out.vendors[2].models), ['b', 'd']);
  assert.deepEqual(ids(out.models), ['a', 'e', 'c', 'b', 'd']);
  const [onlyOtherVendor] = buildGroupedProviders([{
    id: 'magpie', name: 'Magpie', models: [{ id: 'x', name: 'X · __other__' }, { id: 'y', name: 'Y · __other__' }],
  }]);
  assert.equal(onlyOtherVendor.grouped, true, 'even a lone real __other__ bucket is a clickable vendor entry');
  assert.deepEqual(onlyOtherVendor.vendors.map(vendor => [vendor.id, vendor.other, vendor.count]), [['__other__', false, 2]]);
});

test('non-Magpie providers stay flat and are not split by display-name suffixes', () => {
  const groups = [
    { id: 'magpie-extra', name: 'Magpie Extra', models: [{ id: 'x1', name: 'X One · Vendor A' }, { id: 'x2', name: 'X Two · Vendor B' }] },
    { id: 'MAGPIE', name: 'Upper', models: [{ id: 'u1', name: 'U One · Vendor A' }, { id: 'u2', name: 'U Two · ' }] },
    { id: 'magpie-gemini ', name: 'Trailing Space', models: [{ id: 't1', name: 'T One · Vendor A' }] },
    { id: 'openai', name: 'OpenAI', models: [{ id: 'o1', name: 'O One · Vendor A' }, { id: 'o2', name: 'O Two · Vendor B' }] },
  ];
  const output = buildGroupedProviders(groups);
  assert.deepEqual(ids(output), ids(groups));
  for (const provider of output) {
    assert.equal(provider.grouped, false);
    assert.equal(provider.vendors.length, 0);
    assert.equal(provider.models.length, groups.find(group => group.id === provider.id).models.length);
  }
  assert.deepEqual(ids(output[0].models), ['x1', 'x2']);
});

test('search matches name and id, hides empty vendors and providers, and keeps Magpie grouped', () => {
  assert.deepEqual(ids(buildGroupedProviders(searchGroups, '   ')), ['magpie', 'magpie-responses', 'some-other']);
  assert.deepEqual(buildGroupedProviders(searchGroups, '   '), buildGroupedProviders(searchGroups));

  const friendly = buildGroupedProviders(searchGroups, '  frndly  ');
  assert.deepEqual(ids(friendly), ['magpie']);
  assert.equal(friendly[0].grouped, true);
  assert.deepEqual(friendly[0].vendors.map(v => [v.id, v.count]), [['OpenCode Zen Free', 1]]);
  assert.deepEqual(ids(friendly[0].vendors[0].models), ['acme/omega-9']);
  assert.deepEqual(ids(friendly[0].models), ['acme/omega-9']);

  const byId = buildGroupedProviders(searchGroups, 'aom9');
  assert.deepEqual(ids(byId), ['magpie']);
  assert.deepEqual(byId[0].vendors.map(v => ids(v.models)), [['acme/omega-9']]);

  const opus = buildGroupedProviders(searchGroups, 'opus');
  assert.deepEqual(ids(opus), ['magpie']);
  assert.equal(opus[0].grouped, true, 'still nested with one visible vendor bucket');
  assert.deepEqual(opus[0].vendors.map(v => [v.id, v.count]), [['Antigravity (agy TUI)', 1]]);

  const fast = buildGroupedProviders(searchGroups, 'v4fast');
  assert.deepEqual(ids(fast), ['magpie-responses']);
  assert.equal(fast[0].grouped, true);
  assert.deepEqual(fast[0].vendors.map(v => [v.id, v.count]), [['OpenCode Go', 1]]);

  const gpt = buildGroupedProviders(searchGroups, 'GPT');
  assert.deepEqual(ids(gpt), ['magpie', 'magpie-responses']);
  assert.deepEqual(gpt[0].vendors.map(v => [v.id, v.count]), [['OpenCode Zen Free', 1]]);
  assert.deepEqual(gpt[1].vendors.map(v => [v.id, v.count]), [['ChatGPT', 1], ['OpenAI', 1]]);
  assert.equal(gpt[0].grouped, true);
  assert.equal(gpt[1].grouped, true);

  assert.deepEqual(buildGroupedProviders(searchGroups, 'zxqv'), [], 'description is not searched');
  assert.deepEqual(buildGroupedProviders(searchGroups, 'no-such-model-anywhere'), []);
  assert.deepEqual(buildGroupedProviders(searchGroups, 'gpt'), buildGroupedProviders(searchGroups, '  gpt  '));
});

test('search keeps non-Magpie providers flat and filters their models', () => {
  const groups = [
    { id: 'magpie', name: 'Magpie', models: [{ id: 'a-1', name: 'Alpha One · Vendor A' }, { id: 'b-1', name: 'Beta One · Vendor B' }] },
    { id: 'openai', name: 'OpenAI', models: [{ id: 'x-1', name: 'GPT One · Vendor A' }, { id: 'y-1', name: 'Other One · Vendor B' }] },
  ];
  const output = buildGroupedProviders(groups, 'gPt');
  assert.deepEqual(ids(output), ['openai']);
  assert.equal(output[0].grouped, false);
  assert.deepEqual(ids(output[0].models), ['x-1']);
});

test('buildGroupedProviders does not modify its input, even with a query', () => {
  const copy = JSON.parse(JSON.stringify(searchGroups));
  const frozen = deepFreeze(JSON.parse(JSON.stringify(searchGroups)));
  buildGroupedProviders(searchGroups, 'gpt');
  const fromFrozen = buildGroupedProviders(frozen, 'gpt');
  assert.deepEqual(JSON.parse(JSON.stringify(searchGroups)), copy);
  assert.deepEqual(JSON.parse(JSON.stringify(fromFrozen)), JSON.parse(JSON.stringify(buildGroupedProviders(searchGroups, 'gpt'))));
  assert.notEqual(fromFrozen[0], frozen[0]);
});

test('Magpie route-group membership is the model id group/ prefix, not a display name or provider id', () => {
  assert.equal(isMagpieRouteGroup({ id: 'group/deepseek-v4.1-flash-1214', name: 'Deepseek v4.1 flash 1214' }), true);
  assert.equal(isMagpieRouteGroup({ id: 'group/kimi', name: 'Kimi3.1 Pro' }), true);
  assert.equal(isMagpieRouteGroup({ id: 'group/gpt-6-luna', name: 'GPT 6-luna' }), true);
  assert.equal(isMagpieRouteGroup({ id: 'deepseek/v4', name: 'Grouped model · OpenCode Go' }), false);
  assert.equal(isMagpieRouteGroup({ id: 'other/group/not-a-prefix', name: 'group/ in id' }), false);
  assert.equal(isMagpieRouteGroup({ id: 123, name: 'group/not-string' }), false);
  assert.equal(isMagpieRouteGroup(null), false);
});

test('route-group choices keep only group/* models with their real provider id and preserve catalog order and references', () => {
  const groups = [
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
    { id: 'magpie-anthropic', name: 'Magpie Anthropic', models: [{ id: 'claude/opus', name: 'Claude Opus · Go' }] },
  ];
  const copy = structuredClone(groups);
  const choices = routeGroupChoices(groups);
  assert.deepEqual(choices.map(choice => [choice.providerId, choice.model.id, choice.model.name]), [
    ['magpie', 'group/deepseek-v4.1-flash-1214', 'Deepseek v4.1 flash 1214'],
    ['magpie', 'group/kimi', 'Kimi3.1 Pro'],
    ['magpie-responses', 'group/gpt-6-luna', 'GPT 6-luna'],
  ]);
  assert.equal(choices[0].model, groups[0].models[0]);
  assert.equal(choices[2].model, groups[1].models[1]);
  assert.deepEqual(groups, copy);
  assert.deepEqual(routeGroupChoices([]), []);
  assert.deepEqual(routeGroupChoices([{ id: 'magpie', name: 'Magpie', models: [{ id: 'deepseek/v4', name: 'Group loud · Go' }] }]), []);
});

test('route-group query uses the same case-insensitive ordered subsequence over full model name or id', () => {
  const groups = [
    {
      id: 'magpie', name: 'Magpie',
      models: [
        { id: 'group/alpha', name: 'Alpha' },
        { id: 'group/kimi', name: 'Kimi3.1 Pro' },
        { id: 'group/gpt-6-luna', name: 'GPT 6-luna' },
        { id: 'group/other', name: 'Kimi Pro' },
        { id: 'plain/kimi', name: 'Kimi unbucketed · Go' },
      ],
    },
  ];
  assert.deepEqual(routeGroupChoices(groups, 'KIMI').map(choice => choice.model.id), ['group/kimi', 'group/other']);
  assert.deepEqual(routeGroupChoices(groups, 'g6l').map(choice => choice.model.id), ['group/gpt-6-luna']);
  assert.deepEqual(routeGroupChoices(groups, 'kmsi'), []);
  assert.deepEqual(routeGroupChoices(groups, '').map(choice => choice.model.id), ['group/alpha', 'group/kimi', 'group/gpt-6-luna', 'group/other']);
});

test('manifest targets version 1.6.4 and DSH 0.3.0-rc.3', () => {
  const manifest = JSON.parse(readFileSync(new URL('../bundle/package.json', import.meta.url), 'utf8'));
  assert.equal(manifest.version, '1.6.4');
  assert.equal(manifest.engines.dsh, '^0.3.0-rc.3');
  assert.deepEqual(manifest.files, [
    'index.js', 'rules.js', 'client.js', 'cordis.patch.yml', 'locale/*.json', 'icon.svg',
    'quota.host.js', 'delete.host.js', 'ignore-store.js', 'category-store.js',
  ]);
});

const distClient = new URL('../dist/client.js', import.meta.url);

test('built client loads and registers the composer seat without declaring children', {
  skip: existsSync(distClient) ? false : 'run npm run build first',
}, () => {
  const source = readFileSync(distClient, 'utf8');
  assert.equal(/^\s*(?:export|import)\s/m.test(source), false, 'browser bundle has no ESM import/export syntax');
  let definition;
  new Function('window', source)({ __ModuleLoader__: { load(value) { definition = value; } } });
  assert.equal(definition.id, '@deepoex/desktop');
  const React = { createElement: () => { throw new Error('not rendered in this test'); }, Fragment: Symbol('react.fragment') };
  const plugin = definition.factory(request => {
    assert.equal(request, 'react');
    return React;
  });
  assert.deepEqual(plugin.inject, ['slots', 'locale', 'layout', 'connection', 'sessions', 'uiWorkspace', 'workspaces', 'contextMenus']);

  function run(injectAvailable) {
    const calls = { register: [], inject: [], slotInject: [], locale: [] };
    const ctx = {
      locale: {
        register(ns, dictionaries) { calls.locale.push({ ns, dictionaries }); return () => {}; },
        bind(ns) { return key => `${ns}:${key}`; },
      },
      effect(fn) { return fn(); },
      slots: {
        inject(name, callback) { calls.slotInject.push(name); return callback(); },
        register(options, component) { calls.register.push({ options, component }); return () => {}; },
      },
      inject(deps, callback) { calls.inject.push(deps); if (injectAvailable) callback(ctx); },
      get() { return undefined; },
      sessions: { subagentAddress() { return undefined; } },
      connection: {}, layout: {}, uiWorkspace: {},
    };
    plugin.apply(ctx);
    return calls;
  }

  const unavailable = run(false);
  assert.deepEqual(unavailable.inject, [['modelDirectories']]);
  assert.equal(unavailable.register.some(call => call.options.name === 'conversation.input.model'), false);
  assert.ok(unavailable.register.some(call => call.options.name === 'main'), 'other features still install');
  assert.ok(unavailable.register.some(call => call.options.name === 'sidebar.footer.action'));

  const available = run(true);
  const categorySeat = available.register.find(call => call.options.name === 'sidebar.workspaces');
  assert.ok(categorySeat, 'workspace categories replace the sidebar workspace browser');
  assert.equal(categorySeat.options.priority, -1);
  assert.equal(categorySeat.options.locale, '@deepoex/desktop:bridge:workspace-categories');
  assert.equal(Object.hasOwn(categorySeat.options, 'children'), false);
  assert.equal(typeof categorySeat.component, 'function');
  const seats = available.register.filter(call => call.options.name === 'conversation.input.model');
  assert.equal(seats.length, 1);
  const [{ options, component }] = seats;
  assert.equal(options.priority, -1);
  assert.equal(options.locale, '@deepoex/desktop:bridge:model-groups');
  assert.equal(Object.hasOwn(options, 'children'), false);
  assert.equal(typeof component, 'function');
  for (const child of ['conversation.input.model.label', 'conversation.input.model.options', 'conversation.input.model.pane']) {
    assert.equal(available.register.some(call => call.options.name === child), false, `${child} is not declared`);
  }
  const groupsLocale = available.locale.find(entry => entry.ns === '@deepoex/desktop:bridge:model-groups');
  assert.ok(groupsLocale);
  assert.equal(groupsLocale.dictionaries.zh.dismiss, '关闭提示');
  assert.equal(groupsLocale.dictionaries.en.dismiss, 'Dismiss');
});

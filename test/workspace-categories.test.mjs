import assert from 'node:assert/strict';
import test from 'node:test';
import {
  aggregateSessionStatuses, buildCategorySections, relativeTimeLabel, sessionStatusModel, UNCLASSIFIED_SECTION,
} from '../src/client/workspace-categories.js';

const workspaces = [
  { workspaceId: 'w1', title: 'Alpha 项目', path: 'D:/work/alpha', sessionIds: ['s1', 's2', 's3'] },
  { workspaceId: 'w2', title: 'Beta', path: 'D:/study/beta', sessionIds: ['s4', 's5'] },
  { workspaceId: 'w3', title: 'Gamma', path: 'D:/tmp/gamma', sessionIds: [] },
];
const sessions = {
  byId: {
    s1: { id: 's1', displayTitle: '修复分类树', running: true, blank: false, origin: 'user' },
    s2: { id: 's2', displayTitle: '归档旧任务', running: false, blank: false },
    s3: { id: 's3', displayTitle: 'subagent row', blank: false, origin: 'subagent' },
    s4: { id: 's4', displayTitle: 'Review sidebar', running: false, blank: false, origin: 'side' },
    s5: { id: 's5', displayTitle: 'New chat', running: false, blank: true, retainedBy: { mainView: 1 } },
  },
};
const categories = [
  { id: 'c-dev', name: '开发', workspaceIds: ['w1', 'w2', 'deleted-workspace'] },
  { id: 'c-client', name: '客户项目', workspaceIds: ['w1'] },
  { id: 'c-empty', name: '空分类', workspaceIds: [] },
];

function build(extra = {}) {
  return buildCategorySections({
    categories, workspaceItems: workspaces, sessionState: sessions,
    archivedSessionIds: ['s2'], pinnedSessionIds: ['s1'],
    archivedFilter: 'hide', query: '', unclassifiedLabel: '未分类', ...extra,
  });
}

test('categories keep their order and labels, and unclassified is the last section', () => {
  const result = build();
  assert.deepEqual(result.sections.map(section => [section.id, section.name]), [
    ['c-dev', '开发'], ['c-client', '客户项目'], ['c-empty', '空分类'], [UNCLASSIFIED_SECTION, '未分类'],
  ]);
  assert.equal(result.empty, false);
});

test('a workspace with several labels appears in every category without duplicating sessions inside one', () => {
  const result = build();
  const dev = result.sections[0];
  const client = result.sections[1];
  assert.deepEqual(dev.workspaces.map(row => row.workspace.workspaceId), ['w1', 'w2']);
  assert.deepEqual(client.workspaces.map(row => row.workspace.workspaceId), ['w1']);
  assert.deepEqual(dev.workspaces[0].sessions.map(session => session.id), ['s1']);
  assert.deepEqual(client.workspaces[0].sessions.map(session => session.id), ['s1']);
  assert.equal(dev.workspaces[0].workspace, workspaces[0]);
  assert.equal(client.workspaces[0].workspace, workspaces[0]);
});

test('unclassified contains only unlabelled existing workspaces and assigned refs never leak', () => {
  const result = build();
  const unclassified = result.sections.at(-1);
  assert.deepEqual(unclassified.workspaces.map(row => row.workspace.workspaceId), ['w3']);
  assert.equal(unclassified.kind, 'unclassified');
  assert.deepEqual(result.sections[0].workspaces[0].sessions.map(s => s.id), ['s1']);
});

test('workspace order and membership order drive sections; session flags are derived', () => {
  const reordered = build({
    workspaceItems: [workspaces[2], workspaces[1], workspaces[0]],
    categories: [{ id: 'c', name: '全部', workspaceIds: ['w1', 'w2'] }],
  });
  assert.deepEqual(reordered.sections[0].workspaces.map(row => row.workspace.workspaceId), ['w2', 'w1']);
  const first = build().sections[0].workspaces[0].sessions[0];
  assert.deepEqual(first, {
    id: 's1', title: '修复分类树', titleText: '', running: true, runningSubagentCount: 0, pendingKind: undefined,
    completed: false, failed: false, blank: false, pinned: true, archived: false, updatedAt: 0, current: false,
  });
});

test('archived sessions support hide, show, and archived-only filters; archived rows drop pinned status', () => {
  assert.deepEqual(build().sections[0].workspaces[0].sessions.map(s => s.id), ['s1']);
  const shown = build({ archivedFilter: 'show' });
  assert.deepEqual(shown.sections[0].workspaces[0].sessions.map(s => s.id), ['s1', 's2']);
  assert.equal(shown.sections[0].workspaces[0].sessions[1].archived, true);
  assert.equal(shown.sections[0].workspaces[0].sessions[1].pinned, false);
  const only = build({ archivedFilter: 'only', pinnedSessionIds: ['s1', 's2'] });
  assert.deepEqual(only.sections[0].workspaces.map(row => row.workspace.workspaceId), ['w1']);
  assert.deepEqual(only.sections[0].workspaces[0].sessions.map(s => s.id), ['s2']);
  assert.equal(only.sections[0].workspaces[0].sessions[0].pinned, false);
  assert.deepEqual(only.sections[2].workspaces, [], 'workspaces without archived sessions leave the archived-only view');
});

test('subagent and side sessions made visible by the Host list stay out of workspace rows', () => {
  const result = build({ archivedFilter: 'show', categories: [{ id: 'c', name: '全部', workspaceIds: ['w1', 'w2'] }] });
  assert.deepEqual(result.sections[0].workspaces[0].sessions.map(s => s.id), ['s1', 's2']);
  const wild = build({ archivedFilter: 'show', categories: [{ id: 'c', name: '全部', workspaceIds: ['w2'] }] });
  assert.deepEqual(wild.sections[0].workspaces[0].sessions.map(s => s.id), ['s5']);
});

test('only the selected provisional blank becomes a localized New Session row', () => {
  const selected = build({
    categories: [{ id: 'c', name: '全部', workspaceIds: ['w2'] }],
    newSessionLabel: '新会话',
  });
  assert.equal(selected.sections[0].workspaces[0].sessions[0].title, '新会话');
  const other = structuredClone(sessions);
  other.byId.s5.retainedBy.mainView = 0;
  const hidden = build({
    categories: [{ id: 'c', name: '全部', workspaceIds: ['w2'] }],
    sessionState: other,
  });
  assert.deepEqual(hidden.sections[0].workspaces[0].sessions, []);
});

test('search matches category names, workspace titles and paths, and session titles case-insensitively', () => {
  const byCategory = build({ query: '客户' });
  assert.deepEqual(byCategory.sections.map(section => section.id), ['c-client']);
  assert.deepEqual(byCategory.sections[0].workspaces.map(row => row.workspace.workspaceId), ['w1']);
  assert.deepEqual(byCategory.sections[0].workspaces[0].sessions.map(s => s.id), ['s1']);

  const byPath = build({ query: 'STUDY' });
  assert.deepEqual(byPath.sections.map(section => section.id), ['c-dev']);
  assert.deepEqual(byPath.sections[0].workspaces.map(row => row.workspace.workspaceId), ['w2']);
  assert.deepEqual(byPath.sections[0].workspaces[0].sessions.map(s => s.id), ['s5']);

  const bySession = build({ query: '修复' });
  assert.deepEqual(bySession.sections.map(section => section.id), ['c-dev', 'c-client']);
  for (const section of bySession.sections) {
    assert.deepEqual(section.workspaces.map(row => row.workspace.workspaceId), ['w1']);
    assert.deepEqual(section.workspaces[0].sessions.map(s => s.id), ['s1']);
  }
});

test('search does not resurrect archived or hidden-origin session rows and reports no matches', () => {
  assert.equal(build({ query: '归档' }).empty, true);
  assert.equal(build({ query: 'subagent' }).empty, true);
  assert.equal(build({ query: 'Review sidebar' }).empty, true);
  assert.deepEqual(build({ query: '归档', archivedFilter: 'show' }).sections.map(section => section.id), ['c-dev', 'c-client']);
  const none = build({ query: 'no-such-item' });
  assert.equal(none.empty, true);
  assert.deepEqual(none.sections, []);
});

test('empty input remains usable and workspaces assigned only to missing categories stay unclassified', () => {
  const result = buildCategorySections({
    categories: [], workspaceItems: [], sessionState: sessions,
    archivedSessionIds: [], pinnedSessionIds: [], query: '', archivedFilter: 'hide', unclassifiedLabel: '未分类',
  });
  assert.equal(result.empty, true);
  assert.deepEqual(result.sections.map(section => section.id), [UNCLASSIFIED_SECTION]);

  const orphan = build({
    categories: [{ id: 'known', name: '空', workspaceIds: ['ghost'] }],
  });
  assert.deepEqual(orphan.sections[1].workspaces.map(row => row.workspace.workspaceId), ['w1', 'w2', 'w3']);
});

test('session status precedence matches native: pending, running/subagents, then unread completion', () => {
  const base = { running: false, runningSubagentCount: 0, completed: false, failed: false };
  assert.deepEqual(sessionStatusModel(base), { primary: { state: 'idle', key: 'status.idle' }, labels: [], trailing: undefined });
  for (const [pendingKind, state, key, trailingKey] of [
    ['approval', 'warning', 'status.waitingApproval', 'status.compact.approval'],
    ['plan-review', 'warning', 'status.planReview', 'status.compact.planReview'],
    ['question', 'warning', 'status.waitingAnswer', 'status.compact.answer'],
  ]) {
    const approval = sessionStatusModel({
      ...base, pendingKind, running: true, runningSubagentCount: 2, completed: true, failed: true,
    });
    assert.deepEqual(approval.primary, { state, key });
    assert.deepEqual(approval.trailing, { state: 'warning', key: trailingKey });
    assert.deepEqual(approval.labels.map(label => label.key), [key, 'status.subagentsRunning.other', 'status.failed']);
    assert.equal(approval.labels[1].params.n, 2);
  }
  const running = sessionStatusModel({ ...base, running: true, completed: true });
  assert.deepEqual(running.primary, { state: 'ongoing', key: 'status.running' });
  assert.deepEqual(running.labels.map(label => [label.key, label.state]), [
    ['status.running', 'ongoing'], ['status.unread', 'done'],
  ]);
  assert.equal(running.trailing, undefined);
  const childOnly = sessionStatusModel({ ...base, runningSubagentCount: 1 });
  assert.deepEqual(childOnly.primary, { state: 'ongoing', key: 'status.subagentsRunning.one', params: { n: 1 } });
  assert.deepEqual(sessionStatusModel({ ...base, completed: true }).primary, { state: 'done', key: 'status.unread' });
  assert.deepEqual(sessionStatusModel({ ...base, completed: true, failed: true }).primary, { state: 'error', key: 'status.failed' });
});

test('live status overrides coarse summary.running and supplies pending, unread, and running-child facts', () => {
  const liveSessions = structuredClone(sessions);
  liveSessions.byId.child1 = { id: 'child1', displayTitle: 'child1', running: false, blank: false, origin: 'subagent' };
  liveSessions.byId.child2 = { id: 'child2', displayTitle: 'child2', running: true, blank: false, origin: 'subagent' };
  liveSessions.projectionsBySession = {
    s1: { values: { subagentCatalog: [{ id: 'child1' }, { id: 'child2' }] } },
  };
  const statuses = new Map([
    ['s1', { running: false, pendingInteraction: { kind: 'approval' }, completionUnread: true, completionFailed: false }],
    ['child1', { running: true }],
    ['child2', { running: false }],
  ]);
  const result = build({ sessionState: liveSessions, sessionStatuses: statuses, archivedFilter: 'show' });
  const first = result.sections[0].workspaces[0].sessions[0];
  assert.deepEqual({
    running: first.running, runningSubagentCount: first.runningSubagentCount, pendingKind: first.pendingKind,
    completed: first.completed, failed: first.failed, current: first.current,
  }, { running: false, runningSubagentCount: 1, pendingKind: 'approval', completed: true, failed: false, current: false });
  const archived = result.sections[0].workspaces[0].sessions[1];
  assert.equal(archived.archived, true);
  assert.equal(archived.pinned, false);
});

test('compact relative time labels cover now, minutes, hours, and days', () => {
  const t = (key, params) => params ? `${key}:${params.n}` : key;
  const now = 1_000_000_000;
  assert.equal(relativeTimeLabel(now - 30_000, now, t), 'timeNow');
  assert.equal(relativeTimeLabel(now + 30_000, now, t), 'timeNow');
  assert.equal(relativeTimeLabel(now - 5 * 60_000, now, t), 'timeMin:5');
  assert.equal(relativeTimeLabel(now - 3 * 3_600_000, now, t), 'timeHour:3');
  assert.equal(relativeTimeLabel(now - 2 * 86_400_000, now, t), 'timeDay:2');
});

test('collapsed-descendant rollups count each non-archived primary status once in priority order', () => {
  const base = { running: false, runningSubagentCount: 0, completed: false, failed: false };
  const items = aggregateSessionStatuses([
    { ...base, pendingKind: 'approval', running: true, completed: true },
    { ...base, running: true },
    { ...base, runningSubagentCount: 2 },
    { ...base, running: true, completed: true },
    { ...base, completed: true },
    { ...base, completed: true, failed: true },
    { ...base, archived: true, pendingKind: 'question' },
    { ...base },
  ]);
  assert.deepEqual(items, [
    { state: 'warning', count: 1 },
    { state: 'ongoing', count: 3 },
    { state: 'error', count: 1 },
    { state: 'done', count: 1 },
  ]);
  assert.deepEqual(aggregateSessionStatuses([]), []);
  assert.deepEqual(aggregateSessionStatuses([{ ...base, archived: true, running: true }]), []);
});

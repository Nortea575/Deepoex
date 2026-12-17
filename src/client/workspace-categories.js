// Pure grouping and display rules for workspace categories. No dependencies or side effects.

export const UNCLASSIFIED_SECTION = '__deepoex_unclassified__';

function includesText(value, query) {
  return typeof value === 'string' && value.toLowerCase().includes(query);
}

/**
 * Build the visible sections for the classified workspace list.
 *
 * A workspace assigned to several categories is emitted once in every one of
 * them. Category order and Workspace order are preserved. Sessions are derived
 * from the Workspace's own membership order; archived, subagent and side rows
 * follow the browser's display filter.
 */
export function buildCategorySections({
  categories = [],
  workspaceItems = [],
  sessionState,
  archivedSessionIds = [],
  pinnedSessionIds = [],
  sessionStatuses = new Map(),
  query = '',
  archivedFilter = 'hide',
  unclassifiedLabel = 'Ungrouped',
  newSessionLabel = 'New Session',
}) {
  const normalizedQuery = String(query ?? '').trim().toLowerCase();
  const archived = new Set(archivedSessionIds);
  const pinned = new Set(pinnedSessionIds);
  const sessionsById = sessionState?.byId ?? {};
  const currentId = Object.values(sessionsById)
    .find(summary => (summary?.retainedBy?.mainView ?? 0) > 0)?.id;
  const statusOf = id => sessionStatuses instanceof Map ? sessionStatuses.get(id) : sessionStatuses?.[id];
  const runningChildren = id => {
    const catalog = sessionState?.projectionsBySession?.[id]?.values?.subagentCatalog;
    if (!Array.isArray(catalog)) return 0;
    return catalog.reduce((count, child) => count
      + ((statusOf(child.id)?.running ?? sessionsById[child.id]?.running) === true ? 1 : 0), 0);
  };

  const rows = workspaceItems.map(workspace => {
    const sessions = [];
    for (const id of workspace.sessionIds ?? []) {
      const summary = sessionsById[id];
      if (!summary) continue;
      if (summary.origin === 'subagent' || summary.origin === 'side') continue;
      // The Host list keeps every provisional blank; only the one selected in
      // the main view is a visible New Session row.
      if (summary.blank && id !== currentId) continue;
      const isArchived = archived.has(id);
      if (archivedFilter === 'hide' && isArchived) continue;
      if (archivedFilter === 'only' && !isArchived) continue;
      const live = statusOf(id);
      const candidate = live?.pendingInteraction?.kind;
      const pendingKind = candidate === 'approval' || candidate === 'plan-review' || candidate === 'question'
        ? candidate : undefined;
      sessions.push({
        id,
        title: summary.blank ? newSessionLabel : (summary.displayTitle || summary.title || id),
        titleText: summary.blank ? '' : (summary.title ?? ''),
        running: live?.running ?? summary.running === true,
        runningSubagentCount: runningChildren(id),
        pendingKind,
        completed: live?.completionUnread === true,
        failed: live?.completionFailed === true,
        blank: summary.blank === true,
        pinned: !isArchived && pinned.has(id),
        archived: isArchived,
        updatedAt: typeof summary.updatedAt === 'number' ? summary.updatedAt : 0,
        current: id === currentId,
      });
    }
    return { workspace, sessions };
  });

  const visibleInSection = (row, sectionName) => {
    if (archivedFilter === 'only' && row.sessions.length === 0) return null;
    const sectionMatches = normalizedQuery === '' || includesText(sectionName, normalizedQuery);
    const workspaceMatches = normalizedQuery === ''
      || includesText(row.workspace.title, normalizedQuery)
      || includesText(row.workspace.path, normalizedQuery);
    let sessions = row.sessions;
    if (normalizedQuery !== '' && !sectionMatches && !workspaceMatches) {
      sessions = sessions.filter(session =>
        includesText(session.title, normalizedQuery) || includesText(session.titleText, normalizedQuery));
    }
    if (archivedFilter === 'only' && sessions.length === 0) return null;
    if (normalizedQuery !== '' && !sectionMatches && !workspaceMatches && sessions.length === 0) return null;
    return { workspace: row.workspace, sessions };
  };

  const sections = [];
  const knownWorkspaceIds = new Set();
  const assigned = new Set();
  for (const workspace of workspaceItems) knownWorkspaceIds.add(workspace.workspaceId);

  for (const category of categories) {
    const memberIds = new Set((category.workspaceIds ?? []).filter(id => knownWorkspaceIds.has(id)));
    for (const id of memberIds) assigned.add(id);
    const members = rows
      .filter(row => memberIds.has(row.workspace.workspaceId))
      .map(row => visibleInSection(row, category.name))
      .filter(Boolean);
    if (normalizedQuery !== '' && !includesText(category.name, normalizedQuery) && members.length === 0) continue;
    sections.push({
      id: category.id,
      name: category.name,
      kind: 'category',
      workspaces: members,
    });
  }

  const unclassified = rows
    .filter(row => !assigned.has(row.workspace.workspaceId))
    .map(row => visibleInSection(row, unclassifiedLabel))
    .filter(Boolean);
  if (normalizedQuery === '' || unclassified.length > 0) {
    sections.push({
      id: UNCLASSIFIED_SECTION,
      name: unclassifiedLabel,
      kind: 'unclassified',
      workspaces: unclassified,
    });
  }
  return {
    sections,
    empty: sections.every(section => section.workspaces.length === 0),
  };
}

/**
 * Native session-row status precedence, expressed as locale keys:
 * pending interaction, then running/subagents, then unread completion.
 */
export function sessionStatusModel(session) {
  const subagents = session.runningSubagentCount > 0 ? {
    state: 'ongoing',
    key: session.runningSubagentCount === 1 ? 'status.subagentsRunning.one' : 'status.subagentsRunning.other',
    params: { n: session.runningSubagentCount },
  } : undefined;
  let pending;
  let trailing;
  switch (session.pendingKind) {
    case 'approval':
      pending = { state: 'warning', key: 'status.waitingApproval' };
      trailing = { state: 'warning', key: 'status.compact.approval' };
      break;
    case 'plan-review':
      pending = { state: 'warning', key: 'status.planReview' };
      trailing = { state: 'warning', key: 'status.compact.planReview' };
      break;
    case 'question':
      pending = { state: 'warning', key: 'status.waitingAnswer' };
      trailing = { state: 'warning', key: 'status.compact.answer' };
      break;
    default:
      break;
  }
  const completion = session.completed ? {
    state: session.failed ? 'error' : 'done',
    key: session.failed ? 'status.failed' : 'status.unread',
  } : undefined;
  const statuses = [];
  if (pending) statuses.push(pending);
  else if (session.running) statuses.push({ state: 'ongoing', key: 'status.running' });
  if (subagents) statuses.push(subagents);
  if (completion) statuses.push(completion);
  return {
    primary: statuses[0] ?? { state: 'idle', key: 'status.idle' },
    labels: statuses,
    trailing,
  };
}

/**
 * Roll up the primary live state of non-archived descendants for a folded
 * category or workspace. One session contributes to one bucket only.
 */
export function aggregateSessionStatuses(sessions = []) {
  const counts = { warning: 0, ongoing: 0, error: 0, done: 0 };
  for (const session of sessions) {
    if (session.archived) continue;
    const { primary } = sessionStatusModel(session);
    if (Object.hasOwn(counts, primary.state)) counts[primary.state] += 1;
  }
  return Object.entries(counts)
    .filter(([, count]) => count > 0)
    .map(([state, count]) => ({ state, count }));
}

/** Compact relative time used in a session row's trailing resting label. */
export function relativeTimeLabel(updatedAt, now, t) {
  const minutes = Math.floor(Math.max(0, now - updatedAt) / 60_000);
  if (minutes < 1) return t('timeNow');
  if (minutes < 60) return t('timeMin', { n: minutes });
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return t('timeHour', { n: hours });
  return t('timeDay', { n: Math.floor(hours / 24) });
}

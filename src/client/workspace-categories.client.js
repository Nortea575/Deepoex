function installWorkspaceCategories(ctx, batchDelete) {
  const ns = panel + ':workspace-categories';
  const zh = {
    dismiss: '关闭提示', title: '工作区', manage: '分类', manageAria: '管理分类', manageTitle: '管理分类',
    back: '返回', done: '完成', addWorkspace: '添加工作区', expand: '展开侧栏查看工作区',
    searchPlaceholder: '搜索工作区或会话', searchAria: '搜索工作区或会话',
    archiveFilter: '归档会话', archiveHide: '隐藏已归档', archiveShow: '显示已归档', archiveOnly: '仅已归档',
    timeNow: '刚刚', timeMin: '{n}分钟', timeHour: '{n}小时', timeDay: '{n}天',
    unclassified: '未分类', emptyWorkspaces: '还没有工作区。', emptyCategory: '暂无工作区', noSessions: '暂无会话',
    noMatches: '没有匹配的工作区或会话。', loading: '正在读取…', loadingWorkspaces: '正在读取工作区…',
    workspacesUnavailable: '暂时无法读取工作区列表。',
    manageHelp: '拖动左侧手柄可调整分类顺序。分类只用于整理侧栏，删除分类不会删除工作区、会话或其中的文件。',
    dragCategoryHint: '拖动调整分类顺序', dragWorkspaceHint: '拖动调整工作区顺序；拖到分类标题上可添加该分类',
    newCategoryName: '新分类名称', newCategoryPlaceholder: '输入新分类名称', createCategory: '新建分类',
    emptyCategories: '还没有分类，请先新建。', rename: '重命名', save: '保存', cancel: '取消', delete: '删除',
    confirmDelete: '确认删除', deleteNote: '只删除此分类及其归属，不删除工作区或会话。',
    moveUp: '上移分类', moveDown: '下移分类', moveWorkspaceUp: '工作区上移', moveWorkspaceDown: '工作区下移',
    menuCategories: '分类（可多选）', noCategoriesForAssign: '还没有分类。', manageCategories: '管理分类…',
    categoriesFor: '设置分类', moreActions: '更多操作', newSession: '在此工作区新建会话',
    pinned: '已置顶', running: '正在运行',
    renameWorkspaceTitle: '工作区名称', deleteWorkspace: '移除此工作区登记…',
    deleteWorkspaceNote: '仅从 DSH 移除该工作区登记，不会删除目录和本地会话文件。',
    confirmRemove: '确认移除', batchSelect: '选择以批量删除', batchDeselect: '取消选择',
    archivedLocked: '已归档会话不能打开，请先取消归档。',
    archivedBadge: '已归档', rollupWarning: '{n} 个会话等待用户输入', rollupOngoing: '{n} 个会话正在进行',
    rollupError: '{n} 个会话执行失败且未读', rollupDone: '{n} 个会话有未读完成',
    badCategoryName: '分类名称不能为空，且不能超过 60 个字符。', categoryNameTaken: '已有同名分类。',
    badCategory: '分类已不存在，请刷新后重试。',
    badCategoryStore: '分类记录损坏，未做修改。请检查 DSH 用户目录。',
    badWorkspace: '工作区已不存在，请刷新列表。', ownerOnly: '仅 DSH 所有者可使用此功能。',
    ioError: '无法读写分类记录。', connectionError: '与 DSH 的连接异常，请稍后重试。',
    failed: '操作失败。', workspaceNameTaken: '已有同名工作区。', workspaceInvalidPath: '目录不可用，无法添加工作区。',
    workspaceFailed: '工作区操作失败。',
  };
  const en = {
    dismiss: 'Dismiss', title: 'Workspaces', manage: 'Categories', manageAria: 'Manage categories', manageTitle: 'Manage categories',
    back: 'Back', done: 'Done', addWorkspace: 'Add workspace', expand: 'Expand the sidebar to view workspaces',
    searchPlaceholder: 'Search workspaces or sessions', searchAria: 'Search workspaces or sessions',
    archiveFilter: 'Archived sessions', archiveHide: 'Hide archived', archiveShow: 'Show archived', archiveOnly: 'Archived only',
    timeNow: 'now', timeMin: '{n}min', timeHour: '{n}h', timeDay: '{n}d',
    unclassified: 'Uncategorized', emptyWorkspaces: 'No workspaces yet.',
    emptyCategory: 'No workspaces', noSessions: 'No sessions', noMatches: 'No matching workspaces or sessions.',
    loading: 'Loading…', loadingWorkspaces: 'Loading workspaces…', workspacesUnavailable: 'The workspace list is unavailable.',
    manageHelp: 'Drag the handle on the left to reorder categories. Categories only organize the sidebar; deleting a category never deletes a workspace, session or file.',
    dragCategoryHint: 'Drag to reorder categories', dragWorkspaceHint: 'Drag to reorder workspaces, or drop on a category heading to add that category',
    newCategoryName: 'New category name', newCategoryPlaceholder: 'Enter a category name', createCategory: 'Create',
    emptyCategories: 'No categories yet. Create one above.', rename: 'Rename', save: 'Save', cancel: 'Cancel', delete: 'Delete',
    confirmDelete: 'Delete', deleteNote: 'Deletes only this category and its assignments, not workspaces or sessions.',
    moveUp: 'Move category up', moveDown: 'Move category down', moveWorkspaceUp: 'Move workspace up',
    moveWorkspaceDown: 'Move workspace down', menuCategories: 'Categories (multiple allowed)',
    noCategoriesForAssign: 'No categories yet.', manageCategories: 'Manage categories…', categoriesFor: 'Set categories',
    moreActions: 'More actions', newSession: 'Start a session in this workspace', pinned: 'Pinned', running: 'Running',
    renameWorkspaceTitle: 'Workspace name', deleteWorkspace: 'Remove this workspace registration…',
    deleteWorkspaceNote: 'Removes only the DSH workspace registration. Folders and local session files are not deleted.',
    confirmRemove: 'Remove', batchSelect: 'Select for batch deletion', batchDeselect: 'Deselect',
    archivedLocked: 'Archived sessions cannot be opened. Unarchive it first.',
    archivedBadge: 'Archived', rollupWarning: '{n} sessions need your input', rollupOngoing: '{n} sessions are active',
    rollupError: '{n} sessions failed unread', rollupDone: '{n} sessions have unread completions',
    badCategoryName: 'A category name must be 1 to 60 characters.', categoryNameTaken: 'A category with that name already exists.',
    badCategory: 'The category no longer exists. Try again.', badCategoryStore: 'The category record is invalid. Nothing was changed. Check the DSH home folder.',
    badWorkspace: 'The workspace no longer exists. Refresh the list.', ownerOnly: 'Only the DSH owner can use this feature.',
    ioError: 'The category record could not be read or written.', connectionError: 'The DSH connection failed. Try again shortly.',
    failed: 'The operation failed.', workspaceNameTaken: 'A workspace with that name already exists.',
    workspaceInvalidPath: 'This folder cannot be added as a workspace.', workspaceFailed: 'The workspace operation failed.',
  };
  ctx.effect(() => ctx.locale.register(ns, { zh, en }));
  const translate = ctx.locale.bind(ns);
  const nativeWorkspaceTranslate = ctx.locale.bind('workspace');
  const workspaceSource = ctx.workspaces?.list;
  const sessionSource = ctx.sessions?.list;
  const subscribeWorkspaces = listener => workspaceSource.subscribe(listener);
  const readWorkspaces = () => workspaceSource.getSnapshot();
  const subscribeSessions = listener => sessionSource.subscribe(listener);
  const readSessions = () => sessionSource.getSnapshot();
  const EMPTY_SESSION_STATUSES = new Map();
  const readSessionStatuses = snapshot => snapshot;

  function wcIcon(name, size = 14, className = '') {
    const paths = {
      folder: ['M3 7a2 2 0 0 1 2-2h5l2.5 3H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z'],
      chevron: ['m9 6 6 6-6 6'],
      tag: ['M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z', 'M7.5 7.5h.01'],
      plus: ['M12 5v14M5 12h14'],
      more: ['M5 12h.01M12 12h.01M19 12h.01'],
      grip: ['M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01'],
      back: ['m15 6-6 6 6 6'],
      up: ['m6 15 6-6 6 6'],
      down: ['m6 9 6 6 6-6'],
      pin: ['M9 4h6l-1 6 3 3H7l3-3Z', 'M12 13v7'],
    };
    const classNameValue = ('dpx-wc-icon ' + className).trim();
    return h('svg', {
      className: classNameValue, width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
      stroke: 'currentColor', strokeWidth: name === 'more' || name === 'grip' ? 2.8 : 1.7, strokeLinecap: 'round',
      strokeLinejoin: 'round', 'aria-hidden': true,
    }, paths[name].map((d, index) => h('path', { key: index, d })));
  }

  function wcCheck(selected, size = 13) {
    return h('svg', {
      width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    }, h('rect', { x: 4, y: 4, width: 16, height: 16, rx: 3 }),
    selected && h('path', { d: 'M8 12.5l2.5 2.5L16 9.5' }));
  }

  const css = `
    .dpx-wc-root{--dpx-wc-text:calc(var(--dsh-content-font-size,14px) * .928571);--dpx-wc-text-sm:calc(var(--dsh-content-font-size,14px) * .857143);--dpx-wc-text-xs:calc(var(--dsh-content-font-size,14px) * .785714);--dpx-wc-line:calc(var(--dsh-content-font-size,14px) * 1.285714);--dpx-wc-line-tight:calc(var(--dsh-content-font-size,14px) * 1.142857);display:flex;flex:none;flex-direction:column;box-sizing:border-box;min-height:0;max-height:100cqh;color:var(--dsw-alias-label-primary);font-family:inherit;font-size:var(--dpx-wc-text);line-height:var(--dpx-wc-line)}
    .dpx-wc-root button,.dpx-wc-root input{font-family:inherit}
    .dpx-wc-root :is(button,input):focus-visible{outline:2px solid var(--dsw-alias-brand-primary,var(--dsw-alias-state-business-primary));outline-offset:-1px}
    .dpx-wc-icon{display:block;flex:0 0 auto;pointer-events:none}
    .dpx-wc-head{display:flex;align-items:center;gap:3px;flex:0 0 auto;min-height:32px;box-sizing:border-box;padding:0 var(--dsh-sidebar-inline-padding,8px)}
    .dpx-wc-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-tertiary);font-size:var(--dpx-wc-text-sm);line-height:var(--dpx-wc-line);font-weight:600}
    .dpx-wc-headbtn,.dpx-wc-btn{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:3px;min-height:24px;padding:0 6px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font-size:var(--dpx-wc-text-sm);line-height:var(--dpx-wc-line);white-space:nowrap;cursor:pointer}
    .dpx-wc-headbtn:disabled,.dpx-wc-btn:disabled,.dpx-wc-act:disabled{opacity:.4;cursor:default}
    .dpx-wc-btn.subtle{min-height:24px;padding:0 5px;color:var(--dsw-alias-label-secondary)}
    .dpx-wc-btn.danger{color:var(--dsw-alias-state-error-primary)}
    .dpx-wc-btn.strong{box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}
    @media (hover:hover){
      .dpx-wc-headbtn:enabled:hover,.dpx-wc-btn:enabled:hover,.dpx-wc-act:enabled:hover,.dpx-wc-cat-head:hover,.dpx-wc-session:hover,.dpx-wc-check:hover,.dpx-wc-ws-row:hover{background:var(--dsw-alias-interactive-bg-hover)}
    }
    .dpx-wc-error{display:flex;align-items:flex-start;justify-content:space-between;gap:6px;flex:0 0 auto;margin:2px 8px 4px;padding:6px 7px;border-radius:8px;background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);font-size:var(--dpx-wc-text-sm);line-height:var(--dpx-wc-line-tight);overflow-wrap:anywhere}
    .dpx-wc-error-text{flex:1 1 auto;min-width:0}
    .dpx-wc-error button{flex:0 0 auto;width:20px;height:20px;padding:0;border:0;border-radius:50%;background:transparent;color:inherit;font-size:var(--dpx-wc-text);line-height:var(--dpx-wc-line-tight);cursor:pointer}
    .dpx-wc-scroll{flex:1 1 auto;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;padding:0 var(--dsh-sidebar-inline-padding,8px) 12px}
    .dpx-wc-search{box-sizing:border-box;width:100%;min-height:28px;margin:2px 0 3px;padding:0 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font-size:var(--dpx-wc-text-sm);line-height:var(--dpx-wc-line)}
    .dpx-wc-search::placeholder{color:var(--dsw-alias-label-caption,var(--dsw-alias-label-tertiary))}
    .dpx-wc-search:disabled{opacity:.55}
    .dpx-wc-filter{display:flex;align-items:center;gap:5px;min-height:24px;padding:0 4px;color:var(--dsw-alias-label-tertiary);font-size:var(--dpx-wc-text-xs);line-height:var(--dpx-wc-line-tight);cursor:pointer;user-select:none}
    .dpx-wc-archive-filter{justify-content:space-between;gap:6px}
    .dpx-wc-archive-select{min-width:0;max-width:150px;padding:1px 2px;border:1px solid var(--dsw-alias-border-l1);border-radius:5px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;line-height:var(--dpx-wc-line-tight);cursor:pointer}
    .dpx-wc-check input{margin:0;accent-color:var(--dsw-alias-brand-primary)}
    .dpx-wc-cat{margin-top:8px}
    .dpx-wc-sections>.dpx-wc-cat:first-child{margin-top:2px}
    .dpx-wc-cat-head{display:flex;align-items:center;gap:4px;box-sizing:border-box;width:100%;min-height:26px;padding:0 4px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary);font-family:inherit;font-size:var(--dpx-wc-text-sm);line-height:var(--dpx-wc-line);font-weight:600;text-align:left;cursor:pointer}
    .dpx-wc-cat-head.dpx-wc-cat-drop{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent);color:var(--dsw-alias-label-primary);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--dsw-alias-brand-primary) 55%,transparent)}
    .dpx-wc-cat-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .dpx-wc-count{flex:0 0 auto;font-size:var(--dpx-wc-text-xs);font-weight:400;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-caption,var(--dsw-alias-label-tertiary))}
    .dpx-wc-chevron{transition:transform 120ms ease;color:var(--dsw-alias-label-caption,var(--dsw-alias-label-tertiary))}
    .dpx-wc-chevron.open{transform:rotate(90deg)}
    .dpx-wc-ws{margin:1px 0}
    .dpx-wc-ws-row{display:flex;align-items:center;min-width:0;min-height:30px;padding-left:3px;border-radius:7px;color:var(--dsw-alias-label-primary);position:relative}
    .dpx-wc-ws-row[draggable=true]{cursor:grab}
    .dpx-wc-ws-toggle{position:relative;display:flex;align-items:center;gap:5px;flex:1 1 auto;min-width:0;min-height:28px;padding:0 2px;border:0;border-radius:6px;background:transparent;color:inherit;font-family:inherit;font-size:var(--dpx-wc-text);line-height:var(--dpx-wc-line);text-align:left;cursor:pointer}
    .dpx-wc-ws-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .dpx-wc-ws-actions{display:flex;align-items:center;flex:0 0 auto;padding-right:2px;opacity:0;transition:opacity 120ms ease}
    .dpx-wc-ws-row:hover .dpx-wc-ws-actions,.dpx-wc-ws-row:focus-within .dpx-wc-ws-actions{opacity:1}
    .dpx-wc-act{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:22px;height:22px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));cursor:pointer}
    .dpx-wc-sessions{padding-left:20px}
    .dpx-wc-session{display:flex;align-items:center;min-width:0;min-height:28px;padding-left:3px;border-radius:6px;color:var(--dsw-alias-label-secondary)}
    .dpx-wc-session[aria-selected=true]{background:var(--dsw-alias-interactive-bg-hover)}
    .dpx-wc-session[data-archived=true]{color:var(--dsw-alias-label-caption,var(--dsw-alias-label-tertiary))}
    .dpx-wc-session[data-archived=true] .dpx-wc-session-open{opacity:.58}
    .dpx-wc-session[data-archived=true] .dpx-wc-session-title{color:var(--dsw-alias-label-caption,var(--dsw-alias-label-tertiary))!important}
    .dpx-wc-session[data-archived=true] .dpx-wc-session-more{color:var(--dsw-alias-label-caption,var(--dsw-alias-label-tertiary))}
    .dpx-wc-session-open{display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;min-height:28px;padding:0 4px;border:0;border-radius:6px;background:transparent;color:inherit;font-size:var(--dpx-wc-text-sm);line-height:var(--dpx-wc-line);text-align:left;cursor:pointer}
    .dpx-wc-session-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .dpx-wc-session-meta{flex:0 0 auto;margin-left:4px;color:var(--dsw-alias-label-tertiary);font-size:var(--dpx-wc-text-xs);line-height:var(--dpx-wc-line-tight);white-space:nowrap;font-variant-numeric:tabular-nums}
    .dpx-wc-session-meta[data-state=warning]{color:var(--dsw-alias-state-warn-primary,var(--dsw-alias-state-warn-label));font-weight:500}
    .dpx-wc-archived-tag{flex:0 0 auto;margin-left:4px;padding:0 4px;border:1px solid var(--dsw-alias-border-l2);border-radius:4px;background:color-mix(in srgb,var(--dsw-alias-label-tertiary) 8%,transparent);color:var(--dsw-alias-label-caption,var(--dsw-alias-label-tertiary));font-size:var(--dpx-wc-text-xs);line-height:var(--dpx-wc-line-tight);font-weight:500;white-space:nowrap}
    .dpx-wc-rollup{display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;margin-left:4px;white-space:nowrap}
    .dpx-wc-rollup-item{display:inline-flex;align-items:center;gap:2px;color:var(--dsw-alias-label-secondary);font-size:var(--dpx-wc-text-xs);line-height:var(--dpx-wc-line-tight);font-variant-numeric:tabular-nums;font-weight:600}
    .dpx-wc-rollup-dot{display:inline-block;flex:none;width:5px;height:5px;border-radius:50%;background:currentColor}
    .dpx-wc-rollup-item[data-state=warning]{color:var(--dsw-alias-state-warn-primary,var(--dsw-alias-state-warn-label))}
    .dpx-wc-rollup-item[data-state=ongoing]{color:var(--dsw-alias-brand-primary,var(--dsw-alias-state-business-primary))}
    .dpx-wc-rollup-item[data-state=error]{color:var(--dsw-alias-state-error-primary)}
    .dpx-wc-rollup-item[data-state=done]{color:var(--dsw-alias-state-success-primary)}
    .dpx-wc-dot{flex:0 0 auto;width:6px;height:6px;margin-left:3px;border-radius:50%;background:var(--dsw-alias-brand-primary,var(--dsw-alias-state-business-primary))}
    .dpx-wc-dot[data-state=warning]{background:var(--dsw-alias-state-warn-primary,var(--dsw-alias-state-warn-label))}
    .dpx-wc-dot[data-state=error]{background:var(--dsw-alias-state-error-primary)}
    .dpx-wc-dot[data-state=done]{background:var(--dsw-alias-state-success-primary)}
    .dpx-wc-pin{flex:0 0 auto;color:var(--dsw-alias-label-tertiary)}
    .dpx-wc-session-select,.dpx-wc-session-more{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:22px;height:22px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));cursor:pointer}
    .dpx-wc-session-select{padding-right:4px}
    .dpx-wc-session-select[aria-pressed=true]{color:var(--dsw-alias-brand-primary,var(--dsw-alias-state-business-primary))}
    .dpx-wc-session-select[aria-pressed=true] svg rect{fill:currentColor;fill-opacity:.14}
    .dpx-wc-session-more{margin-right:1px}
    .dpx-wc-empty{padding:6px 8px;color:var(--dsw-alias-label-tertiary);font-size:var(--dpx-wc-text-sm);line-height:var(--dpx-wc-line)}
    .dpx-wc-session-empty{padding-left:22px}
    .dpx-wc-help{margin:4px 2px 8px;color:var(--dsw-alias-label-tertiary);font-size:var(--dpx-wc-text-sm);line-height:var(--dpx-wc-line)}
    .dpx-wc-inline-form{display:flex;align-items:center;gap:4px;margin:4px 0 8px}
    .dpx-wc-input{box-sizing:border-box;flex:1 1 auto;min-width:0;width:100%;min-height:28px;padding:0 7px;border:1px solid var(--dsw-alias-border-l2);border-radius:7px;background:transparent;color:var(--dsw-alias-label-primary);font-size:var(--dpx-wc-text-sm);line-height:var(--dpx-wc-line)}
    .dpx-wc-input::placeholder{color:var(--dsw-alias-label-caption,var(--dsw-alias-label-tertiary))}
    .dpx-wc-input:disabled{opacity:.55}
    .dpx-wc-manage-list{display:flex;flex-direction:column;gap:2px;margin-top:4px}
    .dpx-wc-manage-row{display:flex;align-items:center;gap:3px;box-sizing:border-box;min-height:30px;padding:2px 2px 2px 6px;border-radius:7px;position:relative}
    .dpx-wc-manage-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:var(--dpx-wc-text-sm);line-height:var(--dpx-wc-line)}
    .dpx-wc-manage-actions{display:flex;align-items:center;flex:0 0 auto}
    .dpx-wc-grow{flex:1 1 auto;min-width:0}
    .dpx-wc-grip{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:12px;height:20px;color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));cursor:grab;touch-action:none}
    .dpx-wc-ws-toggle .dpx-wc-grip{display:none;position:absolute;left:2px;top:50%;transform:translateY(-50%);width:14px;height:20px}
    .dpx-wc-ws-row:hover .dpx-wc-ws-toggle .dpx-wc-grip,.dpx-wc-ws-row:focus-within .dpx-wc-ws-toggle .dpx-wc-grip{display:inline-flex}
    .dpx-wc-ws-row:hover .dpx-wc-ws-toggle>.dpx-wc-icon:not(.dpx-wc-grip),.dpx-wc-ws-row:focus-within .dpx-wc-ws-toggle>.dpx-wc-icon:not(.dpx-wc-grip){visibility:hidden}
    .dpx-wc-grip:active{cursor:grabbing}
    .dpx-wc-delete-note{margin:2px 2px 4px;color:var(--dsw-alias-label-tertiary);font-size:var(--dpx-wc-text-xs);line-height:var(--dpx-wc-line-tight)}
    .dpx-wc-confirm-actions{display:flex;justify-content:flex-end;flex-wrap:wrap;gap:3px;margin:2px 0 4px}
    .dpx-wc-menu{margin:2px 0 4px 3px;padding:4px 5px 6px;border:1px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));box-shadow:var(--dsw-elevation-subtle,0 2px 8px color-mix(in srgb,var(--dsw-alias-label-primary) 12%,transparent))}
    .dpx-wc-menu-title{padding:2px 4px 3px;color:var(--dsw-alias-label-tertiary);font-size:var(--dpx-wc-text-xs);line-height:var(--dpx-wc-line-tight);font-weight:500}
    .dpx-wc-check{display:flex;align-items:center;gap:6px;box-sizing:border-box;min-height:26px;padding:0 4px;border-radius:6px;color:var(--dsw-alias-label-primary);font-size:var(--dpx-wc-text-sm);line-height:var(--dpx-wc-line);cursor:pointer}
    .dpx-wc-check span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .dpx-wc-check input:disabled{cursor:default}
    .dpx-wc-menu-link{display:block;width:100%;margin:2px 0 0;padding:4px 4px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);font-family:inherit;font-size:var(--dpx-wc-text-sm);line-height:var(--dpx-wc-line);text-align:left;cursor:pointer}
    .dpx-wc-menu-link:disabled{opacity:.45;cursor:default}
    @media (hover:hover){.dpx-wc-menu-link:enabled:hover{background:var(--dsw-alias-interactive-bg-hover)}}
    .dpx-wc-separator{height:1px;margin:4px 2px;background:var(--dsw-alias-border-l1)}
    .dpx-wc-menu-actions{display:flex;align-items:center;flex-wrap:wrap;gap:1px}
    .dpx-wc-menu-actions .dpx-wc-btn{white-space:normal;line-height:var(--dpx-wc-line-tight);text-align:left}
    .dpx-wc-menu .dpx-wc-inline-form{margin:3px 0 2px}
    .dpx-wc-ws-row,.dpx-wc-cat-head,.dpx-wc-manage-row,.dpx-wc-session{-webkit-user-select:none;user-select:none}
    .dpx-wc-dragging{opacity:.45}
    .dpx-wc-manage-row.dpx-wc-drop-before::before,.dpx-wc-manage-row.dpx-wc-drop-after::after,.dpx-wc-ws-row.dpx-wc-drop-before::before,.dpx-wc-ws-row.dpx-wc-drop-after::after{content:'';position:absolute;left:4px;right:4px;z-index:2;height:2px;border-radius:2px;background:var(--dsw-alias-brand-primary,var(--dsw-alias-state-business-primary));pointer-events:none}
    .dpx-wc-manage-row.dpx-wc-drop-before::before,.dpx-wc-ws-row.dpx-wc-drop-before::before{top:-1px}
    .dpx-wc-manage-row.dpx-wc-drop-after::after,.dpx-wc-ws-row.dpx-wc-drop-after::after{bottom:-1px}
    .dpx-wc-rail{display:flex;justify-content:center;padding:2px 0}
    .dpx-wc-rail button{display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
    @media (hover:none){.dpx-wc-ws-actions{opacity:.8}}
    @media (prefers-reduced-motion:reduce){.dpx-wc-chevron,.dpx-wc-grip,.dpx-wc-ws-actions{transition:none}}
  `;

  function workspaceErrorCode(error) {
    const code = error?.rpcError?.code ?? error?.code;
    if (code === 'workspace/name-conflict') return 'workspaceNameTaken';
    if (code === 'workspace/invalid-path') return 'workspaceInvalidPath';
    return 'workspaceFailed';
  }

  function WorkspaceCategoriesSeat(props) {
    const t = props.t || translate;
    const sectionScroller = typeof props.useSectionScroller === 'function' ? props.useSectionScroller() : null;
    const sessionStatusSnapshot = typeof props.useSessionStatus === 'function'
      ? props.useSessionStatus(readSessionStatuses) : EMPTY_SESSION_STATUSES;
    const [categories, setCategories] = React.useState(null);
    const [pending, setPending] = React.useState(0);
    const [error, setError] = React.useState(null);
    const [mode, setMode] = React.useState('list');
    const [query, setQuery] = React.useState('');
    const [archivedFilter, setArchivedFilter] = React.useState('hide');
    // User overrides of the quiet defaults: expand only the focused category
    // and its active workspace. Search expands all results without persisting
    // those transient expansions as explicit overrides.
    const [expandedCats, setExpandedCats] = React.useState(() => ({}));
    const [expandedWs, setExpandedWs] = React.useState(() => ({}));
    const [wsMenu, setWsMenu] = React.useState(null);
    const [renamingId, setRenamingId] = React.useState(null);
    const [renameDraft, setRenameDraft] = React.useState('');
    const [deleteWsConfirm, setDeleteWsConfirm] = React.useState(false);
    const [newName, setNewName] = React.useState('');
    const [editId, setEditId] = React.useState(null);
    const [editName, setEditName] = React.useState('');
    const [deleteCatId, setDeleteCatId] = React.useState(null);
    const dragRef = React.useRef(null);
    const [dragState, setDragState] = React.useState(null);
    const [dropTarget, setDropTarget] = React.useState(null);
    const queueRef = React.useRef(Promise.resolve());
    const workspaceSnapshot = React.useSyncExternalStore(subscribeWorkspaces, readWorkspaces, readWorkspaces);
    const sessionSnapshot = React.useSyncExternalStore(subscribeSessions, readSessions, readSessions);
    const batchState = React.useSyncExternalStore(batchDelete.subscribe, batchDelete.read, batchDelete.read);
    const busy = pending > 0;

    React.useEffect(() => {
      let alive = true;
      setPending(count => count + 1);
      (async () => {
        try {
          const response = await ctx.connection.rpc.call(channel, 'categoriesRead', {});
          if (!alive) return;
          if (response.ok && Array.isArray(response.value?.categories)) setCategories(response.value.categories);
          else {
            setError(response.ok ? 'failed' : (response.error?.code || 'failed'));
            setCategories([]);
          }
        } catch {
          if (alive) {
            setError('connectionError');
            setCategories([]);
          }
        } finally {
          setPending(count => Math.max(0, count - 1));
        }
      })();
      return () => { alive = false; };
    }, []);

    function sendCategory(action, input) {
      setError(null);
      setPending(count => count + 1);
      const run = queueRef.current.then(async () => {
        try {
          const response = await ctx.connection.rpc.call(channel, action, input);
          if (!response.ok) {
            setError(response.error?.code || 'failed');
            return false;
          }
          if (!Array.isArray(response.value?.categories)) {
            setError('failed');
            return false;
          }
          setCategories(response.value.categories);
          return true;
        } catch {
          setError('connectionError');
          return false;
        } finally {
          setPending(count => Math.max(0, count - 1));
        }
      });
      queueRef.current = run.catch(() => false);
      return run;
    }

    async function runWorkspace(operation, done) {
      setError(null);
      setPending(count => count + 1);
      try {
        await operation();
        if (done) done();
        return true;
      } catch (failure) {
        setError(workspaceErrorCode(failure));
        return false;
      } finally {
        setPending(count => Math.max(0, count - 1));
      }
    }

    async function addWorkspace() {
      if (busy) return;
      setError(null);
      setPending(count => count + 1);
      try {
        const path = await ctx.uiWorkspace.pickDirectory();
        if (path) await ctx.workspaces.create({ path });
      } catch (failure) {
        setError(workspaceErrorCode(failure));
      } finally {
        setPending(count => Math.max(0, count - 1));
      }
    }

    function openWsMenu(event, sectionId, workspaceId) {
      if (event) {
        if (event.preventDefault) event.preventDefault();
        if (event.stopPropagation) event.stopPropagation();
      }
      setRenamingId(null);
      setDeleteWsConfirm(false);
      setWsMenu(current => current && current.workspaceId === workspaceId && current.sectionId === sectionId
        ? null : { workspaceId, sectionId });
    }

    function openSessionMenu(event, session) {
      if (session.blank) return;
      event.preventDefault();
      event.stopPropagation();
      const rect = event.currentTarget.getBoundingClientRect();
      ctx.contextMenus.open({
        kind: 'session',
        value: { sessionId: session.id, displayTitle: session.title },
      }, { x: rect.right, y: rect.bottom });
    }

    function clearDrag() {
      dragRef.current = null;
      setDragState(null);
      setDropTarget(null);
    }

    function beginCategoryDrag(event, id) {
      if (busy) return;
      event.stopPropagation();
      dragRef.current = { kind: 'category', id };
      setDragState({ kind: 'category', id });
      setDropTarget(null);
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', id);
      }
    }

    function beginWorkspaceDrag(event, workspaceId, sectionId) {
      if (busy) return;
      event.stopPropagation();
      setWsMenu(null);
      setRenamingId(null);
      setDeleteWsConfirm(false);
      dragRef.current = { kind: 'workspace', workspaceId, sectionId };
      setDragState({ kind: 'workspace', workspaceId, sectionId });
      setDropTarget(null);
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', workspaceId);
      }
    }

    function dragHalf(event) {
      const rect = event.currentTarget.getBoundingClientRect();
      return event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
    }

    function overCategory(event, id) {
      const drag = dragRef.current;
      if (!drag || drag.kind !== 'category' || drag.id === id) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      const half = dragHalf(event);
      setDropTarget(previous => previous && previous.kind === 'category' && previous.id === id && previous.half === half
        ? previous : { kind: 'category', id, half });
    }

    function dropCategory(event, id) {
      const drag = dragRef.current;
      if (!drag || drag.kind !== 'category' || drag.id === id) return;
      event.preventDefault();
      const half = dragHalf(event);
      const ordered = categories || [];
      const from = ordered.findIndex(category => category.id === drag.id);
      const target = ordered.findIndex(category => category.id === id);
      clearDrag();
      if (from < 0 || target < 0) return;
      let finalIndex = target + (half === 'after' ? 1 : 0);
      if (from < finalIndex) finalIndex -= 1;
      const steps = finalIndex - from;
      const direction = steps > 0 ? 1 : -1;
      // Reuse the existing one-step category order RPC. The ordered queue keeps
      // every step serialized and the table is persisted after each swap.
      for (let index = 0; index < Math.abs(steps); index++) {
        void sendCategory('categoryMove', { id: drag.id, direction });
      }
    }

    function overWorkspace(event, sectionId, workspaceId) {
      const drag = dragRef.current;
      if (!drag || drag.kind !== 'workspace' || drag.sectionId !== sectionId || drag.workspaceId === workspaceId) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      const half = dragHalf(event);
      setDropTarget(previous => previous && previous.kind === 'workspace' && previous.workspaceId === workspaceId
        && previous.sectionId === sectionId && previous.half === half
        ? previous : { kind: 'workspace', workspaceId, sectionId, half });
    }

    function dropWorkspace(event, sectionId, workspaceId) {
      const drag = dragRef.current;
      if (!drag || drag.kind !== 'workspace' || drag.sectionId !== sectionId || drag.workspaceId === workspaceId) return;
      event.preventDefault();
      const half = dragHalf(event);
      const siblings = sectionWorkspaceOrder(sectionId, workspaceSnapshot?.items || [], categories || []);
      const sourceIndex = siblings.findIndex(workspace => workspace.workspaceId === drag.workspaceId);
      const targetIndex = siblings.findIndex(workspace => workspace.workspaceId === workspaceId);
      if (sourceIndex < 0 || targetIndex < 0) {
        clearDrag();
        return;
      }
      let insertIndex = targetIndex + (half === 'after' ? 1 : 0);
      if (sourceIndex < insertIndex) insertIndex -= 1;
      clearDrag();
      if (insertIndex === sourceIndex) return;
      const ordered = siblings.map(workspace => workspace.workspaceId).filter(id => id !== drag.workspaceId);
      ordered.splice(insertIndex, 0, drag.workspaceId);
      const anchor = ordered[insertIndex + 1];
      void runWorkspace(() => ctx.workspaces.insertBefore(drag.workspaceId, anchor));
    }

    function overAssignCategory(event, section) {
      const drag = dragRef.current;
      if (!drag || drag.kind !== 'workspace' || section.kind !== 'category') return;
      const category = (categories || []).find(candidate => candidate.id === section.id);
      if (!category || category.workspaceIds.includes(drag.workspaceId)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
      setDropTarget(previous => previous && previous.kind === 'assign' && previous.id === section.id
        ? previous : { kind: 'assign', id: section.id });
    }

    function dropAssignCategory(event, section) {
      const drag = dragRef.current;
      if (!drag || drag.kind !== 'workspace' || section.kind !== 'category') return;
      const category = (categories || []).find(candidate => candidate.id === section.id);
      if (!category || category.workspaceIds.includes(drag.workspaceId)) return;
      event.preventDefault();
      clearDrag();
      void sendCategory('categoryToggle', { id: section.id, workspaceId: drag.workspaceId });
    }

    function sectionWorkspaceOrder(sectionId, workspaceItems, categoryList) {
      if (sectionId === UNCLASSIFIED_SECTION) {
        const assigned = new Set();
        for (const category of categoryList) for (const id of category.workspaceIds) assigned.add(id);
        return workspaceItems.filter(workspace => !assigned.has(workspace.workspaceId));
      }
      const category = categoryList.find(candidate => candidate.id === sectionId);
      const members = new Set(category ? category.workspaceIds : []);
      return workspaceItems.filter(workspace => members.has(workspace.workspaceId));
    }

    const errorCode = error && (Object.hasOwn(en, error) || ['archivedLocked'].includes(error))
      ? error : error ? 'failed' : null;
    const errorText = errorCode
      ? errorCode === 'failed' && error && !Object.hasOwn(en, error) ? t('failed') + ' · ' + error : t(errorCode)
      : null;

    let body;
    if (mode === 'manage') {
      const categoryList = categories || [];
      body = h('div', { className: 'dpx-wc-scroll dpx-wc-manage', ref: sectionScroller ? sectionScroller.bindScrollerRef : undefined },
        h('p', { className: 'dpx-wc-help' }, t('manageHelp')),
        h('form', {
          className: 'dpx-wc-inline-form',
          onSubmit: event => {
            event.preventDefault();
            if (!newName.trim() || busy) return;
            void sendCategory('categoryCreate', { name: newName }).then(ok => { if (ok) setNewName(''); });
          },
        },
        h('input', {
          className: 'dpx-wc-input', value: newName, maxLength: 60, disabled: busy,
          'aria-label': t('newCategoryName'), placeholder: t('newCategoryPlaceholder'),
          onChange: event => setNewName(event.target.value),
        }),
        h('button', { type: 'submit', className: 'dpx-wc-btn strong', disabled: busy || !newName.trim() }, t('createCategory'))),
        categoryList.length === 0
          ? h('div', { className: 'dpx-wc-empty' }, t(categories === null ? 'loading' : 'emptyCategories'))
          : h('div', { className: 'dpx-wc-manage-list' }, categoryList.map((category, index) => {
            if (deleteCatId === category.id) {
              return h('div', { key: category.id, className: 'dpx-wc-manage-item' },
                h('div', { className: 'dpx-wc-manage-row' },
                  h('span', { className: 'dpx-wc-manage-name', title: category.name }, category.name),
                  h('div', { className: 'dpx-wc-manage-actions' },
                    h('button', {
                      type: 'button', className: 'dpx-wc-btn subtle danger', disabled: busy,
                      onClick: () => { void sendCategory('categoryDelete', { id: category.id }).then(ok => { if (ok) setDeleteCatId(null); }); },
                    }, t('confirmDelete')),
                    h('button', {
                      type: 'button', className: 'dpx-wc-btn subtle', disabled: busy,
                      onClick: () => setDeleteCatId(null),
                    }, t('cancel')))),
                h('div', { className: 'dpx-wc-delete-note' }, t('deleteNote')));
            }
            if (editId === category.id) {
              return h('form', {
                key: category.id, className: 'dpx-wc-manage-row',
                onSubmit: event => {
                  event.preventDefault();
                  if (!editName.trim() || busy) return;
                  void sendCategory('categoryRename', { id: category.id, name: editName }).then(ok => {
                    if (ok) { setEditId(null); setEditName(''); }
                  });
                },
              },
              h('input', {
                className: 'dpx-wc-input dpx-wc-grow', value: editName, maxLength: 60, disabled: busy,
                'aria-label': t('rename'), autoFocus: true, onChange: event => setEditName(event.target.value),
                onKeyDown: event => { if (event.key === 'Escape') { setEditId(null); setEditName(''); } },
              }),
              h('button', { type: 'submit', className: 'dpx-wc-btn subtle strong', disabled: busy || !editName.trim() }, t('save')),
              h('button', {
                type: 'button', className: 'dpx-wc-btn subtle', disabled: busy,
                onClick: () => { setEditId(null); setEditName(''); },
              }, t('cancel')));
            }
            const sourceDragging = !!dragState && dragState.kind === 'category' && dragState.id === category.id;
            const dropHalf = dropTarget && dropTarget.kind === 'category' && dropTarget.id === category.id ? dropTarget.half : null;
            return h('div', {
              key: category.id,
              className: 'dpx-wc-manage-row' + (sourceDragging ? ' dpx-wc-dragging' : '')
                + (dropHalf ? ' dpx-wc-drop-' + dropHalf : ''),
              draggable: !busy,
              onDragStart: event => beginCategoryDrag(event, category.id),
              onDragEnd: clearDrag,
              onDragOver: event => overCategory(event, category.id),
              onDrop: event => dropCategory(event, category.id),
            },
              h('span', { className: 'dpx-wc-grip', title: t('dragCategoryHint'), 'aria-hidden': true },
                wcIcon('grip', 12)),
              h('span', { className: 'dpx-wc-manage-name', title: category.name }, category.name),
              h('div', { className: 'dpx-wc-manage-actions' },
                h('button', {
                  type: 'button', className: 'dpx-wc-act', 'aria-label': t('moveUp'), title: t('moveUp'),
                  disabled: busy || index === 0,
                  onClick: () => { void sendCategory('categoryMove', { id: category.id, direction: -1 }); },
                }, wcIcon('up', 13)),
                h('button', {
                  type: 'button', className: 'dpx-wc-act', 'aria-label': t('moveDown'), title: t('moveDown'),
                  disabled: busy || index === categoryList.length - 1,
                  onClick: () => { void sendCategory('categoryMove', { id: category.id, direction: 1 }); },
                }, wcIcon('down', 13)),
                h('button', {
                  type: 'button', className: 'dpx-wc-btn subtle', disabled: busy,
                  onClick: () => { setEditId(category.id); setEditName(category.name); setDeleteCatId(null); },
                }, t('rename')),
                h('button', {
                  type: 'button', className: 'dpx-wc-btn subtle danger', disabled: busy,
                  onClick: () => setDeleteCatId(category.id),
                }, t('delete'))));
          })));
    } else {
      const workspaceItems = (workspaceSnapshot?.items || []).map(workspace =>
        workspace.title === 'default-workspace'
          ? { ...workspace, title: nativeWorkspaceTranslate('workspace.defaultName') }
          : workspace);
      const result = buildCategorySections({
        categories: categories || [],
        workspaceItems,
        sessionState: sessionSnapshot,
        sessionStatuses: sessionStatusSnapshot,
        archivedSessionIds: workspaceSnapshot?.archivedSessionIds || [],
        pinnedSessionIds: workspaceSnapshot?.pinnedSessionIds || [],
        query,
        archivedFilter,
        unclassifiedLabel: t('unclassified'),
        newSessionLabel: nativeWorkspaceTranslate('session.new'),
      });
      const searching = query.trim() !== '';
      const activeSessionIds = new Set(Object.values(sessionSnapshot?.byId || {})
        .filter(summary => (summary?.retainedBy?.mainView ?? 0) > 0).map(summary => summary.id));
      const activeWorkspaceIds = new Set(workspaceItems
        .filter(workspace => workspace.sessionIds?.some(id => activeSessionIds.has(id)))
        .map(workspace => workspace.workspaceId));
      const focusedSectionId = result.sections
        .find(section => section.workspaces.some(row => activeWorkspaceIds.has(row.workspace.workspaceId)))?.id
        ?? result.sections.find(section => section.workspaces.length > 0)?.id ?? null;
      // Empty categories and an empty unclassified bucket stay in the manager
      // only. Sidebar rows are breathing room, not an inventory of empty bins.
      const visibleSections = result.sections.filter(section => section.workspaces.length > 0);
      const categoryExpanded = sectionId => Object.hasOwn(expandedCats, sectionId)
        ? expandedCats[sectionId] : searching || sectionId === focusedSectionId;
      const workspaceExpanded = (wsKey, workspaceId) => Object.hasOwn(expandedWs, wsKey)
        ? expandedWs[wsKey] : searching || activeWorkspaceIds.has(workspaceId);
      // The workspace may move between sections while its inline menu stays open.
      // Keep that menu on the same workspace: prefer the section where it was
      // opened, otherwise follow it to its first visible occurrence.
      let resolvedMenuSectionId = null;
      if (wsMenu) {
        const containing = result.sections.filter(section =>
          section.workspaces.some(row => row.workspace.workspaceId === wsMenu.workspaceId));
        const preferred = containing.find(section => section.id === wsMenu.sectionId);
        resolvedMenuSectionId = (preferred || containing[0])?.id ?? null;
      }

      const rollupKeys = { warning: 'rollupWarning', ongoing: 'rollupOngoing', error: 'rollupError', done: 'rollupDone' };
      function renderRollup(items) {
        if (items.length === 0) return null;
        const text = item => t(rollupKeys[item.state], { n: item.count });
        const labels = items.map(text);
        return h('span', { className: 'dpx-wc-rollup', role: 'group', 'aria-label': labels.join('，') },
          items.map(item => h('span', {
            key: item.state, className: 'dpx-wc-rollup-item', 'data-state': item.state,
            role: 'img', title: text(item), 'aria-label': text(item),
          }, h('span', { className: 'dpx-wc-rollup-dot', 'aria-hidden': true }),
          h('span', { 'aria-hidden': true }, String(item.count)))));
      }

      function renderSession(session) {
        const selected = batchState.entries.some(entry => entry.id === session.id);
        const selectLabel = t(selected ? 'batchDeselect' : 'batchSelect');
        const status = sessionStatusModel(session);
        const statusText = descriptor => nativeWorkspaceTranslate(descriptor.key, descriptor.params || {});
        const statusLabels = status.labels.map(statusText);
        const showStatusDot = !session.archived && !session.blank && status.primary.state !== 'idle';
        let meta = null;
        if (!session.blank && !session.archived) {
          meta = status.trailing
            ? { state: 'warning', text: statusText(status.trailing) }
            : { state: 'idle', text: relativeTimeLabel(session.updatedAt, Date.now(), t) };
        }
        return h('div', {
          key: session.id, className: 'dpx-wc-session', role: 'treeitem', 'aria-level': 3,
          'aria-selected': session.current ? 'true' : 'false',
          'aria-disabled': session.archived ? 'true' : undefined,
          'aria-description': session.archived ? t('archivedLocked') : undefined,
          'data-archived': session.archived ? 'true' : undefined,
          onContextMenu: event => openSessionMenu(event, session),
        },
        showStatusDot && h('span', {
          className: 'dpx-wc-dot', 'data-state': status.primary.state, role: 'img',
          title: statusLabels.join(', '), 'aria-label': statusLabels.join(', '),
        }),
        h('button', {
          type: 'button', className: 'dpx-wc-session-open', title: session.title,
          onClick: () => {
            if (session.archived) setError('archivedLocked');
            else ctx.uiWorkspace.openSession(session.id);
          },
        }, h('span', { className: 'dpx-wc-session-title' }, session.title),
        session.pinned && wcIcon('pin', 11, 'dpx-wc-pin')),
        meta && h('span', { className: 'dpx-wc-session-meta', 'data-state': meta.state, title: meta.text }, meta.text),
        session.archived && h('span', { className: 'dpx-wc-archived-tag', title: t('archivedLocked') }, t('archivedBadge')),
        h('button', {
          type: 'button', className: 'dpx-wc-session-select', 'aria-pressed': selected,
          'aria-label': selectLabel, title: selectLabel,
          onClick: () => batchDelete.toggle(session.id, session.title),
        }, wcCheck(selected, 13)),
        !session.blank && h('button', {
          type: 'button', className: 'dpx-wc-session-more', 'aria-label': t('moreActions'), title: t('moreActions'),
          onClick: event => openSessionMenu(event, session),
        }, wcIcon('more', 14)));
      }

      function renderWorkspaceRow(section, row) {
        const workspace = row.workspace;
        const wsKey = section.id + ':' + workspace.workspaceId;
        const expanded = workspaceExpanded(wsKey, workspace.workspaceId);
        const rollup = expanded ? [] : aggregateSessionStatuses(row.sessions);
        const menuOpen = !!wsMenu && wsMenu.workspaceId === workspace.workspaceId && resolvedMenuSectionId === section.id;
        const siblings = sectionWorkspaceOrder(section.id, workspaceItems, categories || []);
        const position = siblings.findIndex(candidate => candidate.workspaceId === workspace.workspaceId);
        const sourceDragging = !!dragState && dragState.kind === 'workspace'
          && dragState.workspaceId === workspace.workspaceId && dragState.sectionId === section.id;
        const dropHalf = dropTarget && dropTarget.kind === 'workspace'
          && dropTarget.workspaceId === workspace.workspaceId && dropTarget.sectionId === section.id ? dropTarget.half : null;
        let menu = null;
        if (menuOpen) {
          const categoryList = categories || [];
          let actions;
          if (renamingId === workspace.workspaceId) {
            actions = h('form', {
              className: 'dpx-wc-inline-form',
              onSubmit: event => {
                event.preventDefault();
                const title = renameDraft.trim();
                if (!title || busy || title === workspace.title) return;
                void runWorkspace(() => ctx.workspaces.rename(workspace.workspaceId, title), () => {
                  setRenamingId(null);
                  setWsMenu(null);
                });
              },
            },
            h('input', {
              className: 'dpx-wc-input dpx-wc-grow', value: renameDraft, disabled: busy, autoFocus: true,
              'aria-label': t('renameWorkspaceTitle'), onChange: event => setRenameDraft(event.target.value),
              onKeyDown: event => {
                if (event.key === 'Escape') {
                  setRenamingId(null);
                  setRenameDraft('');
                }
              },
            }),
            h('button', {
              type: 'submit', className: 'dpx-wc-btn subtle strong',
              disabled: busy || !renameDraft.trim() || renameDraft.trim() === workspace.title,
            }, t('save')),
            h('button', {
              type: 'button', className: 'dpx-wc-btn subtle', disabled: busy,
              onClick: () => { setRenamingId(null); setRenameDraft(''); },
            }, t('cancel')));
          } else if (deleteWsConfirm) {
            actions = h('div', null,
              h('div', { className: 'dpx-wc-delete-note' }, t('deleteWorkspaceNote')),
              h('div', { className: 'dpx-wc-confirm-actions' },
                h('button', {
                  type: 'button', className: 'dpx-wc-btn subtle danger', disabled: busy,
                  onClick: () => {
                    void runWorkspace(() => ctx.workspaces.delete(workspace.workspaceId), () => {
                      setDeleteWsConfirm(false);
                      setWsMenu(null);
                    });
                  },
                }, t('confirmRemove')),
                h('button', {
                  type: 'button', className: 'dpx-wc-btn subtle', disabled: busy,
                  onClick: () => setDeleteWsConfirm(false),
                }, t('cancel'))));
          } else {
            actions = h('div', { className: 'dpx-wc-menu-actions' },
              h('button', {
                type: 'button', className: 'dpx-wc-btn subtle', disabled: busy,
                onClick: () => { setRenamingId(workspace.workspaceId); setRenameDraft(workspace.title); setDeleteWsConfirm(false); },
              }, t('rename')),
              h('button', {
                type: 'button', className: 'dpx-wc-btn subtle danger', disabled: busy,
                onClick: () => setDeleteWsConfirm(true),
              }, t('deleteWorkspace')),
              h('button', {
                type: 'button', className: 'dpx-wc-act', 'aria-label': t('moveWorkspaceUp'), title: t('moveWorkspaceUp'),
                disabled: busy || position <= 0,
                onClick: () => {
                  const previous = siblings[position - 1];
                  if (previous) void runWorkspace(() => ctx.workspaces.insertBefore(workspace.workspaceId, previous.workspaceId));
                },
              }, wcIcon('up', 13)),
              h('button', {
                type: 'button', className: 'dpx-wc-act', 'aria-label': t('moveWorkspaceDown'), title: t('moveWorkspaceDown'),
                disabled: busy || position < 0 || position >= siblings.length - 1,
                onClick: () => {
                  const next = siblings[position + 1];
                  if (!next) return;
                  const index = workspaceItems.findIndex(candidate => candidate.workspaceId === next.workspaceId);
                  const anchor = workspaceItems[index + 1];
                  void runWorkspace(() => ctx.workspaces.insertBefore(workspace.workspaceId, anchor?.workspaceId));
                },
              }, wcIcon('down', 13)));
          }
          menu = h('div', { className: 'dpx-wc-menu', role: 'group', 'aria-label': t('categoriesFor') },
            h('div', { className: 'dpx-wc-menu-title' }, t('menuCategories')),
            categoryList.length === 0
              ? h('div', { className: 'dpx-wc-empty' }, t('noCategoriesForAssign'))
              : categoryList.map(category => {
                const checked = category.workspaceIds.includes(workspace.workspaceId);
                return h('label', { key: category.id, className: 'dpx-wc-check' },
                  h('input', {
                    type: 'checkbox', checked, disabled: busy,
                    onChange: () => {
                      void sendCategory('categoryToggle', { id: category.id, workspaceId: workspace.workspaceId });
                    },
                  }),
                  h('span', { title: category.name }, category.name));
              }),
            h('button', {
              type: 'button', className: 'dpx-wc-menu-link', disabled: busy,
              onClick: () => {
                setWsMenu(null);
                setRenamingId(null);
                setDeleteWsConfirm(false);
                setEditId(null);
                setDeleteCatId(null);
                setMode('manage');
              },
            }, t('manageCategories')),
            h('div', { className: 'dpx-wc-separator' }),
            actions);
        }
        return h('div', { key: wsKey, className: 'dpx-wc-ws', 'data-workspace-id': workspace.workspaceId },
          h('div', {
            className: 'dpx-wc-ws-row' + (sourceDragging ? ' dpx-wc-dragging' : '')
              + (dropHalf ? ' dpx-wc-drop-' + dropHalf : ''),
            role: 'treeitem', 'aria-level': 2, 'aria-expanded': expanded, 'aria-selected': 'false',
            draggable: !busy,
            onDragStart: event => beginWorkspaceDrag(event, workspace.workspaceId, section.id),
            onDragEnd: clearDrag,
            onDragOver: event => overWorkspace(event, section.id, workspace.workspaceId),
            onDrop: event => dropWorkspace(event, section.id, workspace.workspaceId),
            onContextMenu: event => openWsMenu(event, section.id, workspace.workspaceId),
          },
          h('button', {
            type: 'button', className: 'dpx-wc-ws-toggle', 'aria-expanded': expanded, title: workspace.path,
            onClick: () => setExpandedWs(previous => ({ ...previous, [wsKey]: !expanded })),
          },
          h('span', { className: 'dpx-wc-grip', title: t('dragWorkspaceHint'), 'aria-hidden': true },
            wcIcon('grip', 12)),
          wcIcon('folder', 14),
          h('span', { className: 'dpx-wc-ws-title' }, workspace.title),
          rollup.length > 0 && renderRollup(rollup)),
          h('div', { className: 'dpx-wc-ws-actions' },
            h('button', {
              type: 'button', className: 'dpx-wc-act', 'aria-label': t('categoriesFor'), title: t('categoriesFor'),
              'aria-expanded': menuOpen, disabled: busy,
              onClick: event => openWsMenu(event, section.id, workspace.workspaceId),
            }, wcIcon('tag', 13)),
            h('button', {
              type: 'button', className: 'dpx-wc-act', 'aria-label': t('newSession'), title: t('newSession'), disabled: busy,
              onClick: () => ctx.uiWorkspace.startSession(workspace.workspaceId),
            }, wcIcon('plus', 14)),
            h('button', {
              type: 'button', className: 'dpx-wc-act', 'aria-label': t('moreActions'), title: t('moreActions'),
              'aria-expanded': menuOpen, disabled: busy,
              onClick: event => openWsMenu(event, section.id, workspace.workspaceId),
            }, wcIcon('more', 14)))),
          menu,
          expanded && h('div', { className: 'dpx-wc-sessions', role: 'group' },
            row.sessions.length === 0
              ? h('div', { className: 'dpx-wc-empty dpx-wc-session-empty' }, t('noSessions'))
              : row.sessions.map(session => renderSession(session))));
      }

      let list;
      if (categories === null) list = h('div', { className: 'dpx-wc-empty' }, t('loading'));
      else if (workspaceSnapshot?.phase === 'pending') list = h('div', { className: 'dpx-wc-empty' }, t('loadingWorkspaces'));
      else if (workspaceItems.length === 0) list = h('div', { className: 'dpx-wc-empty' }, t('emptyWorkspaces'));
      else if (result.empty && query.trim()) list = h('div', { className: 'dpx-wc-empty' }, t('noMatches'));
      else list = h('div', { className: 'dpx-wc-sections', role: 'tree', 'aria-label': t('title') }, visibleSections.map(section => {
        const expanded = categoryExpanded(section.id);
        const hasCollapsedWorkspace = section.workspaces.some(row =>
          !workspaceExpanded(section.id + ':' + row.workspace.workspaceId, row.workspace.workspaceId));
        const rollup = !expanded || hasCollapsedWorkspace
          ? aggregateSessionStatuses(section.workspaces.flatMap(row => row.sessions)) : [];
        return h('section', {
          key: section.id, className: 'dpx-wc-cat', role: 'none',
          'data-category-id': section.id, 'data-unclassified': section.kind === 'unclassified' ? 'true' : undefined,
        },
        h('button', {
          type: 'button',
          className: 'dpx-wc-cat-head' + (dropTarget && dropTarget.kind === 'assign' && dropTarget.id === section.id
            ? ' dpx-wc-cat-drop' : ''),
          role: 'treeitem', 'aria-level': 1, 'aria-selected': 'false',
          'aria-expanded': expanded,
          onDragOver: event => overAssignCategory(event, section),
          onDrop: event => dropAssignCategory(event, section),
          onClick: () => setExpandedCats(previous => ({ ...previous, [section.id]: !expanded })),
        },
        wcIcon('chevron', 12, 'dpx-wc-chevron' + (expanded ? ' open' : '')),
        h('span', { className: 'dpx-wc-cat-name', title: section.name }, section.name),
        rollup.length > 0 && renderRollup(rollup),
        h('span', { className: 'dpx-wc-count' }, String(section.workspaces.length))),
        expanded && h('div', { className: 'dpx-wc-cat-children', role: 'group' },
          section.workspaces.map(row => renderWorkspaceRow(section, row))));
      }));
      body = h(React.Fragment, null,
        h('div', { className: 'dpx-wc-scroll', ref: sectionScroller ? sectionScroller.bindScrollerRef : undefined },
          workspaceItems.length > 0 && h(React.Fragment, null,
            h('input', {
              type: 'search', className: 'dpx-wc-search', value: query, 'aria-label': t('searchAria'),
              placeholder: t('searchPlaceholder'),
              onChange: event => {
                setQuery(event.target.value);
                setWsMenu(null);
                setRenamingId(null);
                setDeleteWsConfirm(false);
              },
            }),
            h('label', { className: 'dpx-wc-filter dpx-wc-archive-filter' },
              h('span', null, t('archiveFilter')),
              h('select', {
                className: 'dpx-wc-archive-select', value: archivedFilter, 'aria-label': t('archiveFilter'),
                onChange: event => {
                  setArchivedFilter(event.target.value);
                  setWsMenu(null);
                  setRenamingId(null);
                  setDeleteWsConfirm(false);
                },
              }, [['hide', 'archiveHide'], ['show', 'archiveShow'], ['only', 'archiveOnly']].map(([value, key]) =>
                h('option', { key: value, value }, t(key)))))),
          list));
    }

    if (!props.wide) {
      return h(React.Fragment, null, h('style', null, css),
        h('div', { className: 'dpx-wc-rail' },
          h('button', {
            type: 'button', 'aria-label': t('expand'), title: t('expand'),
            onClick: () => props.expandSidebar(),
          }, wcIcon('folder', 18))));
    }

    return h(React.Fragment, null, h('style', null, css),
      h('div', { className: 'dpx-wc-root', 'data-deepoex-workspace-categories': '' },
        h('div', { className: 'dpx-wc-head' },
          mode === 'manage'
            ? h('button', {
              type: 'button', className: 'dpx-wc-headbtn',
              onClick: () => {
                setMode('list');
                setEditId(null);
                setEditName('');
                setDeleteCatId(null);
              },
            }, wcIcon('back', 13), t('back'))
            : h('span', { className: 'dpx-wc-title' }, t('title')),
          mode === 'manage'
            ? h('span', { className: 'dpx-wc-title' }, t('manageTitle'))
            : h(React.Fragment, null,
              h('button', {
                type: 'button', className: 'dpx-wc-headbtn', 'aria-label': t('manageAria'), title: t('manageAria'),
                disabled: busy, onClick: () => {
                  setWsMenu(null);
                  setRenamingId(null);
                  setDeleteWsConfirm(false);
                  setEditId(null);
                  setEditName('');
                  setDeleteCatId(null);
                  setMode('manage');
                },
              }, wcIcon('tag', 13), h('span', null, t('manage'))),
              h('button', {
                type: 'button', className: 'dpx-wc-headbtn', 'aria-label': t('addWorkspace'), title: t('addWorkspace'),
                disabled: busy, onClick: () => { void addWorkspace(); },
              }, wcIcon('plus', 15)))),
        errorText && h('div', { className: 'dpx-wc-error', role: 'alert' },
          h('span', { className: 'dpx-wc-error-text' }, errorText),
          h('button', { type: 'button', 'aria-label': t('dismiss'), title: t('dismiss'), onClick: () => setError(null) }, '×')),
        body));
  }

  ctx.slots.inject('sidebar.workspaces', () => ctx.slots.register({
    name: 'sidebar.workspaces',
    priority: -1,
    locale: ns,
  }, WorkspaceCategoriesSeat));
}

window.__ModuleLoader__.load({
  id: '@deepoex/desktop',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const panel = '@deepoex/desktop:bridge';
    const channel = '/deepoex-v1';
    const zh = {
      title: 'Deepoex', nav: 'Deepoex', back: '返回会话',
      work: '工作区同步', rules: '全局 AGENTS.md 对比', projectRules: '项目 AGENTS.md',
      welcome: '从 Codex 导入工作区', intro: '扫描本机 Codex 桌面端的项目清单，按目录去重并与 DSH 工作区核对。',
      scope: '仅注册已有目录，不创建或迁移会话，不复制项目文件。',
      scan: '扫描本机项目', rescan: '重新扫描', scanned: '扫描于 {time}',
      project: '项目与目录', status: '状态', pending: '待同步', synced: '已同步', invalid: '失效',
      notLocal: '不是本机绝对路径', notFolder: '不是目录', notFound: '目录不存在', inaccessible: '无法访问',
      selectAll: '全选待同步目录', select: '选择 {path}', total: '{count} 个目录',
      dedup: '合并了 {count} 条重复路径', all: '全部同步', picked: '同步所选',
      emptyProjects: 'Codex 桌面端尚未记录项目目录。', noPending: '没有待同步的有效目录。',
      ignored: '已忽略', ignore: '忽略', restore: '取消忽略', ignoredEmpty: '没有已忽略目录。',
      ignoreSaved: '目录已加入忽略列表。', restoreSaved: '目录已恢复到扫描列表。',
      workspaceScan: '读取 DSH 工作区', workspaceReload: '刷新工作区', selectWorkspace: '管理此项目',
      workspaceEmpty: 'DSH 中还没有工作区。', workspaceMissing: '目录已失效', projectFile: '项目 AGENTS.md',
      projectEditorHelp: '仅编辑所选 DSH 工作区目录中的 AGENTS.md。确认前不会写入。',
      projectPreview: '预览修改', projectCancel: '返回编辑', projectConfirm: '确认写入',
      projectSaved: '项目 AGENTS.md 已保存。', projectCreate: '文件尚未创建，确认后将新建。',
      projectCurrent: '当前文件', projectPlanned: '确认后内容', projectEmpty: '暂无内容',
      registered: '已注册 {count} 个工作区。', failed: '{count} 个注册失败，原因见对应目录。',
      skipped: '已跳过 {count} 个已注册、已失效或已移除的目录。',
      compare: '对比全局规则', refresh: '重新对比', same: '两份文件内容一致', different: '内容有差异',
      format: '仅文件格式有差异', create: 'DSH 文件尚未创建', noSource: '找不到 Codex 全局规则，无法同步。',
      readonly: '只读', current: '当前', after: '写入后', missing: '文件不存在', modified: '修改于 {time}',
      lines: '{count} 行', blank: '空白行', mixed: '混合换行', noEnd: '末尾无换行',
      onlyChanges: '只看差异', add: '新增 Codex 第 {n} 行', remove: '删除 DSH 第 {n} 行',
      selectHelp: '左侧勾选新增，右侧勾选删除。替换一行需同时勾选两侧；未选的 DSH 规则会保留。',
      formatHelp: '正文逐行一致。全部覆盖会一并采用 Codex 的换行和编码格式。',
      createHelp: '确认同步后将在 DSH 用户目录创建 AGENTS.md。',
      emptyText: '没有正文内容', direction: 'Codex → DSH', previewAll: '预览全部覆盖', previewSome: '预览所选',
      fullTitle: '预览 · 全部覆盖', someTitle: '预览 · 所选差异', cancel: '返回调整',
      fullNote: '将用 Codex 的完整内容覆盖 DSH 全局规则，DSH 专属规则也会被替换。',
      someNote: '请核对左栏的写入结果。仅应用所选差异，保留其余 DSH 规则。',
      willEmpty: '写入后 DSH 全局规则将为空。', unmodified: '尚未写入 · 不会修改 Codex',
      confirmAll: '确认覆盖 DSH', confirmSome: '确认同步至 DSH', confirmCreate: '确认创建并同步',
      success: '已更新 DSH 全局规则，未修改 Codex。',
      busy_scan: '正在核对项目目录…', busy_register: '正在注册工作区…', busy_compare: '正在对比全局规则…',
      busy_preview: '正在生成写入预览…', busy_confirm: '正在写入 DSH 全局规则…',
      busy_workspaceList: '正在读取 DSH 工作区…', busy_workspaceRead: '正在读取项目规则…',
      busy_workspacePreview: '正在生成项目规则预览…', busy_workspaceConfirm: '正在写入项目规则…',
      busy_ignoreInvalid: '正在保存忽略目录…', busy_restoreIgnored: '正在恢复目录…',
      ownerOnly: '仅 DSH 所有者可使用此功能。', noState: '找不到 Codex 桌面项目清单。',
      badState: '无法解析 Codex 的项目清单，请检查桌面端状态文件后重试。', badIgnoreStore: 'Deepoex 忽略目录记录损坏，请保留文件并检查 DSH 用户目录。',
      badWorkspace: 'DSH 工作区已不存在，请刷新列表。', workspaceUnavailable: '工作区目录不可用。',
      fileType: '需要普通文件，不支持目录或符号链接。', badText: '规则文件不是有效的 UTF-8 文本。',
      tooLarge: '规则文件或差异范围过大，无法安全逐行显示。', badSelection: '选择无效，请重新核对后再试。',
      changed: '文件或工作区已变化。请重新读取或对比，再预览并确认。', expired: '预览已失效，请重新预览。',
      noChanges: '所选内容未产生变化。', inProgress: '其他窗口正在写入，请稍后重新读取并重试。',
      ioError: '无法完成本地文件操作。', connectionError: '与 DSH 的连接异常，请重新核对当前状态。',
    };
    const en = {
      title: 'Deepoex', nav: 'Deepoex', back: 'Back to chat',
      work: 'Workspaces', rules: 'Global AGENTS.md', projectRules: 'Project AGENTS.md',
      welcome: 'Import Codex workspaces', intro: 'Check the local Codex desktop project list against DSH workspaces, counting each folder once.',
      scope: 'Only existing folders are registered. No files are copied or sessions created or moved.',
      scan: 'Scan local projects', rescan: 'Scan again', scanned: 'Scanned {time}',
      project: 'Project and folder', status: 'Status', pending: 'Pending', synced: 'Synced', invalid: 'Invalid',
      notLocal: 'Not an absolute local path', notFolder: 'Not a folder', notFound: 'Folder not found', inaccessible: 'Inaccessible',
      selectAll: 'Select all pending folders', select: 'Select {path}', total: '{count} folders',
      dedup: 'Merged {count} duplicate paths', all: 'Sync all', picked: 'Sync selected',
      emptyProjects: 'Codex desktop has no project folders.', noPending: 'No valid folders left to sync.',
      ignored: 'Ignored', ignore: 'Ignore', restore: 'Restore', ignoredEmpty: 'No ignored folders.',
      ignoreSaved: 'Folder added to the ignored list.', restoreSaved: 'Folder restored to the scan list.',
      workspaceScan: 'Load DSH workspaces', workspaceReload: 'Refresh workspaces', selectWorkspace: 'Manage project',
      workspaceEmpty: 'There are no DSH workspaces yet.', workspaceMissing: 'Directory unavailable', projectFile: 'Project AGENTS.md',
      projectEditorHelp: 'Edits AGENTS.md inside the selected DSH workspace. Nothing is written before confirmation.',
      projectPreview: 'Preview changes', projectCancel: 'Back to editing', projectConfirm: 'Confirm write',
      projectSaved: 'Project AGENTS.md saved.', projectCreate: 'The file does not exist yet. Confirm to create it.',
      projectCurrent: 'Current file', projectPlanned: 'After confirmation', projectEmpty: 'No content',
      registered: 'Registered {count} workspaces.', failed: 'Failed: {count}. See each folder for details.',
      skipped: 'Skipped {count} registered, invalid or removed folders.',
      compare: 'Compare global rules', refresh: 'Compare again', same: 'Files are identical', different: 'Differences found',
      format: 'Only file formatting differs', create: 'No DSH file yet', noSource: 'No global Codex rules found. Sync is unavailable.',
      readonly: 'Read only', current: 'Current', after: 'After sync', missing: 'File not found', modified: 'Modified {time}',
      lines: '{count} lines', blank: 'Blank line', mixed: 'Mixed line endings', noEnd: 'No final newline',
      onlyChanges: 'Differences only', add: 'Add Codex line {n}', remove: 'Remove DSH line {n}',
      selectHelp: 'Select additions on the left and removals on the right. Select both to replace a line. Unselected DSH lines stay.',
      formatHelp: 'Line text matches. Replacing the file also adopts Codex line endings and encoding.',
      createHelp: 'Confirming creates AGENTS.md in the DSH home folder.',
      emptyText: 'No text to show', direction: 'Codex → DSH', previewAll: 'Preview replacement', previewSome: 'Preview selected',
      fullTitle: 'Preview · Full replacement', someTitle: 'Preview · Selected changes', cancel: 'Back to selection',
      fullNote: 'This replaces all global DSH rules with the Codex file, including any DSH-only rules.',
      someNote: 'Review the result on the left. Only selected changes apply. Other DSH rules stay.',
      willEmpty: 'The global DSH rules will be empty.', unmodified: 'Not yet written · Codex stays unchanged',
      confirmAll: 'Replace DSH rules', confirmSome: 'Confirm sync to DSH', confirmCreate: 'Create and sync',
      success: 'Global DSH rules updated. Codex was not changed.',
      busy_scan: 'Checking project folders…', busy_register: 'Registering workspaces…', busy_compare: 'Comparing global rules…',
      busy_preview: 'Preparing preview…', busy_confirm: 'Writing global DSH rules…',
      ownerOnly: 'Only the DSH owner can use this feature.', noState: 'Codex desktop project list not found.',
      badState: 'Could not read the project list. Check the Codex desktop state file and try again.', badIgnoreStore: 'The Deepoex ignored-folder record is invalid. Check the DSH home folder and preserve the file.',
      badWorkspace: 'The DSH workspace no longer exists. Refresh the list.', workspaceUnavailable: 'The workspace directory is unavailable.',
      fileType: 'Expected a regular file, not a folder or a symbolic link.', badText: 'Rules must be valid UTF-8 text.',
      tooLarge: 'The file or changed section is too large for a safe line-by-line preview.', badSelection: 'Invalid selection. Review the changes again.',
      changed: 'A file or workspace changed. Reload or compare again, then preview and confirm.', expired: 'This preview expired. Preview again.',
      noChanges: 'The selection would not change the file.', inProgress: 'Another window is writing. Reload and try again shortly.',
      ioError: 'Could not complete the local file operation.', connectionError: 'DSH connection error. Check the current state again.',
    };

    const paths = {
      folder: 'M3 6a2 2 0 0 1 2-2h5l2.5 3H19a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM7.5 13.5h9m-3-3 3 3-3 3',
      file: 'M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10Zm0 0v7h7M8 13h8m-8 4h5',
      scan: 'M3 9V5a2 2 0 0 1 2-2h4m6 0h4a2 2 0 0 1 2 2v4m0 6v4a2 2 0 0 1-2 2h-4m-6 0H5a2 2 0 0 1-2-2v-4m2-3h14',
      refresh: 'M20 5v6h-6m6 0a8 8 0 1 0-2 6.5',
      back: 'M20 12H4m7-7-7 7 7 7', check: 'm4 12 5 5L20 6',
      alert: 'M12 8v5m0 3v.2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
      eye: 'M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
    };
    function icon(name, size = 16, active = false) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: active ? 2.1 : 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: paths[name] }));
    }
    function PanelIcon({ size, active }) { return icon('folder', size, active); }
    function button(label, onClick, disabled, variant = '', glyph) {
      return h('button', { type: 'button', className: `cb-btn ${variant}`, onClick, disabled }, glyph && icon(glyph), label);
    }
    const stamp = ms => new Date(ms).toLocaleString('sv-SE', { hour12: false });
    function toggled(list, id) {
      return list.includes(id) ? list.filter(x => x !== id) : [...list, id];
    }

    function Projects({ t, state, patch, run }) {
      const { scan, selected, busy } = state;
      if (!scan) return h('div', { className: 'cb-empty' },
        h('div', { className: 'cb-hero' }, icon('folder', 46)),
        h('h2', null, t('welcome')), h('p', null, t('intro')), h('p', null, t('scope')),
        button(t('scan'), () => run('scan'), !!busy, 'cb-primary', 'scan'));

      const pending = scan.rows.filter(r => r.status === 'pending').map(r => r.id);
      const total = scan.rows.length + scan.ignored.length;
      const submit = ids => run('register', { ids });
      return h(React.Fragment, null,
        h('div', { className: 'cb-bar' },
          h('div', { className: 'cb-counts' },
            h('strong', null, t('total', { count: total })),
            ['pending', 'synced', 'invalid'].map(status => h('span', { key: status, className: `cb-stat cb-${status}` },
              t(status), ' ', scan.rows.filter(row => row.status === status).length)),
            h('span', { className: 'cb-stat cb-ignored' }, t('ignored'), ' ', scan.ignored.length)),
          button(t('rescan'), () => run('scan'), !!busy, '', 'refresh')),
        h('div', { className: 'cb-sheet', key: scan.scannedAt, tabIndex: 0, role: 'region', 'aria-label': t('project') },
          h('label', { className: 'cb-project cb-head' },
            h('input', { type: 'checkbox', 'aria-label': t('selectAll'), disabled: !!busy || !pending.length,
              checked: !!pending.length && selected.length === pending.length,
              ref: el => { if (el) el.indeterminate = !!selected.length && selected.length < pending.length; },
              onChange: e => patch({ selected: e.target.checked ? pending : [] }) }),
            h('span', null, t('project')), h('span', null, t('status'))),
          !scan.rows.length && !scan.ignored.length && h('p', { className: 'cb-blank' }, t('emptyProjects')),
          scan.rows.map(row => h('div', { key: row.id, className: 'cb-project', 'data-checked': selected.includes(row.id),
            'data-pick': row.status === 'pending' },
            h('input', { type: 'checkbox', disabled: !!busy || row.status !== 'pending',
              'aria-label': t('select', { path: row.path }), checked: selected.includes(row.id),
              onChange: () => patch({ selected: toggled(selected, row.id) }) }),
            h('span', { className: 'cb-project-info' }, h('strong', null, row.name),
              h('code', null, row.path),
              row.canonical && row.canonical !== row.path && h('code', null, '→ ', row.canonical),
              row.reason && h('small', { className: 'cb-warn' }, t(row.reason), row.detail && ` · ${row.detail}`),
              row.failure && h('small', { className: 'cb-error' }, row.failure)),
            h('span', { className: `cb-stat cb-${row.status}` }, t(row.status)),
            row.status === 'invalid' && button(t('ignore'), () => run('ignoreInvalid', { id: row.id }), !!busy))),
          scan.ignored.length > 0 ? h(React.Fragment, null,
            h('div', { className: 'cb-project cb-head cb-ignored-head' }, h('span'), h('span', null, t('ignored')),
              h('span', null, t('status')), h('span')),
            scan.ignored.map(row => h('div', { key: row.id, className: 'cb-project cb-ignored-row' },
              h('span', null), h('span', { className: 'cb-project-info' }, h('strong', null, row.name), h('code', null, row.path)),
              h('span', { className: 'cb-stat cb-ignored' }, t('ignored')),
              button(t('restore'), () => run('restoreIgnored', { id: row.id }), !!busy)))) :
            h('p', { className: 'cb-blank cb-ignored-empty' }, t('ignoredEmpty'))),
        h('div', { className: 'cb-meta cb-source' }, h('code', null, scan.file),
          h('span', null, t('scanned', { time: stamp(scan.scannedAt) }),
            scan.duplicates > 0 && ' · ' + t('dedup', { count: scan.duplicates }))),
        h('div', { className: 'cb-foot' },
          h('p', null, t(pending.length ? 'scope' : 'noPending')),
          h('div', { className: 'cb-actions' },
            button(`${t('all')} (${pending.length})`, () => submit(pending), !!busy || !pending.length, selected.length ? '' : 'cb-primary'),
            button(`${t('picked')} (${selected.length})`, () => submit(selected), !!busy || !selected.length, selected.length ? 'cb-primary' : ''))));
    }

    function FileHead({ t, file, planned, source }) {
      const format = [t('lines', { count: file.lines.length }), file.bom ? 'UTF-8 BOM' : 'UTF-8',
        file.eol === 'mixed' ? t('mixed') : file.eol, file.lines.length && !file.finalBreak && t('noEnd')];
      return h('div', { className: 'cb-file' },
        h('div', { className: 'cb-file-title' }, icon('file'), h('strong', null, source ? 'Codex' : 'DSH'),
          h('span', null, t(source ? 'readonly' : planned ? 'after' : 'current'))),
        h('code', null, file.path),
        h('div', { className: 'cb-meta' }, !file.exists ? t('missing') :
          [!planned && t('modified', { time: stamp(file.modified) }), ...format].filter(Boolean).join(' · ')));
    }

    function Diff({ t, data, state, patch }) {
      const { left, right, rows } = data;
      const { picks, preview, busy } = state;
      const changesOnly = preview ? preview.changesOnly : state.changesOnly;
      const picked = new Set(picks);
      function line(file, n, same, side) {
        if (!n) return h('div', { className: 'cb-line cb-gap', 'aria-hidden': true });
        const id = side + n;
        const editable = !preview && !same && left.exists;
        const text = file.lines[n - 1];
        const cls = same ? '' : side === '+' ? 'cb-plus' : 'cb-minus';
        return h(editable ? 'label' : 'div', { className: `cb-line ${cls}`, 'data-checked': !preview && picked.has(id) },
          h('span', { className: 'cb-num' }, n),
          h('span', { className: 'cb-mark', 'aria-hidden': true }, !same && (side === '+' ? '+' : '−')),
          editable && h('input', { type: 'checkbox', checked: picked.has(id), disabled: !!busy,
            'aria-label': t(side === '+' ? 'add' : 'remove', { n }), onChange: () => patch({ picks: toggled(picks, id) }) }),
          h('span', { className: 'cb-code', dir: 'auto' }, text || (!same && h('i', null, t('blank')))));
      }
      return h('div', { className: 'cb-sheet', role: 'region', tabIndex: 0, 'aria-label': t('rules') },
        h('div', { className: 'cb-diff' },
          h('div', { className: 'cb-pair cb-head' },
            h(FileHead, { t, file: left, source: !preview, planned: !!preview }), h(FileHead, { t, file: right })),
          !rows.length && h('p', { className: 'cb-blank' }, t('emptyText')),
          rows.map(([a, b, same]) => same && changesOnly ? null :
            h('div', { key: `${a}:${b}`, className: 'cb-pair' }, line(left, a, same, '+'), line(right, b, same || !left.exists, '-')))));
    }

    function Rules({ t, state, patch, run }) {
      const { diff, preview, busy, picks } = state;
      if (!diff) return h('div', { className: 'cb-empty' }, icon('file', 38),
        button(t('compare'), () => run('compare'), !!busy, 'cb-primary', 'refresh'));
      const data = preview || diff;
      const full = preview?.request.mode === 'all';
      const changesOnly = preview ? preview.changesOnly : state.changesOnly;
      const filter = !!(data.additions || data.removals) && data.left.exists && h('label', { className: 'cb-filter' },
        h('input', { type: 'checkbox', checked: changesOnly, disabled: !!busy,
          onChange: () => patch(preview ? { preview: { ...preview, changesOnly: !changesOnly } } : { changesOnly: !changesOnly }) }),
        t('onlyChanges'));
      const allowed = !['noSource', 'same'].includes(diff.kind);
      const note = preview ? !data.right.exists ? 'createHelp' : full ? 'fullNote' : 'someNote'
        : diff.kind === 'format' ? 'formatHelp' : diff.kind === 'create' ? 'createHelp' : 'selectHelp';
      const review = mode => run('preview', { version: diff.version, mode, picks: mode === 'selected' ? picks : [] });
      const cancel = () => patch({ preview: null, error: null });
      const confirm = () => run('confirm', { ...preview.request, proof: preview.proof });
      const destructive = data.right.exists && (full || !data.left.lines.length);
      return h(React.Fragment, null,
        h('div', { className: 'cb-bar' },
          h('div', { className: 'cb-counts', role: 'status' },
            h('strong', { className: data.kind === 'same' ? 'cb-synced' : data.kind === 'noSource' ? 'cb-warn' : '' },
              t(preview ? full ? 'fullTitle' : 'someTitle' : data.kind)),
            !!(data.additions || data.removals) && data.left.exists && h('span', { className: 'cb-totals' },
              h('b', { className: 'cb-synced' }, '+' + data.additions), h('b', { className: 'cb-error' }, '−' + data.removals))),
          preview ? h('div', { className: 'cb-actions' },
            button(t('cancel'), cancel, !!busy, '', 'back'),
            button(t(!data.right.exists ? 'confirmCreate' : full ? 'confirmAll' : 'confirmSome'), confirm, !!busy,
              destructive ? 'cb-danger' : 'cb-primary', 'check')) :
            h('div', { className: 'cb-actions' }, filter, button(t('refresh'), () => run('compare'), !!busy, '', 'refresh'))),
        allowed && h('p', { className: preview ? `cb-notice ${destructive ? 'cb-warn' : ''}` : 'cb-tip' },
          t(note), preview && !data.left.lines.length && ' ' + t('willEmpty')),
        h(Diff, { key: (preview ? 'preview' : diff.version) + changesOnly, t, data, state, patch }),
        allowed && h('div', { className: 'cb-foot' },
          h('p', null, t(preview ? 'unmodified' : 'direction')),
          preview ? filter : h('div', { className: 'cb-actions' },
            button(t('previewAll'), () => review('all'), !!busy, '', 'eye'),
            button(`${t('previewSome')} (${picks.length})`, () => review('selected'), !!busy || !picks.length, 'cb-primary', 'eye'))));
    }

    function ProjectRules({ t, state, patch, run }) {
      const { workspaceList, workspaceFile, projectText, projectPreview, busy } = state;
      if (!workspaceList) return h('div', { className: 'cb-empty' }, icon('file', 38),
        h('p', null, t('projectEditorHelp')),
        button(t('workspaceScan'), () => run('workspaceList'), !!busy, 'cb-primary', 'refresh'));
      const selectedId = workspaceFile?.workspace.id;
      const selected = workspaceList.find(workspace => workspace.id === selectedId);
      const preview = projectPreview;
      function beginPreview() {
        run('workspacePreview', { workspaceId: selectedId, workspaceVersion: workspaceFile.workspaceVersion,
          version: workspaceFile.version, content: projectText });
      }
      function confirm() {
        run('workspaceConfirm', { workspaceId: selectedId, workspaceVersion: preview.workspaceVersion,
          version: preview.version, content: preview.content, proof: preview.proof });
      }
      return h(React.Fragment, null,
        h('div', { className: 'cb-bar' },
          h('div', { className: 'cb-counts' }, h('strong', null, t('projectFile')),
            selected && h('span', null, selected.title)),
          button(t('workspaceReload'), () => run('workspaceList'), !!busy, '', 'refresh')),
        !workspaceList.length ? h('p', { className: 'cb-blank' }, t('workspaceEmpty')) :
          h('div', { className: 'cb-sheet cb-workspace-list', role: 'list', 'aria-label': t('projectFile') },
            workspaceList.map(workspace => h('div', { key: workspace.id, className: 'cb-workspace-item',
              'data-selected': workspace.id === selectedId },
              h('span', { className: 'cb-project-info' }, h('strong', null, workspace.title), h('code', null, workspace.path)),
              h('span', { className: `cb-stat ${workspace.status === 'ok' ? 'cb-synced' : 'cb-invalid'}` },
                t(workspace.status === 'ok' ? 'synced' : 'workspaceMissing')),
              button(t('selectWorkspace'), () => run('workspaceRead', { id: workspace.id }),
                !!busy || workspace.status !== 'ok', workspace.id === selectedId ? 'cb-primary' : '')))),
        workspaceFile && h('div', { className: 'cb-project-editor' },
          h('div', { className: 'cb-meta cb-source' }, h('code', null, workspaceFile.file.path),
            h('span', null, workspaceFile.file.exists ? t('modified', { time: stamp(workspaceFile.file.modified) }) : t('projectCreate'))),
          !preview ? h(React.Fragment, null,
            h('textarea', { className: 'cb-editor', 'aria-label': t('projectFile'), value: projectText,
              disabled: !!busy, onChange: event => patch({ projectText: event.target.value }) }),
            h('div', { className: 'cb-foot' }, h('p', null, t('projectEditorHelp')),
              button(t('projectPreview'), beginPreview, !!busy, 'cb-primary', 'eye'))) :
            h(React.Fragment, null,
              h('div', { className: 'cb-preview-pair' },
                h('div', null, h('strong', null, t('projectCurrent')),
                  h('pre', null, workspaceFile.content || t('projectEmpty'))),
                h('div', null, h('strong', null, t('projectPlanned')),
                  h('pre', null, preview.content || t('projectEmpty')))),
              h('div', { className: 'cb-foot' }, h('p', null, t('unmodified')),
                h('div', { className: 'cb-actions' },
                  button(t('projectCancel'), () => patch({ projectPreview: null }), !!busy),
                  button(t('projectConfirm'), confirm, !!busy, 'cb-primary', 'check'))))));
    }

    function Feedback({ t, state }) {
      const { busy, error, notice, scan } = state;
      if (busy) return h('div', { role: 'status', className: 'cb-progress' },
        t('busy_' + busy), h('progress', { 'aria-label': t('busy_' + busy) }));
      if (error) return h('div', { role: 'alert', className: 'cb-notice cb-error' }, icon('alert'),
        h('span', null, t(Object.hasOwn(zh, error.code) ? error.code : 'ioError'), error.message && ' ' + error.message));
      if (!notice) return null;
      const partial = notice === 'register' && (scan.failed || scan.skipped);
      return h('div', { role: 'status', className: `cb-notice ${partial ? 'cb-warn' : 'cb-synced'}` },
        icon(partial ? 'alert' : 'check'), h('span', null,
          notice === 'confirm' ? t('success') : notice === 'workspaceConfirm' ? t('projectSaved') :
          notice === 'ignoreInvalid' ? t('ignoreSaved') : notice === 'restoreIgnored' ? t('restoreSaved') :
            [t('registered', { count: scan.added }), scan.failed && t('failed', { count: scan.failed }),
              scan.skipped && t('skipped', { count: scan.skipped })].filter(Boolean).join(' ')));
    }

    const css = `
    .cb8df { container: cb8df/inline-size; width:100%; height:100%; min-width:0; min-height:0; overflow:auto;
      color:var(--dsw-alias-label-primary); background:var(--dsw-alias-bg-base); font:inherit; font-size:14px; line-height:1.5; }
    .cb8df, .cb8df * { box-sizing:border-box; }
    .cb8df .cb-body { display:flex; flex-direction:column; width:100%; height:100%; min-height:510px; max-width:1160px;
      margin-inline:auto; padding:0 clamp(20px,4cqw,48px) 24px; }
    .cb8df :is(h1,h2,p) { margin:0; }
    .cb8df h1 { font:inherit; font-size:20px; font-weight:550; line-height:28px; }
    .cb8df h2 { font-size:18px; font-weight:550; margin-bottom:6px; }
    .cb8df strong { font-weight:550; }
    .cb8df svg { display:block; flex-shrink:0; }
    .cb8df :is(.cb-top,.cb-bar,.cb-foot,.cb-counts,.cb-actions,.cb-tabs,.cb-file-title,.cb-notice,.cb-filter,.cb-progress,.cb-source) {
      display:flex; align-items:center; flex-wrap:wrap; gap:10px; }
    .cb8df :is(.cb-top,.cb-bar,.cb-foot,.cb-source) { justify-content:space-between; }
    .cb8df .cb-top { padding-top:28px; margin-bottom:18px; }
    [data-platform='darwin'] .cb8df .cb-top { padding-top:calc(28px + var(--dsh-frame-top-clearance,0px)); }
    .cb8df .cb-pane { display:flex; flex:1; min-height:0; flex-direction:column; gap:12px; padding-top:20px; }
    .cb8df button { font:inherit; font-size:14px; line-height:22px; color:var(--dsw-alias-label-primary); cursor:pointer;
      border:0; background:transparent; padding:0; display:inline-flex; align-items:center; justify-content:center; gap:4px;
      transition:background-color 120ms ease,color 120ms ease,border-color 120ms ease,opacity 120ms ease; }
    .cb8df :is(button,input,.cb-sheet):focus-visible { outline:2px solid var(--dsw-alias-brand-primary); outline-offset:2px; }
    .cb8df .cb-btn { min-height:36px; border-radius:8px; padding:0 14px; }
    .cb8df .cb-btn:not(.cb-back,.cb-primary,.cb-danger) { border:.5px solid transparent;
      box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l3); }
    .cb8df .cb-back { color:var(--dsw-alias-label-secondary); padding-inline:8px; }
    .cb8df .cb-primary { background:var(--dsw-alias-button-primary-fill); color:var(--dsw-alias-label-primary-foreground); }
    .cb8df .cb-danger { color:var(--dsw-alias-state-error-primary); box-shadow:inset 0 0 0 .5px currentColor;
      background:color-mix(in srgb,currentColor 7%,transparent); }
    .cb8df button:disabled { opacity:.4; cursor:not-allowed; }
    .cb8df .cb-tabs { flex-wrap:nowrap; gap:22px; border-bottom:1px solid var(--dsw-alias-border-l1); }
    .cb8df .cb-tabs button { color:var(--dsw-alias-label-secondary); font-size:14px; min-height:42px;
      padding:8px 0 10px; border-bottom:2px solid transparent; margin-bottom:-1px; }
    .cb8df .cb-tabs button[aria-selected=true] { color:var(--dsw-alias-label-primary); border-color:currentColor; }
    .cb8df .cb-empty { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:4px;
      text-align:center; padding:32px 4px 13%; }
    .cb8df .cb-hero { width:84px; height:84px; display:grid; place-items:center; color:var(--dsw-alias-brand-primary);
      border-radius:26px; background:color-mix(in srgb,currentColor 9%,transparent); margin-bottom:16px; }
    .cb8df .cb-empty .cb-btn { margin-top:18px; min-height:38px; padding-inline:18px; font-size:14px; }
    .cb8df :is(.cb-meta,.cb-tip,.cb-empty p,.cb-foot p,.cb-filter,.cb-blank,.cb-progress) {
      color:var(--dsw-alias-label-secondary); font-size:13px; overflow-wrap:anywhere; }
    .cb8df .cb-meta { font-size:12px; font-variant-numeric:tabular-nums; }
    .cb8df .cb-source { gap:3px 12px; }
    .cb8df .cb-counts { gap:8px 16px; }
    .cb8df .cb-stat { font-size:13px; display:inline-flex; gap:6px; align-items:center; white-space:nowrap; }
    .cb8df .cb-stat::before { content:''; width:6px; height:6px; border-radius:50%; background:currentColor; }
    .cb8df .cb-synced { color:var(--dsw-alias-state-success-primary); }
    .cb8df .cb-pending { color:var(--dsw-alias-brand-primary); }
    .cb8df :is(.cb-invalid,.cb-warn) { color:var(--dsw-alias-state-warn-primary); }
    .cb8df .cb-error { color:var(--dsw-alias-state-error-primary); }
    .cb8df .cb-notice { flex-wrap:nowrap; overflow-wrap:anywhere; font-size:13px; border-radius:8px;
      padding:9px 12px; background:color-mix(in srgb,currentColor 7%,transparent); }
    .cb8df .cb-progress progress { flex:1; min-width:60px; height:5px; accent-color:var(--dsw-alias-brand-primary); }
    .cb8df .cb-sheet { flex:1; min-height:136px; overflow:auto; border:1px solid var(--dsw-alias-border-l2); border-radius:12px;
      background:var(--dsw-alias-bg-base); overscroll-behavior:contain; user-select:text; }
    .cb8df .cb-head { position:sticky; top:0; z-index:1; background:var(--dsw-alias-bg-layer-1);
      color:var(--dsw-alias-label-secondary); border-bottom:1px solid var(--dsw-alias-border-l2); font-size:13px; }
    .cb8df .cb-project { display:grid; grid-template-columns:17px minmax(0,1fr) auto auto; gap:12px; align-items:center;
      padding:12px 16px; min-height:44px; }
    .cb8df .cb-project.cb-head { padding-block:9px; min-height:40px; }
    .cb8df .cb-project:not(:last-child) { border-bottom:1px solid var(--dsw-alias-border-l1); }
    .cb8df .cb-project-info { min-width:0; display:grid; gap:2px; overflow-wrap:anywhere; }
    .cb8df :is(.cb-project-info code,.cb-file code) { color:var(--dsw-alias-label-secondary); }
    .cb8df .cb-project-info small { font-size:12px; }
    .cb8df :is(code,.cb-code,.cb-num,.cb-mark,.cb-totals) { font-family:ui-monospace,Consolas,monospace; }
    .cb8df code { font-size:12px; background:none; padding:0; overflow-wrap:anywhere; user-select:text; }
    .cb8df input[type=checkbox] { width:15px; height:15px; margin:0; accent-color:var(--dsw-alias-brand-primary); flex:none; }
    .cb8df :is(input:enabled,[data-pick=true],label.cb-line,.cb-filter) { cursor:pointer; }
    .cb8df .cb-project[data-checked=true] { background:color-mix(in srgb,var(--dsw-alias-brand-primary) 7%,transparent); }
    .cb8df .cb-project button { font-size:12px; min-height:30px; padding:0 9px; }
    .cb8df .cb-ignored { color:var(--dsw-alias-label-secondary); }
    .cb8df .cb-ignored-row { background:color-mix(in srgb,var(--dsw-alias-label-secondary) 4%,transparent); }
    .cb8df .cb-ignored-empty { padding:12px; }
    .cb8df .cb-workspace-list { flex:none; max-height:32vh; min-height:80px; }
    .cb8df .cb-workspace-item { display:grid; grid-template-columns:minmax(0,1fr) auto auto; gap:12px; align-items:center;
      padding:10px 14px; border-bottom:1px solid var(--dsw-alias-border-l1); }
    .cb8df .cb-workspace-item:last-child { border-bottom:0; }
    .cb8df .cb-workspace-item[data-selected=true] { background:color-mix(in srgb,var(--dsw-alias-brand-primary) 7%,transparent); }
    .cb8df .cb-project-editor { display:flex; flex:1; min-height:220px; flex-direction:column; gap:8px; }
    .cb8df .cb-editor { flex:1; min-height:160px; width:100%; resize:vertical; padding:12px; border:1px solid var(--dsw-alias-border-l2);
      border-radius:10px; color:var(--dsw-alias-label-primary); background:var(--dsw-alias-bg-base); font:13px/1.5 ui-monospace,Consolas,monospace; }
    .cb8df .cb-preview-pair { display:grid; flex:1; min-height:160px; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
    .cb8df .cb-preview-pair > div { min-width:0; overflow:auto; padding:12px; border:1px solid var(--dsw-alias-border-l2); border-radius:10px; }
    .cb8df .cb-preview-pair pre { margin:8px 0 0; white-space:pre-wrap; overflow-wrap:anywhere; font:13px/1.5 ui-monospace,Consolas,monospace; }
    .cb8df .cb-blank { text-align:center; padding:44px 16px; }
    .cb8df .cb-foot { margin-top:4px; gap:12px; }
    .cb8df .cb-foot p { flex:1 1 200px; }
    .cb8df .cb-actions { gap:8px; margin-left:auto; }
    .cb8df .cb-filter { gap:6px; padding:6px; }
    .cb8df .cb-totals { display:flex; gap:10px; }
    .cb8df .cb-diff { min-width:500px; }
    .cb8df .cb-pair { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); }
    .cb8df .cb-pair > :last-child { border-left:1px solid var(--dsw-alias-border-l2); }
    .cb8df .cb-file { min-width:0; display:grid; align-content:start; gap:3px; padding:12px 14px; }
    .cb8df .cb-file-title { gap:7px; font-size:12px; }
    .cb8df .cb-file-title strong { font-size:14px; color:var(--dsw-alias-label-primary); }
    .cb8df .cb-line { display:flex; align-items:flex-start; padding:3px 10px 3px 5px; font-size:13px; line-height:21px;
      min-height:27px; color:var(--dsw-alias-label-primary); }
    .cb8df .cb-code { flex:1; min-width:0; white-space:pre-wrap; tab-size:4; overflow-wrap:anywhere; }
    .cb8df .cb-code i { font-family:inherit; font-size:12px; color:var(--dsw-alias-label-secondary); }
    .cb8df .cb-num { color:var(--dsw-alias-label-secondary); min-width:3ch; font-size:12px; text-align:right; user-select:none; }
    .cb8df .cb-mark { width:20px; text-align:center; font-weight:600; color:var(--cb-ink); user-select:none; }
    .cb8df .cb-line input { margin:3px 8px 0 0; accent-color:var(--cb-ink); }
    .cb8df .cb-plus { --cb-ink:var(--dsw-alias-state-success-primary); }
    .cb8df .cb-minus { --cb-ink:var(--dsw-alias-state-error-primary); }
    .cb8df :is(.cb-plus,.cb-minus) { background:color-mix(in srgb,var(--cb-ink) 9%,transparent); }
    .cb8df .cb-line[data-checked=true] { background:color-mix(in srgb,var(--cb-ink) 18%,transparent); box-shadow:inset 3px 0 var(--cb-ink); }
    .cb8df .cb-gap { background:color-mix(in srgb,var(--dsw-alias-label-secondary) 5%,transparent); }
    @media (hover:hover) {
      .cb8df .cb-project[data-pick=true]:hover { background:var(--dsw-alias-bg-layer-2); }
      .cb8df .cb-btn:enabled:hover:not(.cb-primary,.cb-danger) { background:var(--dsw-alias-interactive-bg-hover); }
      .cb8df .cb-back:enabled:hover, .cb8df .cb-tabs button:enabled:hover { color:var(--dsw-alias-label-primary); }
      .cb8df .cb-primary:enabled:hover { background:var(--dsw-alias-button-primary-hover); }
      .cb8df .cb-danger:enabled:hover { background:var(--dsw-alias-interactive-bg-hover-danger); }
      .cb8df label.cb-line:hover { outline:1px solid var(--cb-ink); outline-offset:-1px; }
    }
    .cb8df .cb-btn:enabled:active:not(.cb-primary,.cb-danger) { background:var(--dsw-alias-interactive-bg-active); }
    .cb8df .cb-primary:enabled:active { background:var(--dsw-alias-button-primary-hover); opacity:.88; }
    .cb8df .cb-danger:enabled:active { background:color-mix(in srgb,currentColor 22%,transparent); }
    .cb8df .cb-tabs button:enabled:active { color:var(--dsw-alias-label-primary); border-color:currentColor; }
    @media (prefers-reduced-motion:reduce) {
      .cb8df button { transition:none; }
    }
    @container cb8df (max-width:640px) {
      .cb8df .cb-body { padding-inline:16px; min-height:640px; }
      .cb8df .cb-top { padding-top:20px; margin-bottom:8px; }
      .cb8df h1 { font-size:18px; }
      .cb8df .cb-tabs { gap:14px; }
      .cb8df .cb-tabs button { font-size:13px; }
      .cb8df .cb-counts { gap:6px 11px; }
      .cb8df .cb-pane { gap:10px; padding-top:14px; }
      .cb8df .cb-project { padding-inline:10px; gap:8px; }
      .cb8df .cb-workspace-item { grid-template-columns:minmax(0,1fr) auto; padding-inline:10px; gap:8px; }
      .cb8df .cb-workspace-item .cb-stat { display:none; }
      .cb8df .cb-preview-pair { grid-template-columns:1fr; }
      .cb8df .cb-file { padding:8px; }
      .cb8df .cb-source { flex-direction:column; align-items:flex-start; }
      .cb8df .cb-foot p { flex-basis:100%; }
      .cb8df .cb-btn { padding-inline:10px; }
    }
    `;

    /* features */
    return {
      inject: ['slots', 'locale', 'layout', 'connection', 'sessions', 'uiWorkspace', 'workspaces', 'contextMenus'],
      apply(ctx, config) {
        ctx.effect(() => ctx.locale.register(panel, { zh, en }));
        const translate = ctx.locale.bind(panel);
        installEdit(ctx);
        installQuota(ctx);
        installDelete(ctx);
        const batchDelete = installBatchDelete(ctx);
        installWorkspaceCategories(ctx, batchDelete);
        installModelGroups(ctx, config);
        const lifetime = new AbortController();
        ctx.effect(() => () => lifetime.abort());

        // Panel selections survive navigation only; workspace rules and ignored paths persist on disk.
        let state = { tab: 'work', scan: null, selected: [], diff: null, picks: [], changesOnly: false,
          preview: null, workspaceList: null, workspaceFile: null, projectText: '', projectPreview: null,
          busy: null, notice: null, error: null };
        const listeners = new Set();
        const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
        const read = () => state;
        function patch(next) {
          state = { ...state, ...next };
          for (const fn of listeners) fn();
        }
        async function run(action, input = {}) {
          if (state.busy) return;
          patch({ busy: action, error: null, notice: null });
          try {
            const response = await ctx.connection.rpc.call(channel, action, input, lifetime.signal);
            if (!response.ok) {
              patch({ error: response.error, preview: null });
              return;
            }
            const value = response.value;
            if (['scan', 'register', 'ignoreInvalid', 'restoreIgnored'].includes(action)) {
              patch({ scan: value, selected: [], notice: action === 'register' ? action : null });
              if (action === 'ignoreInvalid' || action === 'restoreIgnored') patch({ notice: action });
            } else if (action === 'workspaceList') {
              patch({ workspaceList: value, workspaceFile: null, projectPreview: null, projectText: '' });
            } else if (action === 'workspaceRead') {
              patch({ workspaceFile: value, projectText: value.content, projectPreview: null });
            } else if (action === 'workspacePreview') {
              patch({ projectPreview: value });
            } else if (action === 'workspaceConfirm') {
              patch({ workspaceFile: value, projectText: value.content, projectPreview: null, notice: action });
            } else if (action === 'preview') {
              patch({ preview: { ...value, request: input, changesOnly: false } });
            } else {
              patch({ diff: value, picks: [], preview: null, changesOnly: false, notice: action === 'confirm' ? action : null });
            }
          } catch (error) {
            if (!lifetime.signal.aborted) patch({ error: { code: 'connectionError', message: error.message }, preview: null });
          } finally {
            if (!lifetime.signal.aborted) patch({ busy: null });
          }
        }
        function leave() {
          const layout = ctx.get('layout');
          if (layout?.panelInfo.getSnapshot().activePanelId === panel) layout.selectPanel(null);
        }
        function Page({ t }) {
          const view = React.useSyncExternalStore(subscribe, read);
          const tabs = React.useRef({});
          const tabOrder = ['work', 'rules', 'projectRules'];
          function select(tab) {
            if (tab === view.tab || view.busy) return;
            patch({ tab, notice: null, error: null, preview: null });
            if (tab === 'rules' && !view.diff) run('compare');
            if (tab === 'projectRules' && !view.workspaceList) run('workspaceList');
          }
          return h('section', { className: 'cb8df', 'aria-label': t('title') }, h('style', null, css),
            h('div', { className: 'cb-body' },
              h('header', { className: 'cb-top', 'data-window-drag': '' },
                h('h1', null, t('title')), button(t('back'), leave, false, 'cb-back', 'back')),
              h('div', { role: 'tablist', className: 'cb-tabs', 'aria-label': t('nav') },
                tabOrder.map(tab => h('button', { key: tab, id: `cb8df-tab-${tab}`, role: 'tab', type: 'button',
                  ref: el => { tabs.current[tab] = el; }, 'aria-controls': 'cb8df-content', 'aria-selected': tab === view.tab,
                  tabIndex: tab === view.tab ? 0 : -1, disabled: !!view.busy && tab !== view.tab,
                  onClick: () => select(tab), onKeyDown: e => {
                    if (view.busy || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
                    e.preventDefault();
                    const index = tabOrder.indexOf(tab);
                    const next = e.key === 'Home' ? 0 : e.key === 'End' ? tabOrder.length - 1
                      : (index + (e.key === 'ArrowRight' ? 1 : -1) + tabOrder.length) % tabOrder.length;
                    tabs.current[tabOrder[next]].focus(); select(tabOrder[next]);
                  } }, icon(tab === 'work' ? 'folder' : 'file'), t(tab)))),
              h('div', { id: 'cb8df-content', className: 'cb-pane', role: 'tabpanel', 'aria-labelledby': `cb8df-tab-${view.tab}` },
                h(Feedback, { t, state: view }),
                h(({ work: Projects, rules: Rules, projectRules: ProjectRules })[view.tab], { t, state: view, patch, run }))));
        }

        ctx.slots.inject('main', () => {
          const page = ctx.slots.register({ name: 'main', key: panel, locale: panel }, Page);
          const launcher = ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
            name: 'sidebar.panellist', id: panel, order: 20, locale: panel, label: () => translate('nav'),
          }, PanelIcon));
          return [page, launcher, leave];
        });
      },
    };
  },
});

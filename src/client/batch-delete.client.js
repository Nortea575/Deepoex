function installBatchDelete(ctx) {
  const ns = 'deepoex.batchDelete';
  const zh = {
    action: '选择以批量删除', deselect: '取消选择', selected: '已选中', unnamed: '未命名',
    bar: '已选会话', remove: '删除…', clear: '取消选择',
    title: '批量永久删除会话？',
    warning: '将按列表顺序逐条永久删除所选会话的本机日志、索引和列表记录，无法撤销。运行中的会话会先停止当前操作并等待空闲。每条独立执行，部分失败不会回滚已删除的会话。',
    live: '如果 Host 仍持有会话，删除日志后它仍会占用内存，列表项可能保留到 Harness 重启。',
    layout: '非默认 JSONL 存储的会话会删除失败，并在结果中单独列出。',
    cancel: '取消', confirm: '确认删除',
    running: '正在删除', done: '批量删除完成',
    ok: '成功', failedLabel: '失败', liveLabel: '驻留内存',
    retry: '失败项仍保持选中，可关闭后重试。',
    refreshFailed: '会话列表刷新失败，请手动刷新。',
    close: '关闭',
    deleteLayout: '当前存储格式不支持删除。', ownerOnly: '仅所有者可执行此操作。',
    sessionBusy: '会话仍在收尾或刚有新活动，本次未删除。',
    ioError: '读写本机文件失败。', failed: '删除失败。', unknown: '无法确认删除结果。'
  };
  const en = {
    action: 'Select for batch delete', deselect: 'Deselect', selected: 'Selected', unnamed: 'Untitled',
    bar: 'Selected', remove: 'Delete…', clear: 'Clear',
    title: 'Permanently delete selected sessions?',
    warning: 'This permanently deletes the local logs, indexes and list entries of the selected sessions one by one, in list order. Running sessions are stopped and allowed to become idle first. It cannot be undone. Each session is deleted independently; a partial failure does not roll back the sessions already deleted.',
    live: 'If the Host still holds a session after its logs are deleted, it may remain listed until Harness restarts.',
    layout: 'Sessions that do not use the default JSONL storage will fail and are listed separately in the result.',
    cancel: 'Cancel', confirm: 'Delete selected',
    running: 'Deleting', done: 'Batch deletion finished',
    ok: 'Succeeded', failedLabel: 'Failed', liveLabel: 'Still in memory',
    retry: 'Failed items remain selected so you can retry after closing.',
    refreshFailed: 'The session list could not refresh. Refresh it manually.',
    close: 'Close',
    deleteLayout: 'This storage format does not support deletion.', ownerOnly: 'Only the owner can perform this action.',
    sessionBusy: 'The session is still settling or has new activity. Nothing was deleted.',
    ioError: 'Reading or writing local files failed.', failed: 'The session could not be deleted.', unknown: 'Deletion status is unknown.'
  };
  ctx.effect(() => ctx.locale.register(ns, { zh, en }));
  const translate = ctx.locale.bind(ns);

  // Session ids selected for the next batch. Selection lives in memory only.
  const selection = new Map();
  let view = { count: 0, entries: [] };
  const subscribers = new Set();
  function publish() {
    view = { count: selection.size, entries: [...selection].map(([id, title]) => ({ id, title })) };
    for (const listener of subscribers) listener();
  }
  function subscribe(listener) { subscribers.add(listener); return () => subscribers.delete(listener); }
  const read = () => view;
  function toggle(id, title) {
    if (selection.has(id)) selection.delete(id);
    else selection.set(id, title || '');
    publish();
  }
  function clear() {
    if (!selection.size) return;
    selection.clear();
    publish();
  }

  function mark(selected, size) {
    return h('svg', {width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round','aria-hidden':true},
      h('rect',{x:4,y:4,width:16,height:16,rx:3}), selected && h('path',{d:'M8 12.5l2.5 2.5L16 9.5'}));
  }
  function check(size) {
    return h('svg', {width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:2,strokeLinecap:'round',strokeLinejoin:'round','aria-hidden':true},
      h('path',{d:'M5 12.5l4.5 4.5L19 7'}));
  }

  function RowAction({ sessionId, displayTitle, t: injected }) {
    const t = injected || translate;
    const selected = React.useSyncExternalStore(subscribe, read).entries.some(entry => entry.id === sessionId);
    const label = t(selected ? 'deselect' : 'action');
    return h('button', {type:'button',className:'dpx-batch-toggle','aria-pressed':selected,'aria-label':label,...hintEvents,
      onClick:() => toggle(sessionId, displayTitle)},
      mark(selected, 15), hint(label));
  }
  function MenuRow({ sessionId, displayTitle, useMenuOpenState, t: injected }) {
    const t = injected || translate;
    const [, setOpen] = useMenuOpenState();
    const selected = React.useSyncExternalStore(subscribe, read).entries.some(entry => entry.id === sessionId);
    return h('button', {type:'button',role:'menuitem',className:'dpx-batch-item',
      onClick:() => { setOpen(false); toggle(sessionId, displayTitle); }},
      mark(selected, 14), t(selected ? 'deselect' : 'action'));
  }
  function Mark({ sessionId, t: injected }) {
    const t = injected || translate;
    const selected = React.useSyncExternalStore(subscribe, read).entries.some(entry => entry.id === sessionId);
    return selected ? h('span',{className:'dpx-batch-mark',role:'img','aria-label':t('selected')}, check(12)) : null;
  }

  const empty = () => ({ phase: 'idle', done: 0, total: 0, current: '', ok: [], failed: [], live: [], refreshFailed: false });
  function Overlay({ t }) {
    const snapshot = React.useSyncExternalStore(subscribe, read);
    const [job, setJob] = React.useState(empty);
    const ref = React.useRef(null);
    const submitting = React.useRef(false);
    const active = React.useRef(null);
    const alive = React.useRef(true);
    React.useEffect(() => () => { alive.current = false; active.current?.abort(); }, []);
    const open = job.phase !== 'idle';
    React.useLayoutEffect(() => {
      if (!open) return;
      const dialog = ref.current;
      dialog.showModal();
      return () => dialog.close();
    }, [open]);
    function close() {
      if (job.phase === 'running') return;
      setJob(empty());
    }
    async function start() {
      if (submitting.current || job.phase !== 'confirm') return;
      const list = snapshot.entries.slice();
      if (!list.length) return;
      submitting.current = true;
      const controller = new AbortController();
      active.current = controller;
      setJob({ ...empty(), phase: 'running', total: list.length });
      const ok = [], failed = [], live = [];
      try {
        for (let index = 0; index < list.length; index++) {
          if (!alive.current || controller.signal.aborted) return;
          const item = list[index];
          setJob(current => ({ ...current, done: index + 1, current: item.title }));
          try {
            const response = await ctx.connection.rpc.call(channel, 'deleteSession', { sessionId: item.id }, controller.signal);
            if (!alive.current || controller.signal.aborted) return;
            if (response.ok && response.value.deleted) {
              ok.push(item.id);
              if (response.value.live) live.push(item.id);
              selection.delete(item.id);
            } else {
              failed.push({ ...item, code: response.error?.code || 'failed' });
            }
          } catch {
            if (!alive.current || controller.signal.aborted) return;
            failed.push({ ...item, code: 'unknown' });
          }
        }
        publish();
        let refreshFailed = false;
        try { await ctx.sessions.refresh(); } catch { refreshFailed = true; }
        if (!alive.current) return;
        setJob({ ...empty(), phase: 'done', total: list.length, ok, failed, live, refreshFailed });
      } finally {
        submitting.current = false;
      }
    }
    function reason(code) {
      const known = Object.hasOwn(en, code);
      return t(known ? code : 'failed') + (known ? '' : ' · ' + code);
    }

    let body;
    if (job.phase === 'confirm') {
      body = [
        h('h2',{id:'dpx-batch-title',key:'h'},t('title')),
        h('p',{key:'count',className:'muted'},t('bar') + ' ' + snapshot.count),
        h('p',{key:'warning'},t('warning')),
        h('ul',{key:'list'},snapshot.entries.map(item => h('li',{key:item.id},
          h('strong',null,item.title || t('unnamed')),h('small',null,item.id)))),
        h('p',{key:'live',className:'muted'},t('live')),
        h('p',{key:'layout',className:'muted'},t('layout')),
        h('footer',{key:'footer'},h('button',{type:'button',onClick:close},t('cancel')),
          h('button',{type:'button',className:'danger',onClick:start},t('confirm') + ' (' + snapshot.count + ')'))
      ];
    } else if (job.phase === 'running') {
      body = [
        h('h2',{id:'dpx-batch-title',key:'h'},t('running')),
        h('progress',{key:'progress',max:job.total,value:job.done,'aria-label':t('running')}),
        h('p',{key:'status',role:'status'},t('running') + ' ' + job.done + '/' + job.total),
        job.current && h('p',{key:'current',className:'muted'},job.current)
      ];
    } else {
      body = [
        h('h2',{id:'dpx-batch-title',key:'h'},t('done')),
        h('p',{key:'status',role:'status'},
          t('ok') + ' ' + job.ok.length + ' · ' + t('failedLabel') + ' ' + job.failed.length + ' · ' + t('liveLabel') + ' ' + job.live.length),
        job.failed.length > 0 && h('h3',{key:'failedTitle'},t('failedLabel')),
        job.failed.length > 0 && h('ul',{key:'failedList'},job.failed.map(item => h('li',{key:item.id},
          h('strong',null,item.title || t('unnamed')),h('small',null,reason(item.code))))),
        job.failed.length > 0 && h('p',{key:'retry',className:'muted'},t('retry')),
        job.refreshFailed && h('p',{key:'refresh',className:'warn'},t('refreshFailed')),
        h('footer',{key:'footer'},h('button',{type:'button',onClick:close},t('close')))
      ];
    }

    return h(React.Fragment,null,
      h('style',null,controlsCss+css),
      !open && snapshot.count > 0 && h('div',{className:'dpx-batch-bar',role:'region','aria-label':t('bar')},
        h('span',{className:'dpx-batch-count',role:'status','aria-live':'polite'},t('bar'),' ',h('b',null,String(snapshot.count))),
        h('button',{type:'button',className:'danger',onClick:() => setJob({ ...empty(), phase: 'confirm' })},t('remove')),
        h('button',{type:'button',onClick:clear},t('clear'))),
      open && h('dialog',{className:'dpx-batch',ref,'aria-labelledby':'dpx-batch-title',
        onCancel:e => { e.preventDefault(); if (job.phase !== 'running') close(); }},...body));
  }

  const css = `
    .dpx-batch-toggle{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
    .dpx-batch-toggle[aria-pressed="true"]{color:var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 15%,transparent)}
    .dpx-batch-toggle:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
    .dpx-batch-toggle svg,.dpx-batch-mark svg{display:block;pointer-events:none}
    .dpx-batch-mark{display:inline-flex;align-items:center;justify-content:center;color:var(--dsw-alias-brand-primary)}
    .dpx-batch-item{display:flex;align-items:center;gap:6px;width:100%;min-height:34px;padding:6px 8px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;text-align:left;cursor:pointer}
    .dpx-batch-item svg{display:block;flex:none;pointer-events:none}
    .dpx-batch-item:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
    .dpx-batch-bar{position:fixed;inset:auto auto 74px 14px;z-index:4;display:flex;align-items:center;gap:6px;box-sizing:border-box;max-width:calc(100vw - 28px);padding:7px 8px 7px 12px;border:1px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px;box-shadow:0 6px 24px color-mix(in srgb,var(--dsw-alias-label-primary) 16%,transparent);pointer-events:auto}
    .dpx-batch-bar button{height:28px;padding:0 9px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer}
    .dpx-batch-bar button.danger{color:var(--dsw-alias-state-error-primary)}
    .dpx-batch-bar button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
    .dpx-batch-count b{margin-inline-start:2px;font-variant-numeric:tabular-nums}
    dialog.dpx-batch{box-sizing:border-box;overflow:auto;margin:auto;width:min(520px,92vw);max-height:85dvh;padding:22px;border:1px solid var(--dsw-alias-border-l1);border-radius:18px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:1.55;overflow-wrap:anywhere;pointer-events:auto}
    .dpx-batch::backdrop{background:var(--dsw-alias-bg-mask-1)}
    .dpx-batch h2{margin:0 0 10px;font-size:17px}
    .dpx-batch h3{margin:14px 0 6px;font-size:13px;color:var(--dsw-alias-label-secondary)}
    .dpx-batch p{margin:0 0 10px}
    .dpx-batch .muted,.dpx-batch small{color:var(--dsw-alias-label-secondary)}
    .dpx-batch .warn{color:var(--dsw-alias-state-warn-primary)}
    .dpx-batch ul{list-style:none;margin:0;padding:0;max-height:210px;overflow:auto;border:1px solid var(--dsw-alias-border-l1);border-radius:10px}
    .dpx-batch li{display:flex;flex-direction:column;gap:1px;padding:7px 10px;border-top:1px solid var(--dsw-alias-border-l1);font-size:13px}
    .dpx-batch li:first-child{border-top:0}
    .dpx-batch li small{font-size:12px;overflow-wrap:anywhere}
    .dpx-batch progress{display:block;width:100%;height:6px;margin:6px 0 8px;accent-color:var(--dsw-alias-brand-primary)}
    .dpx-batch footer{display:flex;justify-content:flex-end;gap:8px;margin-top:18px}
    .dpx-batch footer button{height:36px;padding:0 14px;border:0;border-radius:10px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;cursor:pointer}
    .dpx-batch footer button:first-child{box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l3)}
    .dpx-batch footer button.danger{color:var(--dsw-alias-state-error-primary)}
    .dpx-batch footer button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
    @media (hover:hover){
      .dpx-batch-toggle:enabled:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
      .dpx-batch-toggle[aria-pressed="true"]:enabled:hover{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 22%,transparent)}
      .dpx-batch-item:hover{background:var(--dsw-alias-interactive-bg-hover)}
      .dpx-batch-bar button:enabled:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
      .dpx-batch-bar button.danger:enabled:hover{background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary)}
      .dpx-batch footer button:enabled:hover{background:var(--dsw-alias-interactive-bg-hover)}
      .dpx-batch footer button.danger:enabled:hover{background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary)}
    }
    @media (max-width:640px){.dpx-batch-bar{inset:auto 12px 12px 12px;justify-content:space-between}}
    @media (prefers-reduced-motion:reduce){.dpx-batch-toggle{transition:none}}
  `;

  const slots = [
    ['sidebar.workspaces.session.row.action', 300, RowAction],
    ['sidebar.workspaces.session.menu.item', 540, MenuRow],
    ['sidebar.session.row.trailing', 10, Mark],
    ['shell.overlay', 900, Overlay]
  ];
  for (const [name, order, Component] of slots) {
    ctx.slots.inject(name, () => ctx.slots.register({ name, id: ns, order, locale: ns }, Component));
  }
  return { toggle, subscribe, read };
}

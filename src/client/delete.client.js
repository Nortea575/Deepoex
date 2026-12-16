function installDelete(ctx) {
  const ns = 'deepoex.delete';
  const zh = {
    deleted: '会话已删除。', unknown: '无法确认删除结果，请刷新会话列表核对后再操作。', action: '永久删除…', title: '永久删除此会话？', cancel: '取消', close: '关闭', next: '确认删除',
    warning: '将永久删除所选会话的本机日志、索引和列表记录，无法撤销。运行中的会话会先停止当前操作并等待空闲；共享附件、已有副本和其他会话不受影响。',
    wait: '正在删除会话…', refreshFailed: '会话已删除，但列表刷新失败，请手动刷新。',
    deletedLive: '本机日志已删除。会话仍由 Host 持有，列表项可能保留到 Harness 重启。',
    sessionBusy: '会话仍在收尾或刚有新活动，本次未删除。请稍后重试。',
    deleteLayout: '当前存储格式不支持删除。',
    failed: '删除失败，未能完成。', ownerOnly: '仅所有者可执行此操作。'
  };
  const en = {
    deleted: 'Session deleted.', unknown: 'Deletion status is unknown. Refresh the session list to check before trying again.', action: 'Delete permanently…', title: 'Permanently delete this session?', cancel: 'Cancel', close: 'Close', next: 'Confirm deletion',
    warning: 'This permanently deletes the selected session’s local logs, indexes and list entries. A running session is stopped and allowed to become idle first. Shared attachments, existing copies and other sessions are unaffected. This cannot be undone.',
    wait: 'Deleting session…', refreshFailed: 'Session deleted, but the list could not refresh. Refresh it manually.',
    deletedLive: 'Local logs were deleted. The Host still holds the session, so it may remain listed until Harness restarts.',
    sessionBusy: 'The session is still settling or has new activity. Nothing was deleted; try again shortly.',
    deleteLayout: 'This storage format does not support deletion.',
    failed: 'The session could not be deleted.', ownerOnly: 'Only the owner can perform this action.'
  };
  ctx.effect(() => ctx.locale.register(ns, { zh, en }));
  const listeners = new Set();
  let current = null;
  function update(value) {
    current = value;
    for (const listener of listeners) listener();
  }
  function subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); }
  function close() { current?.controller.abort(); update(null); }
  ctx.effect(() => () => close());
  async function confirm(item) {
    if (current !== item || item.busy) return;
    const pending = { ...item, busy: true };
    update(pending);
    try {
      const response = await ctx.connection.rpc.call(channel, 'deleteSession', { sessionId: item.id }, item.controller.signal);
      if (current !== pending) return;
      const code = response.error?.code;
      if (response.ok && response.value.deleted) {
        const deleted = { ...item, deleted: true, live: response.value.live };
        update(deleted);
        if (deleted.live) return;
        try {
          await ctx.sessions.refresh();
        } catch {
          if (current === deleted) update({ ...deleted, error: 'refreshFailed' });
        }
      } else {
        update({ ...item, error: Object.hasOwn(en, code) ? code : 'failed' });
      }
    } catch (error) {
      if (current === pending) update({ ...item, error: 'unknown' });
    }
  }
  function Row({ sessionId, displayTitle, useMenuOpenState, t }) {
    const [, setOpen] = useMenuOpenState();
    function select() {
      if (current) return;
      setOpen(false);
      update({ id: sessionId, title: displayTitle, controller: new AbortController() });
    }
    return h('button', {type:'button',role:'menuitem',className:'dpx-delete-item',onClick:select},
      h('svg',{width:14,height:14,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.7,strokeLinecap:'round','aria-hidden':true},
        h('path',{d:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7'})), t('action'));
  }
  const css = `
    dialog.dpx-delete{box-sizing:border-box;overflow:auto;margin:auto;width:min(450px,92vw);max-height:85dvh;padding:22px;border:1px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);border-radius:18px;font-size:14px;line-height:1.55;overflow-wrap:anywhere;pointer-events:auto}
    .dpx-delete::backdrop{background:var(--dsw-alias-bg-mask-1)}.dpx-delete h2{font-size:17px;margin:0 0 12px}.dpx-delete small{display:block;color:var(--dsw-alias-label-secondary)}
    .dpx-delete footer{display:flex;justify-content:flex-end;gap:8px;margin-top:20px}
  `;
  function Overlay({t}) {
    const item = React.useSyncExternalStore(subscribe, () => current);
    const ref = React.useRef(null);
    React.useLayoutEffect(() => {
      if (!ref.current) return;
      const dialog = ref.current; dialog.showModal();
      return () => dialog.close();
    }, [item?.id]);
    const done = item && (item.deleted || item.error);
    return h(React.Fragment,null,h('style',null,controlsCss+css), item && h('dialog', {className:'dpx-delete',ref, 'aria-labelledby':'dpx-delete-title',
      onCancel:e=>{ e.preventDefault(); if (!item.busy) close(); }},
      h('h2',{id:'dpx-delete-title'},t(item.deleted ? 'deleted' : 'title')),
      h('strong', null, item.title),h('small',null,item.id),
      h('p', {role:'status'},t(item.error || (item.busy?'wait':item.live?'deletedLive':item.deleted?'deleted':'warning'))),
      h('footer',null,h('button',{type:'button',disabled:!!item.busy,onClick:close},t(done?'close':'cancel')),
        !done && h('button',{type:'button',className:'danger',disabled:!!item.busy,onClick:()=>confirm(item)},t('next')))));
  }
  for (const [name, Component] of [['sidebar.workspaces.session.menu.item', Row], ['shell.overlay', Overlay]]) {
    ctx.slots.inject(name, () => ctx.slots.register({ name, id: ns, order: 550, locale: ns }, Component));
  }
}

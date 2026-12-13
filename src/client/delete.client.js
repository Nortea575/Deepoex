function installDelete(ctx) {
  const ns = 'deepoex.delete';
  const zh = {
    scheduled: '删除已排队', unknown: '无法确认是否已排队，请勿重复提交。如需避免自动删除，请保持 DSH 运行超过 30 分钟。', action: '永久删除…', title: '永久删除会话？', cancel: '取消', close: '关闭', next: '确认，退出后删除',
    warning: '仅删除所选会话的本机日志、投影和列表记录，不清理共享附件、已有副本或其他会话。请在 30 分钟内完全退出 DSH，等待 15 秒再启动。执行后无法撤销。',
    offline: '复制下方命令，完全退出 DSH（包括托盘）后，在 PowerShell 中运行，再打开 DSH。需要 Node.js。仅生成命令不会删除会话。',
    queued: '已排队，尚未删除。请在 30 分钟内完全退出 DSH（包括托盘），等待 15 秒再打开。如有其他实例或会话变化，操作将自动取消。请重新打开后核对。',
    deleteQueued: '本次退出已有一条删除任务。',
    wait: '正在核对会话状态…', deleteBusy: '请先停止该会话的运行任务。',
    deleteRelated: '该会话涉及子会话或计划任务。为避免破坏关联，已停止删除。',
    deleteLayout: '无法安全确认会话或索引。仅支持默认 JSONL、JSON 存储和内存搜索。',
    failed: '未能核对会话状态，没有执行删除。', ownerOnly: '仅所有者可执行此操作。'
  };
  const en = {
    scheduled: 'Deletion queued', unknown: 'Queue status unknown. Do not resubmit. Keep DSH open for over 30 minutes to prevent automatic deletion.', action: 'Delete permanently…', title: 'Permanently delete session?', cancel: 'Cancel', close: 'Close', next: 'Confirm deletion on exit',
    warning: 'This removes only this session’s local logs, projection and list entries. Shared attachments, existing copies and other sessions are not deleted. Quit DSH within 30 minutes and wait 15 seconds before reopening. This cannot be undone.',
    offline: 'Copy this command, quit DSH completely (including the tray), run it in PowerShell, then reopen DSH. Requires Node.js. Generating the command alone deletes nothing.',
    queued: 'Queued, not yet deleted. Quit DSH completely (including the tray) within 30 minutes, wait 15 seconds, then reopen to verify. Other instances or changed sessions will cancel deletion.',
    deleteQueued: 'A deletion is already queued for this exit.',
    wait: 'Checking session…', deleteBusy: 'Stop running tasks in this session first.',
    deleteRelated: 'Deletion blocked to protect linked sessions or scheduled tasks.',
    deleteLayout: 'Cannot verify the session or indexes. Only default JSONL, JSON storage and in-memory search are supported.',
    failed: 'Could not verify this session. Nothing was deleted.', ownerOnly: 'Only the owner can perform this action.'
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
      const response = await ctx.connection.rpc.call(channel, 'prepareDelete', { sessionId: item.id }, item.controller.signal);
      if (current !== pending) return;
      const code = response.error?.code;
      update(response.ok ? { ...item, queued: response.value.queued, command: response.value.command } : { ...item, error: Object.hasOwn(en, code) ? code : 'failed' });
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
    const done = item && (item.queued || item.command || item.error);
    return h(React.Fragment,null,h('style',null,controlsCss+css), item && h('dialog', {className:'dpx-delete',ref, 'aria-labelledby':'dpx-delete-title',
      onCancel:e=>{ e.preventDefault(); if (!item.busy) close(); }},
      h('h2',{id:'dpx-delete-title'},t(item.queued ? 'scheduled' : 'title')),
      h('strong', null, item.title),h('small',null,item.id),
      h('p', {role:'status'},t(item.error || (item.busy?'wait':item.queued?'queued':item.command?'offline':'warning'))),
      item.command && h('textarea',{readOnly:true,rows:6,value:item.command,'aria-label':'PowerShell',style:{width:'100%',boxSizing:'border-box',background:'transparent',color:'inherit',fontFamily:'monospace'},onFocus:e=>e.target.select()}),
      h('footer',null,h('button',{type:'button',disabled:!!item.busy,onClick:close},t(done?'close':'cancel')),
        !done && h('button',{type:'button',className:'danger',disabled:!!item.busy,onClick:()=>confirm(item)},t('next')))));
  }
  for (const [name, Component] of [['sidebar.workspaces.session.menu.item', Row], ['shell.overlay', Overlay]]) {
    ctx.slots.inject(name, () => ctx.slots.register({ name, id: ns, order: 550, locale: ns }, Component));
  }
}

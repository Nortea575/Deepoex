function installQuota(ctx) {
  const ns = panel + ':quota';
  const zh = { title: 'Magpie 额度', short: '额度', connection: '无法查询额度，请检查 DSH 连接后重试。', close: '关闭', read: '重新读取', loading: '正在读取 Magpie 缓存…',
    empty: '暂无额度快照。请先在 Magpie 刷新额度。', denied: 'Magpie 未允许本机查询，请检查 Magpie 设置。',
    offline: '无法连接本机 Magpie，请确认服务已在端口 3425 启动。', timeout: '读取超时，请检查 Magpie 后重试。',
    invalid: '当前 Magpie 未返回可识别的额度数据。', failed: '上次刷新失败，以下数据可能已过期。',
    footer: '仅显示本机缓存，未必是当前会话使用的账户。请在 Magpie 刷新后重新读取。',
    cached: '快照', reset: '重置', expired: '重置后尚未刷新', remaining: '剩余', used: '已用', unlimited: '不限量',
    unknown: '暂无数据', balance: '余额', plan: '套餐', subscription: '订阅', owner: '仅限本机所有者查询。' };
  const en = { title: 'Magpie quota', short: 'Quota', connection: 'Check the DSH connection and try again.', close: 'Close', read: 'Read again', loading: 'Reading Magpie cache…',
    empty: 'No quota snapshots yet. Refresh in Magpie first.', denied: 'Local query denied. Check Magpie settings.',
    offline: 'Cannot reach Magpie on local port 3425.', timeout: 'Request timed out. Check Magpie and retry.',
    invalid: 'Magpie did not return readable quota data.', failed: 'Last refresh failed. This snapshot may be outdated.',
    footer: 'Local snapshots, not necessarily the account used by this chat. Refresh in Magpie, then read again.',
    cached: 'Snapshot', reset: 'Resets', expired: 'Awaiting refresh after reset', remaining: 'Remaining', used: 'Used', unlimited: 'Unlimited',
    unknown: 'Not reported', balance: 'Balance', plan: 'Plan', subscription: 'Subscription', owner: 'Only the local owner can view quotas.' };
  ctx.effect(() => ctx.locale.register(ns, { zh, en }));
  const styles = `
    /* Expanded sidebar: let the account take the flexible track; leave the rail untouched. */
    div:has(> div > [data-slot="sidebar.footer.action"] .dpx-meter[data-inline]){display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-items:center}
    div:has(> [data-slot="sidebar.footer.action"] .dpx-meter[data-inline]){grid-area:1/2;align-items:center;width:auto!important;padding-inline-end:6px}
    div:has(> [data-slot="sidebar.footer.action"] .dpx-meter[data-inline]) + div{grid-area:1/1;min-width:0}
    .dpx-meter[data-inline]{gap:4px;padding-inline:7px}
    .dpx-q{position:fixed;inset:auto auto 58px 10px;margin:0;box-sizing:border-box;width:min(348px,calc(100vw - 20px));max-height:calc(100dvh - 118px);overflow:auto;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);border:1px solid var(--dsw-alias-border-l2);border-radius:16px;padding:0 16px 14px;font-family:inherit;font-size:13px;line-height:1.55;box-shadow:0 8px 30px color-mix(in srgb,var(--dsw-alias-label-primary) 12%,transparent);overflow-wrap:anywhere}
    .dpx-q::backdrop{background:var(--dsw-alias-bg-mask-1)}
    .dpx-q header,.dpx-q .pair{display:flex;align-items:center;justify-content:space-between;gap:8px}
    .dpx-q header{position:sticky;top:0;background:inherit;padding-block:10px;z-index:1}.dpx-q header strong{flex:1;font-size:15px}
    .dpx-q small{display:block;color:var(--dsw-alias-label-secondary);font-size:12px}.dpx-q .warn{color:var(--dsw-alias-state-warn-primary)}
    .dpx-q article{border-top:1px solid var(--dsw-alias-border-l1);padding-block:12px}.dpx-q section{margin-top:8px}
    .dpx-q .track{height:5px;background:var(--dsw-alias-bg-layer-2);border-radius:4px;overflow:hidden;margin-block:5px}.dpx-q .track div{height:100%;border-radius:inherit;background:var(--dsw-alias-brand-primary)}
    .dpx-q b{font-variant-numeric:tabular-nums}
  `;
  function Quota({wide, t}) {
    const closeRef = React.useRef(null), ref = React.useRef(null), active = React.useRef(null);
    const [report, setReport] = React.useState(null);
    const [busy, setBusy] = React.useState(false);
    React.useEffect(() => () => active.current?.abort(), []);
    async function load() {
      if (active.current) return;
      const controller = active.current = new AbortController();
      setBusy(true);
      try {
        const result = await ctx.connection.rpc.call(channel, 'quota', {}, controller.signal);
        if (!controller.signal.aborted) setReport(result.ok ? result.value : {status: result.error.code === 'ownerOnly' ? 'owner' : 'connection'});
      } catch { if (!controller.signal.aborted) setReport({status:'connection'}); }
      finally { active.current = null; if (!controller.signal.aborted) setBusy(false); }
    }
    const date = stamp => new Date(stamp).toLocaleString(undefined, {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
    const pct = v => v.toLocaleString(undefined, {maximumFractionDigits: 2}) + '%';
    function renderWindow(w, i) {
      const stale = w.unread || (w.resetsAt && Date.parse(w.resetsAt) <= Date.now());
      const rem = stale || w.unlimited ? null : w.remaining;
      const label = stale ? t('expired') : w.unlimited ? t('unlimited') : rem != null ? t('remaining')+' '+pct(rem) : w.display || (w.used != null ? t('used')+' '+pct(w.used) : t('unknown'));
      return h('section', {key:i}, h('div',{className:'pair'}, h('span',null,w.name),h('b',null,label)),
        rem != null && h('div',{className:'track','aria-hidden':true}, h('div',{style:{width:rem+'%',background:rem<=10?'var(--dsw-alias-state-warn-primary)':undefined}})),
        w.resetsAt && h('small',null,t('reset')+' · '+date(w.resetsAt)));
    }
    function card(item,i) {
      return h('article',{key:i},h('div',{className:'pair'},h('strong',null,item.provider+' · '+(i+1)),h('span',null,item.plan||t(item.kind))),
        item.failed && h('small',{className:'warn'},t('failed')),
        item.balance && h('b',null,t('balance')+' '+item.balance),
        item.windows.map(renderWindow), !item.balance && !item.windows.length && h('small',null,t('unknown')),
        h('small',null,t('cached')+' · '+(item.asOf?date(item.asOf):t('unknown'))));
    }
    return h(React.Fragment,null,h('style',null,styles),
      h('button',{type:'button',className:'dpx-meter','data-inline':wide?'':undefined,...hintEvents,'aria-label':t('title'),'aria-haspopup':'dialog',onClick:()=>{ref.current.showModal();closeRef.current.focus({preventScroll:true});load();}},
        h('svg',{width:16,height:16,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.5,strokeLinecap:'round','aria-hidden':true},
          h('path',{d:'M3 18a10 10 0 1 1 18 0M12 14l5-6M5 11h1m6-6v1m6 5h1'}),h('circle',{cx:12,cy:14,r:1.4})),wide&&t('short'),hint(t('title'))),
      h('dialog',{className:'dpx-q',ref,'aria-label':t('title'),onClick:e=>{if(e.target!==ref.current)return;const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)ref.current.close();}},
        h('header',null,h('strong',null,t('title')),h('button',{type:'button',className:'dpx-refresh',disabled:busy,onClick:load},t('read')),h('button',{type:'button',ref:closeRef,className:'dpx-close','aria-label':t('close'),onClick:()=>ref.current.close()},h('svg',{width:16,height:16,viewBox:'0 0 16 16','aria-hidden':true},h('path',{d:'M3 3l10 10M13 3L3 13',stroke:'currentColor',strokeLinecap:'round'})))),
        h('div',{'aria-live':'polite'},busy ? t('loading') : report?.status==='ok' ? report.entries.map(card) : report && t(report.status)),
        report?.status==='ok' && h('small',null,t('footer'))));
  }
  ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({name:'sidebar.footer.action', id:ns, locale:ns, order:5},Quota));
}

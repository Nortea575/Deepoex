// Shared button feedback. The tooltip stays inside its trigger in React, but the
// browser's top layer keeps the bubble clear of the scrolling transcript.
const controlsCss = `
  .dpx-message-action,.dpx-meter,.dpx-q button,.dpx-delete-item,.deepoex-edit footer button,.dpx-delete footer button {
    box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:4px;
    padding:0;border:0;border-radius:8px;font:inherit;line-height:20px;color:var(--dsw-alias-label-primary);
    background:transparent;cursor:pointer;user-select:none;transition:background-color 120ms ease,color 120ms ease,opacity 120ms ease;
  }
  .dpx-message-action,.dpx-meter,.dpx-q button {flex:none;color:var(--dsw-alias-label-secondary);height:28px;min-width:28px;font-size:13px}
  .dpx-message-action svg,.dpx-meter svg,.dpx-q button svg,.dpx-delete-item svg {display:block;flex:none;pointer-events:none}
  .dpx-message-action,.dpx-q .dpx-close {width:28px}
  .dpx-meter {height:32px;min-width:32px;white-space:nowrap}
  .dpx-meter:not([data-inline]) {width:36px;height:36px}
  .dpx-q .dpx-refresh {padding:0 10px;font-size:12px;line-height:18px}
  .dpx-delete-item {justify-content:flex-start;width:100%;min-height:34px;padding:6px 8px;gap:6px;font-size:13px;text-align:left;color:var(--dsw-alias-state-error-primary)}
  .deepoex-edit footer button,.dpx-delete footer button {height:36px;padding:0 14px;font-size:14px;line-height:22px;border-radius:10px}
  .deepoex-edit footer button:first-child,.dpx-delete footer button:first-child {box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l3)}
  .deepoex-edit footer .primary {background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground)}
  .dpx-delete footer .danger {color:var(--dsw-alias-state-error-primary)}
  @media (hover:hover) {
    :is(.dpx-message-action,.dpx-meter,.dpx-q button,.deepoex-edit footer button,.dpx-delete footer button):enabled:hover {color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}
    .deepoex-edit footer button.primary:enabled:hover {color:var(--dsw-alias-label-primary-foreground);background:var(--dsw-alias-button-primary-hover)}
    .dpx-delete-item:hover,.dpx-delete footer button.danger:enabled:hover {background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary)}
  }
  :is(.dpx-message-action,.dpx-meter,.dpx-q button,.deepoex-edit footer button,.dpx-delete footer button):focus-visible {outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
  .dpx-delete-item:focus-visible {background:var(--dsw-alias-interactive-bg-hover-danger);outline:none}
  :is(.dpx-message-action,.dpx-meter,.dpx-q button,.deepoex-edit footer button,.dpx-delete footer button):enabled:active:not(.primary,.danger) {background:var(--dsw-alias-interactive-bg-active);transition:none}
  .deepoex-edit footer button.primary:enabled:active {background:var(--dsw-alias-button-primary-hover);opacity:.88}
  .dpx-delete-item:active,.dpx-delete footer button.danger:enabled:active {background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 22%,transparent)}
  .dpx-q button:disabled,.deepoex-edit footer button:disabled,.dpx-delete footer button:disabled {opacity:.4;cursor:not-allowed}
  .dpx-hint[popover] {position:fixed;inset:auto;margin:0;box-sizing:border-box;width:max-content;max-width:min(50vw,calc(100vw - 24px));padding:3px 7px;border:0;border-radius:6px;
    pointer-events:none;background:var(--dsw-alias-tooltip-bg);color:var(--dsw-alias-tooltip-label);font-family:inherit;font-size:13px;font-weight:400;line-height:20px;white-space:normal;overflow-wrap:anywhere}
  .dpx-hint:popover-open {animation:dpx-hint-in 150ms ease-in-out}
  @keyframes dpx-hint-in {from{opacity:0}}
  @media(prefers-reduced-motion:reduce){.dpx-hint:popover-open{animation:none}.dpx-message-action,.dpx-meter,.dpx-q button,.dpx-delete-item,.deepoex-edit footer button,.dpx-delete footer button{transition:none}}
`;
const hintCleanup = new WeakMap();
function mountHint(el) {
  if (el) return () => hintCleanup.get(el)?.abort();
}
function hint(label) {
  return h('span',{className:'dpx-hint',ref:mountHint,popover:'manual','aria-hidden':true},label);
}
function hideHint(e) {
  const bubble=e.currentTarget.lastElementChild;
  if (bubble?.matches('.dpx-hint:popover-open')) bubble.hidePopover();
}
function showHint(e) {
  const button=e.currentTarget, bubble=button.lastElementChild;
  if (e.pointerType==='touch'||button.disabled||!bubble?.showPopover||bubble.matches(':popover-open')) return;
  const box=button.getBoundingClientRect();
  bubble.showPopover();
  const {width,height}=bubble.getBoundingClientRect();
  bubble.style.left=Math.max(12,Math.min(innerWidth-width-12, box.left+(box.width-width)/2))+'px';
  bubble.style.top=(box.top>=height+20 ? box.top-height-8 : box.bottom+8)+'px';
  const ac=new AbortController();
  hintCleanup.set(bubble,ac);
  const done=()=>{ ac.abort(); if (bubble.matches(':popover-open')) bubble.hidePopover(); };
  bubble.addEventListener('beforetoggle',()=>ac.abort(),{once:true,signal:ac.signal});
  for(const ev of ['scroll','resize']) window.addEventListener(ev,done,{signal:ac.signal,capture:true});
  window.addEventListener('blur',done,{signal:ac.signal});
  window.addEventListener('keydown',key=>{if(key.key==='Escape'||key.key==='Enter'||key.key===' ')done()},{signal:ac.signal,capture:true});
}
const hintEvents={onPointerEnter:showHint,onPointerDown:hideHint,
  onFocus:e=>{if(e.currentTarget.matches(':focus-visible'))showHint(e)},
  onBlur:hideHint,onPointerLeave:e=>{if(!e.currentTarget.matches(':focus-visible'))hideHint(e)}};

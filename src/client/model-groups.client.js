function installModelGroups(ctx, config) {
  // Replaces only the composer's conversation.input.model seat. The model ids,
  // provider ids, routing and saved selection still come from the shared directory.
  const ns = panel + ':model-groups';
  const zh = {
    fallback: '请选择模型', loading: '正在加载模型…', selectAria: '请选择模型',
    aria: '模型：{model}', ariaEffort: '模型：{model}，推理等级：{effort}',
    menuAria: '模型与推理等级', model: '模型', effort: '推理等级', account: 'DeepSeek 账号', other: '其他',
    routeGroups: 'Magpie 路由组',
    settingLabel: '只读取 Magpie 路由组',
    settingSummary: '控制聊天输入框的模型菜单是否只列出 Magpie 路由组。',
    settingHint: '开启后，聊天输入框模型菜单只列出模型 ID 以 group/ 开头的 Magpie 路由组，不修改供应商配置，也不会自动切换当前模型。只影响 Deepoex 接管的聊天输入框模型菜单。',
    settingLocation: '在下方组件列表的 Deepoex 配置表单中，可以设置聊天输入框是否只读取 Magpie 路由组。',
    settingSave: '保存', settingSaving: '正在保存…', settingFailed: '保存失败，请重试。', settingUnavailable: '此配置当前不可编辑。',
    providerDefault: 'Default', refreshing: '正在刷新模型列表…', failed: '模型操作失败：{message}',
    inUse: '当前会话已被占用，可能是其他正在运行的 DSH 导致的（如其他 dsh web、桌面端），请退出其他正在运行的 DSH 后重试。',
    reload: '重新加载', groupFailed: '{name} 加载失败：{message}', back: '返回',
    search: '搜索模型…', clear: '清除搜索', noMatch: '没有匹配的模型。', noModels: '暂无可用模型', noEfforts: '当前模型未提供推理等级。',
    dismiss: '关闭提示',
  };
  const en = {
    fallback: 'Select model', loading: 'Loading models…', selectAria: 'Select model',
    aria: 'Model: {model}', ariaEffort: 'Model: {model}, effort: {effort}',
    menuAria: 'Model and reasoning effort', model: 'Model', effort: 'Effort', account: 'DeepSeek Account', other: 'Other',
    routeGroups: 'Magpie route groups',
    settingLabel: 'Read only Magpie route groups',
    settingSummary: 'Controls whether the composer model menu lists only Magpie route groups.',
    settingHint: 'When enabled, the composer model menu lists only Magpie route groups whose model IDs start with group/. Provider settings are not changed and the current model is never switched automatically. Only the composer model menu replaced by Deepoex is affected.',
    settingLocation: 'Open the Deepoex configuration form in the component list below to choose whether the composer reads only Magpie route groups.',
    settingSave: 'Save', settingSaving: 'Saving…', settingFailed: 'Could not save the setting. Try again.', settingUnavailable: 'This setting is not currently editable.',
    providerDefault: 'Default', refreshing: 'Refreshing model list…', failed: 'Model operation failed: {message}',
    inUse: 'This session is already in use, possibly by another running DSH instance (such as dsh web or the desktop app). Quit other running DSH instances and try again.',
    reload: 'Reload', groupFailed: '{name} failed to load: {message}', back: 'Back',
    search: 'Search models…', clear: 'Clear search', noMatch: 'No matching models.', noModels: 'No models available.', noEfforts: 'This model provides no reasoning effort levels.',
    dismiss: 'Dismiss',
  };
  const css = `
    .dpx-mg-root{position:relative;min-width:0}
    .dpx-mg-trigger{display:flex;align-items:center;gap:4px;min-width:0;max-width:360px;height:28px;padding:0 4px 0 8px;border:none;border-radius:var(--dsw-radius-sm);outline:none;background:transparent;color:var(--dsw-alias-label-secondary);font-family:inherit;font-size:13px;line-height:20px;font-weight:400;cursor:pointer}
    .dpx-mg-trigger:focus-visible:not([data-selection-focus]){box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}
    .dpx-mg-trigger:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}
    @media (hover:hover){.dpx-mg-trigger:enabled:hover{background:var(--dsw-alias-interactive-bg-hover)}}
    .dpx-mg-trigger-label{display:var(--dsh-composer-model-text-display,block);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .dpx-mg-trigger-effort{display:var(--dsh-composer-model-text-display,block);flex-shrink:1000;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-caption)}
    .dpx-mg-trigger-icon{display:var(--dsh-composer-model-icon-display,none);flex:0 0 auto}
    .dpx-mg-chevron{flex:0 0 auto;color:var(--dsw-alias-label-caption);transition:transform 120ms ease}
    .dpx-mg-chevron-open{transform:rotate(180deg)}
    .dpx-mg-trigger-error{position:absolute;right:0;bottom:calc(100% + 8px);z-index:1090;box-sizing:border-box;display:flex;align-items:flex-start;justify-content:space-between;gap:6px;width:max-content;max-width:min(340px,calc(100vw - 24px));padding:7px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);box-shadow:var(--dsw-elevation-prominent,0 0 0 1px var(--dsw-alias-border-l1));font-family:inherit;font-size:12px;line-height:17px;font-weight:400;text-align:start;white-space:normal;overflow-wrap:anywhere}
    .dpx-mg-trigger-error-text{flex:1 1 auto;min-width:0}
    .dpx-mg-error-close{flex:0 0 auto;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;margin:-1px -2px 0 0;padding:0;border:none;border-radius:50%;background:transparent;color:inherit;font-family:inherit;cursor:pointer}
    .dpx-mg-error-close:disabled{opacity:.4;cursor:not-allowed}
    .dpx-mg-error-close:focus-visible{outline:2px solid var(--dsw-alias-brand-primary,var(--dsw-alias-state-business-primary));outline-offset:1px}
    @media (hover:hover){.dpx-mg-error-close:enabled:hover{background:var(--dsw-alias-interactive-bg-hover)}}
    .dpx-mg-menu{box-sizing:border-box;position:fixed;left:12px;top:12px;z-index:1100;display:flex;flex-direction:column;width:min(380px,calc(100vw - 24px));max-width:calc(100vw - 24px);max-height:min(440px,calc(100dvh - 24px));padding:4px;overflow:hidden;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);box-shadow:var(--dsw-elevation-prominent,0 0 0 1px var(--dsw-alias-border-l1));font-family:inherit;font-size:13px;line-height:18px;text-align:start;white-space:normal;--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}
    .dpx-mg-menu button{font-family:inherit}
    .dpx-mg-menu :is(button,input):focus-visible{outline:2px solid var(--dsw-alias-brand-primary,var(--dsw-alias-state-business-primary));outline-offset:-2px}
    .dpx-mg-status,.dpx-mg-empty{padding:8px;color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
    .dpx-mg-error,.dpx-mg-warning{display:flex;align-items:flex-start;justify-content:space-between;gap:6px;margin-bottom:3px;padding:6px 7px;border-radius:var(--dsw-radius-md);font-size:11px;line-height:16px;overflow-wrap:anywhere}
    .dpx-mg-error{background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary)}
    .dpx-mg-warning{background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-state-warn-label)}
    .dpx-mg-retry{flex:0 0 auto;padding:0;border:none;background:transparent;color:inherit;font:inherit;font-weight:600;cursor:pointer}
    .dpx-mg-retry:disabled{opacity:.4;cursor:not-allowed}
    .dpx-mg-back{box-sizing:border-box;display:flex;align-items:center;gap:4px;flex-shrink:0;width:100%;min-height:30px;margin:0 0 2px;padding:2px 6px;border:none;border-radius:var(--dsw-radius-md);background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;text-align:left;cursor:pointer}
    .dpx-mg-back-icon{display:block;flex:0 0 auto}
    .dpx-mg-back-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    @media (hover:hover){.dpx-mg-back:enabled:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
    .dpx-mg-search-row{position:relative;flex-shrink:0;margin:2px 0 3px}
    .dpx-mg-search{box-sizing:border-box;width:100%;padding:6px 30px 6px 8px;border:1px solid transparent;border-radius:var(--dsw-radius-md);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px}
    .dpx-mg-search::placeholder{color:var(--dsw-alias-label-caption)}
    .dpx-mg-search:focus{outline:none;border-color:var(--dsw-alias-border-l1)}
    .dpx-mg-search-clear{position:absolute;top:50%;right:3px;transform:translateY(-50%);display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:none;border-radius:50%;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
    .dpx-mg-search-clear:disabled{opacity:.4;cursor:not-allowed}
    @media (hover:hover){.dpx-mg-search-clear:enabled:hover{background:var(--dsw-alias-interactive-bg-hover)}}
    .dpx-mg-groups{flex:1 1 auto;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain}
    .dpx-mg-provider{display:block}
    .dpx-mg-provider-head{position:sticky;top:0;z-index:2;padding:6px 8px 4px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;font-weight:500;user-select:none}
    .dpx-mg-option{box-sizing:border-box;display:flex;align-items:center;gap:6px;width:100%;min-height:40px;padding:5px 7px;border:none;border-radius:var(--dsw-radius-md);outline:none;background:transparent;color:inherit;text-align:left;cursor:pointer;scroll-margin-top:32px}
    .dpx-mg-option.dpx-mg-active:not(:disabled),.dpx-mg-option:focus-visible{background:var(--dsw-alias-interactive-bg-hover)}
    @media (hover:hover){.dpx-mg-option:enabled:hover{background:var(--dsw-alias-interactive-bg-hover)}}
    .dpx-mg-option:disabled{color:var(--dsw-alias-label-dimmed);cursor:default}
    .dpx-mg-option-copy{display:flex;flex:1;flex-direction:column;min-width:0;gap:1px}
    .dpx-mg-model-name{overflow:hidden;color:inherit;font-size:13px;line-height:18px;font-weight:400;text-overflow:ellipsis;white-space:nowrap}
    .dpx-mg-model-id{overflow:hidden;color:var(--dsw-alias-label-tertiary);font-family:ui-monospace,Consolas,monospace;font-size:10.5px;line-height:14px;text-overflow:ellipsis;white-space:nowrap}
    .dpx-mg-vendor-count{flex:0 0 auto;min-width:1.5em;text-align:right;color:var(--dsw-alias-label-tertiary);font-size:11px;font-variant-numeric:tabular-nums}
    .dpx-mg-check{display:grid;place-items:center;flex:0 0 14px;color:var(--dsw-alias-label-primary)}
    .dpx-mg-check-icon{display:block;flex:none}
    .dpx-mg-spinner{display:inline-block;width:12px;height:12px;flex:none;border-radius:50%;border:1.5px solid var(--dsw-alias-border-l3);border-top-color:var(--dsw-alias-label-secondary);animation:dpx-mg-spin 800ms linear infinite}
    .dpx-mg-trigger .dpx-mg-trigger-spinner{margin-inline:2px}
    @keyframes dpx-mg-spin{to{transform:rotate(360deg)}}
    .dpx-mg-cell{box-sizing:border-box;display:flex;align-items:center;gap:6px;width:100%;height:34px;padding:0 8px;border:none;border-radius:var(--dsw-radius-md);background:transparent;color:var(--dsw-alias-label-primary);font-family:inherit;font-size:13px;line-height:20px;cursor:pointer;text-align:left;outline:none}
    .dpx-mg-cell:focus-visible{background:var(--dsw-alias-interactive-bg-hover)}
    @media (hover:hover){.dpx-mg-cell:hover{background:var(--dsw-alias-interactive-bg-hover)}}
    .dpx-mg-cell-label{flex:0 0 auto;white-space:nowrap}
    .dpx-mg-cell-value{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right;color:var(--dsw-alias-label-tertiary)}
    .dpx-mg-cell-chevron{display:block;flex:0 0 auto;color:var(--dsw-alias-label-tertiary)}
    .dpx-rg-config{display:flex;flex-direction:column;gap:10px;color:var(--dsw-alias-label-primary);font-size:14px;line-height:22px}
    .dpx-rg-toggle{display:flex;align-items:flex-start;gap:10px;cursor:pointer}
    .dpx-rg-toggle input{flex:none;width:16px;height:16px;margin:3px 0 0;accent-color:var(--dsw-alias-brand-primary)}
    .dpx-rg-toggle input:disabled{cursor:default}
    .dpx-rg-config-hint{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
    .dpx-rg-config-actions{display:flex;align-items:center;gap:10px}
    .dpx-rg-save{gap:8px;height:32px;padding:0 14px;border:1px solid var(--dsw-alias-border-l3);border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;cursor:pointer}
    .dpx-rg-save:disabled{opacity:.45;cursor:default}
    .dpx-rg-save:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
    .dpx-rg-config-status{margin:0;color:var(--dsw-alias-label-secondary);font-size:13px}
    .dpx-rg-config-error{margin:0;color:var(--dsw-alias-state-error-primary);font-size:13px}
    @media (prefers-reduced-motion:reduce){.dpx-mg-chevron{transition:none}.dpx-mg-spinner{animation:none}}
  `;
  ctx.effect(() => ctx.locale.register(ns, { zh, en }));

  // The DSH Config form owns this field. Its top-level volatile schema is
  // synced to the browser as get/subscribe, so a toggle takes effect in place.
  const routeGroupsSetting = config?.onlyReadMagpieRouteGroups;
  const subscribeRouteGroupsOnly = routeGroupsSetting
    ? listener => routeGroupsSetting.subscribe(listener)
    : () => () => {};
  const readRouteGroupsOnly = () => routeGroupsSetting?.get() === true;

  function RouteGroupsSetting({ view, form, t }) {
    const hintId = React.useId();
    const [draft, setDraft] = React.useState();
    const [saving, setSaving] = React.useState(false);
    const [failed, setFailed] = React.useState(false);
    if (view === 'summary') return t('settingSummary');
    const accepted = form?.state.value?.onlyReadMagpieRouteGroups === true;
    const writable = form?.state.status === 'ready' && form.state.writable === true;
    async function save(event) {
      event.preventDefault();
      if (!writable || saving || !draft || draft.value === accepted) return;
      setSaving(true);
      setFailed(false);
      try {
        setFailed(!(await form.mutate([{
          op: 'set', path: ['onlyReadMagpieRouteGroups'], value: draft.value,
        }], draft.revision)));
      } catch {
        setFailed(true);
      } finally {
        setDraft(undefined);
        setSaving(false);
      }
    }
    const checked = draft?.value ?? accepted;
    return h('form', { className: 'dpx-rg-config', onSubmit: save, 'aria-busy': saving || undefined },
      h('style', null, css),
      h('label', { className: 'dpx-rg-toggle' },
        h('input', {
          type: 'checkbox', role: 'switch', 'aria-describedby': hintId, checked,
          disabled: !writable || saving,
          onChange: event => {
            setDraft({ value: event.target.checked, revision: form.state.revision });
            setFailed(false);
          },
        }),
        h('span', null, t('settingLabel'))),
      h('p', { id: hintId, className: 'dpx-rg-config-hint' }, t('settingHint')),
      h('div', { className: 'dpx-rg-config-actions' },
        writable
          ? h('button', {
            type: 'submit', className: 'dpx-rg-save',
            disabled: saving || !draft || draft.value === accepted,
          }, saving ? t('settingSaving') : t('settingSave'))
          : h('p', { className: 'dpx-rg-config-status', role: 'status' }, t('settingUnavailable')),
        failed && h('p', { className: 'dpx-rg-config-error', role: 'alert' }, t('settingFailed'))));
  }

  function RouteGroupsSettingLocation({ t }) {
    return h(React.Fragment, null, h('style', null, css),
      h('p', { className: 'dpx-rg-config-hint' }, t('settingLocation')));
  }

  function modelGroupsIcon(className, path, size, width) {
    return h('svg', { className, width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: width, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: path }));
  }

  function selectable(address) {
    return address == null || address.mode === 'continuable';
  }

  let modelDirectories;

  function ModelGroupsSeat({ sessionId, locked, t, useDocumentPortal }) {
    const Portal = useDocumentPortal();
    const directory = modelDirectories.directoryFor(sessionId);
    const subscribe = React.useCallback(fn => directory.store.subscribe(fn), [directory]);
    const read = React.useCallback(() => directory.store.getSnapshot(), [directory]);
    const state = React.useSyncExternalStore(subscribe, read, read);
    const routeGroupsOnly = React.useSyncExternalStore(
      subscribeRouteGroupsOnly, readRouteGroupsOnly, readRouteGroupsOnly);

    const [open, setOpen] = React.useState(false);
    const [pane, setPane] = React.useState('root');
    const [query, setQuery] = React.useState('');
    const [highlighted, setHighlighted] = React.useState(null);
    const [selectionFocus, setSelectionFocus] = React.useState(false);
    const [selectError, setSelectError] = React.useState(null);
    const [selectedVendor, setSelectedVendor] = React.useState(null);
    const rootRef = React.useRef(null);
    const triggerRef = React.useRef(null);
    const menuRef = React.useRef(null);
    const searchRef = React.useRef(null);
    const rowRefs = React.useRef([]);
    const modelCellRef = React.useRef(null);
    const effortCellRef = React.useRef(null);
    const rootFocusRef = React.useRef(null);
    const vendorReturnRef = React.useRef(null);
    const lastActionRef = React.useRef('load');
    const rawId = React.useId();
    const baseId = 'dpx-mg-' + rawId.replace(/[^\w-]/g, '');
    const menuId = baseId + '-menu';
    const listId = baseId + '-models';

    React.useEffect(() => {
      if (!routeGroupsOnly || pane !== 'vendor') return;
      setSelectedVendor(null);
      setHighlighted(null);
      setQuery('');
      setPane('model');
    }, [routeGroupsOnly, pane]);

    const groups = state.groups;
    const routeChoices = routeGroupsOnly ? routeGroupChoices(groups, '') : [];
    const totalChoices = routeGroupsOnly
      ? routeChoices.length
      : groups.reduce((sum, group) => sum + group.models.length, 0);
    const showSearch = totalChoices > 4;
    const effectiveQuery = showSearch ? query : '';
    const fullGrouped = buildGroupedProviders(groups, '');
    const filtered = buildGroupedProviders(groups, effectiveQuery);
    const matchedRouteChoices = routeGroupsOnly ? routeGroupChoices(groups, effectiveQuery) : [];
    const routeList = routeGroupsOnly && (pane === 'model' || pane === 'vendor');

    let currentChoice;
    if (state.current !== null) {
      const group = groups.find(candidate => candidate.id === state.current.provider);
      const model = group?.models.find(candidate => candidate.id === state.current.model);
      if (group !== undefined && model !== undefined) currentChoice = { group, model };
    }

    let vendorView = null;
    if (!routeGroupsOnly && pane === 'vendor' && selectedVendor !== null) {
      const fullProvider = fullGrouped.find(provider => provider.id === selectedVendor.providerId);
      const fullBucket = fullProvider?.vendors.find(vendor => vendor.other === selectedVendor.other && vendor.id === selectedVendor.vendorId);
      const allModels = fullBucket === undefined ? [] : fullBucket.models;
      vendorView = {
        providerId: selectedVendor.providerId,
        providerName: fullProvider === undefined ? selectedVendor.providerName : fullProvider.name,
        label: fullBucket === undefined
          ? (selectedVendor.other ? t('other') : selectedVendor.label)
          : (fullBucket.other ? t('other') : fullBucket.label),
        hasBucket: fullBucket !== undefined,
        total: allModels.length,
        models: allModels.filter(model => matchesModel(model, effectiveQuery)),
      };
    }

    const groupRows = [];
    for (const provider of filtered) {
      if (provider.grouped) {
        for (const vendor of provider.vendors) groupRows.push({ kind: 'vendor', provider, vendor });
      } else {
        for (const model of provider.models) groupRows.push({ kind: 'model', provider, model });
      }
    }
    const vendorRows = [];
    if (vendorView !== null) {
      for (const model of vendorView.models) vendorRows.push({ kind: 'model', provider: { id: vendorView.providerId }, model });
    }
    const routeRows = matchedRouteChoices.map(choice => ({
      kind: 'model', provider: { id: choice.providerId }, model: choice.model,
    }));
    const rows = routeList ? routeRows : pane === 'vendor' ? vendorRows : pane === 'model' ? groupRows : [];

    let defaultRowIndex = 0;
    if (state.current !== null) {
      if (routeList) {
        const at = routeRows.findIndex(row => row.provider.id === state.current.provider && row.model.id === state.current.model);
        if (at >= 0) defaultRowIndex = at;
      } else if (pane === 'model') {
        const at = groupRows.findIndex(row => row.kind === 'vendor'
          ? row.provider.id === state.current.provider && row.vendor.models.some(model => model.id === state.current.model)
          : row.provider.id === state.current.provider && row.model.id === state.current.model);
        if (at >= 0) defaultRowIndex = at;
      } else if (pane === 'vendor') {
        const at = vendorRows.findIndex(row => row.provider.id === state.current.provider && row.model.id === state.current.model);
        if (at >= 0) defaultRowIndex = at;
      }
    }
    const activeRowIndex = rows.length === 0 ? -1
      : Math.min(highlighted ?? Math.max(0, defaultRowIndex), rows.length - 1);

    const reasoning = currentChoice?.model.reasoning;
    const effectiveEffort = state.current?.reasoningEffort ?? reasoning?.defaultEffort;
    const needsDefaultChoice = reasoning !== undefined && reasoning.defaultEffort === undefined;
    const hidesOff = currentChoice !== undefined
      && (currentChoice.group.id === 'deepseek-account' || currentChoice.group.id === 'deepseek-official');
    const effortChoices = [];
    if (reasoning !== undefined) {
      if (needsDefaultChoice) effortChoices.push({ key: 'provider-default', effort: undefined, label: t('providerDefault') });
      for (const level of reasoning.efforts) {
        if (hidesOff && level.id === 'off' && level.id !== reasoning.defaultEffort) continue;
        effortChoices.push({ key: 'effort:' + level.id, effort: level.id, label: level.name });
      }
    }
    const effortLabel = currentChoice === undefined ? undefined
      : reasoning === undefined ? state.retainedEffort
        : effectiveEffort === undefined ? t('providerDefault')
          : reasoning.efforts.find(level => level.id === effectiveEffort)?.name ?? effectiveEffort;

    const pending = state.pending;
    const busy = pending !== null;
    const disabled = !!locked || busy;
    const waiting = currentChoice === undefined && state.status === 'loading';
    const modelLabel = waiting ? t('loading') : currentChoice === undefined ? t('fallback') : currentChoice.model.name;
    const triggerLabel = effortLabel === undefined ? modelLabel : `${modelLabel} · ${effortLabel}`;
    const triggerAria = waiting ? t('loading') : currentChoice === undefined ? t('selectAria')
      : effortLabel === undefined ? t('aria', { model: modelLabel }) : t('ariaEffort', { model: modelLabel, effort: effortLabel });
    const checkIcon = modelGroupsIcon('dpx-mg-check-icon', 'm5 12 4.5 4.5L19 7', 14, 1.8);
    const spinner = h('span', { className: 'dpx-mg-spinner', 'aria-hidden': true });

    function placeMenu() {
      const el = menuRef.current;
      const anchor = triggerRef.current;
      if (el === null || anchor === null) return;
      const margin = 12;
      const gap = 8;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const box = anchor.getBoundingClientRect();
      const width = Math.min(380, vw - margin * 2);
      el.style.width = width + 'px';
      el.style.maxHeight = Math.min(440, vh - margin * 2) + 'px';
      const height = el.getBoundingClientRect().height;
      el.style.left = Math.max(margin, Math.min(box.right - width, vw - margin - width)) + 'px';
      let top = box.top - gap - height;
      if (top < margin) top = box.bottom + gap;
      el.style.top = Math.max(margin, Math.min(top, vh - margin - height)) + 'px';
    }

    function reload() {
      lastActionRef.current = 'load';
      directory.load().catch(() => {});
    }

    function show() {
      setSelectionFocus(false);
      triggerRef.current?.focus();
      setQuery('');
      setHighlighted(null);
      setSelectedVendor(null);
      rootFocusRef.current = null;
      vendorReturnRef.current = null;
      setPane(currentChoice === undefined ? 'model' : 'root');
      setOpen(true);
      reload();
    }

    function close(restoreFocus = false) {
      setOpen(false);
      setPane('root');
      setQuery('');
      setHighlighted(null);
      setSelectedVendor(null);
      rootFocusRef.current = null;
      vendorReturnRef.current = null;
      if (restoreFocus) queueMicrotask(() => triggerRef.current?.focus());
    }

    function drill(next) {
      setQuery('');
      setHighlighted(null);
      setSelectedVendor(null);
      setPane(next);
    }

    function backToRoot(from) {
      rootFocusRef.current = from;
      setHighlighted(null);
      setSelectedVendor(null);
      setPane('root');
    }

    function enterVendor(provider, vendor) {
      setSelectedVendor({ providerId: provider.id, vendorId: vendor.id, other: vendor.other, providerName: provider.name, label: vendor.label });
      setHighlighted(null);
      setPane('vendor');
    }

    function backToGroups() {
      if (pane !== 'vendor') return;
      vendorReturnRef.current = selectedVendor;
      setSelectedVendor(null);
      setHighlighted(null);
      setPane('model');
    }

    function focusCheckedOrFirst() {
      const menu = menuRef.current;
      if (menu === null) return;
      const checked = menu.querySelector('[role="menuitemradio"][aria-checked="true"]:not([disabled])');
      const first = menu.querySelector('button[role="menuitemradio"]:not([disabled]), button[role="menuitem"]:not([disabled])');
      (checked ?? first ?? triggerRef.current)?.focus();
    }

    function moveFocus(offset) {
      const items = Array.from(menuRef.current?.querySelectorAll(
        'button[role="menuitem"]:not([disabled]), button[role="menuitemradio"]:not([disabled])') ?? []);
      if (items.length === 0) return;
      const active = items.indexOf(document.activeElement);
      const next = active === -1 ? (offset > 0 ? 0 : items.length - 1) : (active + offset + items.length) % items.length;
      items[next].focus();
    }

    function submit(selection) {
      lastActionRef.current = 'select';
      setSelectError(null);
      setSelectionFocus(true);
      triggerRef.current?.focus();
      directory.select(selection).then(result => {
        if (result.ok) {
          closeAfterSelection();
          return;
        }
        const { code, message } = result.error;
        setSelectError(code === 'session/writer-held' ? t('inUse') : t('failed', { message: `${code}: ${message}` }));
      }, error => {
        setSelectError(t('failed', { message: error instanceof Error ? error.message : String(error) }));
      });
    }

    function closeAfterSelection() {
      setSelectionFocus(true);
      close(true);
    }

    function chooseModel(providerId, model) {
      if (state.current?.provider === providerId && state.current.model === model.id) {
        setSelectError(null);
        closeAfterSelection();
        return;
      }
      submit({
        provider: providerId,
        model: model.id,
        ...(model.reasoning?.defaultEffort === undefined ? {} : { reasoningEffort: model.reasoning.defaultEffort }),
      });
    }

    function chooseEffort(effort) {
      if (state.current === null) return;
      if (effectiveEffort === effort) {
        setSelectError(null);
        closeAfterSelection();
        return;
      }
      submit({
        provider: state.current.provider,
        model: state.current.model,
        ...(effort === undefined ? {} : { reasoningEffort: effort }),
      });
    }

    function activateRow(row) {
      if (disabled || row === undefined) return;
      if (row.kind === 'vendor') enterVendor(row.provider, row.vendor);
      else chooseModel(row.provider.id, row.model);
    }

    function onRootKeyDown(event) {
      if (event.nativeEvent?.isComposing || !open) return;
      const listPane = pane === 'model' || pane === 'vendor';
      if (event.key === 'Escape') {
        event.preventDefault();
        if (pane === 'vendor') backToGroups();
        else if (pane !== 'root' && currentChoice !== undefined) backToRoot(pane);
        else close(true);
        return;
      }
      if (listPane && showSearch && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        event.preventDefault();
        if (!disabled && rows.length > 0) {
          const direction = event.key === 'ArrowDown' ? 1 : -1;
          setHighlighted((activeRowIndex + direction + rows.length) % rows.length);
          searchRef.current?.focus();
        }
        return;
      }
      if (listPane && showSearch && event.target === searchRef.current
        && (event.key === 'Enter' || (event.key === 'Tab' && !event.shiftKey))) {
        if (event.key === 'Tab' && rows.length === 0) return;
        event.preventDefault();
        if (!disabled && activeRowIndex >= 0) activateRow(rows[activeRowIndex]);
        return;
      }
      if (event.key === 'Tab') {
        if (event.shiftKey) {
          event.preventDefault();
          if (pane === 'vendor') backToGroups();
          else if (pane !== 'root' && currentChoice !== undefined) backToRoot(pane);
          else close(true);
          return;
        }
        const focused = menuRef.current?.querySelector('button[role="menuitem"]:focus, button[role="menuitemradio"]:focus');
        if (focused != null && !focused.disabled) {
          event.preventDefault();
          focused.click();
          return;
        }
        if (document.activeElement !== triggerRef.current) return;
        event.preventDefault();
        if (listPane && showSearch) {
          setHighlighted(null);
          searchRef.current?.focus();
          return;
        }
        focusCheckedOrFirst();
        return;
      }
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        moveFocus(event.key === 'ArrowDown' ? 1 : -1);
      }
    }

    function onRootBlur(event) {
      if (rootRef.current?.contains(event.relatedTarget) === true) return;
      if (menuRef.current?.contains(event.relatedTarget) === true) return;
      close();
    }

    function onRootMouseDown(event) {
      const target = event.target;
      if (target.closest?.('button') != null) {
        event.preventDefault();
        return;
      }
      if (menuRef.current?.contains(target) === true
        && target.closest?.('a[href], input, select, textarea, [role="button"], [contenteditable], [tabindex]') === null) {
        event.preventDefault();
      }
    }

    React.useLayoutEffect(() => {
      if (open) placeMenu();
    });

    React.useLayoutEffect(() => {
      if (!open || activeRowIndex < 0 || (pane !== 'model' && pane !== 'vendor')) return;
      rowRefs.current[activeRowIndex]?.scrollIntoView({ block: 'nearest' });
    }, [open, pane, activeRowIndex]);

    React.useEffect(() => {
      if (!open) return;
      if (pane === 'root') {
        const target = rootFocusRef.current;
        rootFocusRef.current = null;
        if (target !== null) {
          const cell = target === 'model' ? modelCellRef.current : effortCellRef.current;
          (cell ?? triggerRef.current)?.focus();
        }
        return;
      }
      if (pane === 'model') {
        const returned = vendorReturnRef.current;
        vendorReturnRef.current = null;
        if (returned !== null) {
          const index = groupRows.findIndex(row => row.kind === 'vendor'
            && row.provider.id === returned.providerId && row.vendor.id === returned.vendorId && row.vendor.other === returned.other);
          if (showSearch) {
            searchRef.current?.focus();
            if (index >= 0) setHighlighted(index);
            return;
          }
          if (index >= 0) rowRefs.current[index]?.focus();
          else focusCheckedOrFirst();
          return;
        }
        if (showSearch) {
          searchRef.current?.focus();
          return;
        }
        focusCheckedOrFirst();
        return;
      }
      if (pane === 'vendor') {
        if (showSearch) searchRef.current?.focus();
        else focusCheckedOrFirst();
        return;
      }
      focusCheckedOrFirst();
    }, [open, pane, showSearch]);

    React.useEffect(() => {
      if (!open) return;
      const closeOutside = event => {
        if (rootRef.current?.contains(event.target) === true) return;
        if (menuRef.current?.contains(event.target) === true) return;
        close();
      };
      const reposition = () => placeMenu();
      document.addEventListener('pointerdown', closeOutside);
      document.addEventListener('mousedown', closeOutside);
      window.addEventListener('resize', reposition);
      window.addEventListener('scroll', reposition, true);
      return () => {
        document.removeEventListener('pointerdown', closeOutside);
        document.removeEventListener('mousedown', closeOutside);
        window.removeEventListener('resize', reposition);
        window.removeEventListener('scroll', reposition, true);
      };
    }, [open]);

    const renderModelRow = (providerId, model, index) => {
      const selected = state.current?.provider === providerId && state.current.model === model.id;
      const pendingThis = pending !== null && pending.provider === providerId && pending.model === model.id;
      const active = showSearch && index === activeRowIndex;
      return h('button', {
        key: providerId + '/' + model.id,
        id: `${baseId}-row-${index}`,
        ref: el => { rowRefs.current[index] = el; },
        type: 'button', role: 'menuitemradio', 'aria-checked': selected,
        className: 'dpx-mg-option' + (selected ? ' dpx-mg-selected' : '') + (active ? ' dpx-mg-active' : ''),
        'data-highlighted': active ? '' : undefined,
        tabIndex: showSearch ? -1 : 0,
        title: model.name + ' · ' + model.id,
        disabled,
        onMouseMove: showSearch && !disabled && !active ? () => setHighlighted(index) : undefined,
        onFocus: showSearch ? () => setHighlighted(index) : undefined,
        onClick: () => chooseModel(providerId, model),
      },
        h('span', { className: 'dpx-mg-option-copy' },
          h('span', { className: 'dpx-mg-model-name' }, model.name),
          h('span', { className: 'dpx-mg-model-id' }, model.id)),
        h('span', { className: 'dpx-mg-check' }, pendingThis ? spinner : selected ? checkIcon : null));
    };

    const renderVendorRow = (provider, vendor, index) => {
      const active = showSearch && index === activeRowIndex;
      const label = vendor.other ? t('other') : vendor.label;
      return h('button', {
        key: 'vendor:' + provider.id + ':' + (vendor.other ? 'other' : vendor.id),
        id: `${baseId}-row-${index}`,
        ref: el => { rowRefs.current[index] = el; },
        type: 'button', role: 'menuitem', 'aria-haspopup': 'menu',
        className: 'dpx-mg-option dpx-mg-vendor-entry' + (active ? ' dpx-mg-active' : ''),
        'data-highlighted': active ? '' : undefined,
        tabIndex: showSearch ? -1 : 0,
        disabled,
        onMouseMove: showSearch && !disabled && !active ? () => setHighlighted(index) : undefined,
        onFocus: showSearch ? () => setHighlighted(index) : undefined,
        onClick: () => enterVendor(provider, vendor),
      },
        h('span', { className: 'dpx-mg-option-copy' }, h('span', { className: 'dpx-mg-model-name' }, label)),
        h('span', { className: 'dpx-mg-vendor-count' }, String(vendor.count)),
        modelGroupsIcon('dpx-mg-cell-chevron', 'm9 6 6 6-6 6', 12, 1.7));
    };

    let nextRow = 0;
    const providerNodes = filtered.map((provider, providerIndex) => {
      const name = provider.id === 'deepseek-account' ? t('account') : provider.name;
      const headingId = `${baseId}-provider-${providerIndex}`;
      const children = [h('div', { key: 'heading', id: headingId, className: 'dpx-mg-provider-head' }, name)];
      if (provider.grouped) {
        for (const vendor of provider.vendors) children.push(renderVendorRow(provider, vendor, nextRow++));
      } else {
        for (const model of provider.models) children.push(renderModelRow(provider.id, model, nextRow++));
      }
      return h('div', { key: provider.id, role: 'group', 'aria-labelledby': headingId, className: 'dpx-mg-provider' }, children);
    });

    let routeGroupNodes = [];
    if (routeList && matchedRouteChoices.length > 0) {
      const headingId = `${baseId}-route-groups`;
      const children = [h('div', { key: 'heading', id: headingId, className: 'dpx-mg-provider-head' }, t('routeGroups'))];
      for (let index = 0; index < matchedRouteChoices.length; index++) {
        const choice = matchedRouteChoices[index];
        children.push(renderModelRow(choice.providerId, choice.model, index));
      }
      routeGroupNodes = [h('div', {
        key: 'route-groups', role: 'group', 'aria-labelledby': headingId, className: 'dpx-mg-provider dpx-mg-route-groups',
      }, children)];
    }

    const vendorNodes = [];
    if (vendorView !== null) {
      for (let index = 0; index < vendorRows.length; index++) {
        const row = vendorRows[index];
        vendorNodes.push(renderModelRow(row.provider.id, row.model, index));
      }
    }

    const vendorLabel = vendorView === null ? '' : vendorView.label;
    const backBar = vendorView === null ? null : h('button', {
      key: 'back', type: 'button', className: 'dpx-mg-back',
      title: t('back'), 'aria-label': `${t('back')} ${vendorView.providerName} / ${vendorLabel}`,
      onClick: backToGroups,
    },
      modelGroupsIcon('dpx-mg-back-icon', 'm15 6-6 6 6 6', 12, 1.7),
      h('span', { className: 'dpx-mg-back-text' }, `${vendorView.providerName} / ${vendorLabel}`));

    const searchRow = showSearch ? h('div', { key: 'search', className: 'dpx-mg-search-row' },
      h('input', {
        ref: searchRef, type: 'text', role: 'searchbox', className: 'dpx-mg-search',
        'aria-label': t('search'), 'aria-controls': listId,
        'aria-activedescendant': activeRowIndex < 0 ? undefined : `${baseId}-row-${activeRowIndex}`,
        placeholder: t('search'), value: query, readOnly: disabled, autoComplete: 'off', spellCheck: false,
        onChange: event => { setQuery(event.target.value); setHighlighted(0); },
      }),
      query !== '' && h('button', {
        type: 'button', className: 'dpx-mg-search-clear', 'aria-label': t('clear'), disabled,
        onClick: () => { setQuery(''); setHighlighted(0); searchRef.current?.focus(); },
      }, modelGroupsIcon('dpx-mg-search-clear-icon', 'M6 6l12 12M18 6 6 18', 12, 1.6))) : null;

    const loadError = state.error !== null && lastActionRef.current === 'load' && selectError === null ? h('div', { key: 'load-error', className: 'dpx-mg-error', role: 'alert' },
      h('span', null, t('failed', { message: state.error })),
      h('button', { type: 'button', className: 'dpx-mg-retry', disabled, onClick: reload }, t('reload'))) : null;

    const selectionError = selectError !== null ? h('div', { key: 'select-error', className: 'dpx-mg-error', role: 'alert' }, h('span', null, selectError)) : null;

    const failureNodes = state.failures.map(failure => h('div', { key: 'failure:' + failure.id, className: 'dpx-mg-warning', role: 'status' },
      h('span', null, t('groupFailed', { name: failure.id === 'deepseek-account' ? t('account') : failure.name, message: failure.message })),
      h('button', { type: 'button', className: 'dpx-mg-retry', disabled, onClick: reload }, t('reload'))));

    const body = [];
    let menuRole;
    let menuLabel;
    if (pane === 'root') {
      menuRole = 'menu';
      menuLabel = t('menuAria');
      body.push(h('button', {
        key: 'model-cell', ref: modelCellRef, type: 'button', role: 'menuitem', className: 'dpx-mg-cell',
        onClick: () => drill('model'),
      },
        h('span', { className: 'dpx-mg-cell-label' }, t('model')),
        h('span', { className: 'dpx-mg-cell-value' }, currentChoice === undefined ? modelLabel : currentChoice.model.name),
        modelGroupsIcon('dpx-mg-cell-chevron', 'm9 6 6 6-6 6', 12, 1.7)));
      if (reasoning !== undefined) {
        body.push(h('button', {
          key: 'effort-cell', ref: effortCellRef, type: 'button', role: 'menuitem', className: 'dpx-mg-cell',
          onClick: () => drill('effort'),
        },
          h('span', { className: 'dpx-mg-cell-label' }, t('effort')),
          h('span', { className: 'dpx-mg-cell-value' }, effortLabel),
          modelGroupsIcon('dpx-mg-cell-chevron', 'm9 6 6 6-6 6', 12, 1.7)));
      }
      if (selectionError !== null) body.push(selectionError);
    } else if (pane === 'model' || pane === 'vendor') {
      if (backBar !== null) body.push(backBar);
      if (searchRow !== null) body.push(searchRow);
      if (state.status === 'loading') body.push(h('div', { key: 'loading', className: 'dpx-mg-status', role: 'status' }, t('refreshing')));
      if (loadError !== null) body.push(loadError);
      if (selectionError !== null) body.push(selectionError);
      body.push(...failureNodes);
      if (routeList) {
        body.push(h('div', {
          key: 'models', id: listId, role: 'menu', 'aria-label': t('routeGroups'),
          className: 'dpx-mg-groups', hidden: routeRows.length === 0,
        }, routeGroupNodes));
        if (state.status === 'ready' && routeRows.length === 0) {
          body.push(h('div', { key: 'empty', className: 'dpx-mg-empty', role: 'status' }, t(totalChoices === 0 ? 'noModels' : 'noMatch')));
        }
      } else if (pane === 'model') {
        body.push(h('div', {
          key: 'models', id: listId, role: 'menu', 'aria-label': t('model'),
          className: 'dpx-mg-groups', hidden: groupRows.length === 0,
        }, providerNodes));
        if (state.status === 'ready' && filtered.length === 0) {
          body.push(h('div', { key: 'empty', className: 'dpx-mg-empty', role: 'status' }, t(totalChoices === 0 ? 'noModels' : 'noMatch')));
        }
      } else {
        body.push(h('div', {
          key: 'models', id: listId, role: 'menu', 'aria-label': vendorLabel,
          className: 'dpx-mg-groups', hidden: vendorRows.length === 0,
        }, vendorNodes));
        if (state.status === 'ready' && vendorRows.length === 0) {
          const noMatch = vendorView !== null && vendorView.hasBucket && vendorView.total > 0;
          body.push(h('div', { key: 'empty', className: 'dpx-mg-empty', role: 'status' }, t(noMatch ? 'noMatch' : 'noModels')));
        }
      }
    } else {
      menuRole = 'menu';
      menuLabel = t('effort');
      if (loadError !== null) body.push(loadError);
      if (selectionError !== null) body.push(selectionError);
      body.push(h('div', { key: 'efforts', className: 'dpx-mg-groups' },
        effortChoices.length === 0
          ? h('div', { className: 'dpx-mg-empty' }, t('noEfforts'))
          : effortChoices.map(level => {
            const checked = effectiveEffort === level.effort;
            const pendingThis = pending !== null && state.current !== null
              && pending.provider === state.current.provider && pending.model === state.current.model
              && pending.reasoningEffort === level.effort;
            return h('button', {
              key: level.key, type: 'button', role: 'menuitemradio', 'aria-checked': checked,
              className: 'dpx-mg-option' + (checked ? ' dpx-mg-selected' : ''), disabled,
              onClick: () => chooseEffort(level.effort),
            },
              h('span', { className: 'dpx-mg-option-copy' }, h('span', { className: 'dpx-mg-model-name' }, level.label)),
              h('span', { className: 'dpx-mg-check' }, pendingThis ? spinner : checked ? checkIcon : null));
          })));
    }

    const menu = h('div', {
      ref: menuRef, id: menuId, className: 'dpx-mg-menu', role: menuRole, 'aria-label': menuLabel,
      'aria-busy': state.status === 'loading' || busy ? true : undefined,
    }, body);

    return h(React.Fragment, null,
      h('style', null, css),
      h('div', {
        ref: rootRef, className: 'dpx-mg-root', onKeyDown: onRootKeyDown, onBlur: onRootBlur, onMouseDown: onRootMouseDown,
      },
        h('button', {
          ref: triggerRef, type: 'button', className: 'dpx-mg-trigger',
          'aria-label': triggerAria, 'aria-haspopup': 'menu', 'aria-expanded': open,
          'aria-controls': open ? menuId : undefined, 'aria-busy': busy ? true : undefined,
          title: triggerLabel, 'data-selection-focus': selectionFocus ? '' : undefined,
          disabled: !!locked,
          onClick: () => { if (open) close(true); else show(); },
          onBlur: () => setSelectionFocus(false),
        },
          modelGroupsIcon('dpx-mg-trigger-icon', 'M12 3 20 7.5v9L12 21l-8-4.5v-9ZM12 3v18M4 7.5l8 4.5 8-4.5', 16, 1.5),
          h('span', { className: 'dpx-mg-trigger-label' }, modelLabel),
          effortLabel !== undefined && h('span', { className: 'dpx-mg-trigger-effort' }, effortLabel),
          busy ? h('span', { className: 'dpx-mg-spinner dpx-mg-trigger-spinner', 'aria-hidden': true })
            : modelGroupsIcon('dpx-mg-chevron' + (open ? ' dpx-mg-chevron-open' : ''), 'm6 9 6 6 6-6', 12, 1.7)),
        !open && selectError !== null && h('div', { className: 'dpx-mg-trigger-error', role: 'alert' },
          h('span', { className: 'dpx-mg-trigger-error-text' }, selectError),
          h('button', {
            type: 'button', className: 'dpx-mg-error-close', 'aria-label': t('dismiss'), title: t('dismiss'),
            onClick: () => setSelectError(null),
          }, modelGroupsIcon('dpx-mg-error-close-icon', 'M6 6l12 12M18 6 6 18', 12, 1.6))),
        open && h(Portal, null, menu)));
  }

  function ModelGroupsSeatSlot(props) {
    if (!selectable(ctx.sessions.subagentAddress(props.sessionId))) return null;
    return h(ModelGroupsSeat, { ...props, key: props.sessionId });
  }

  ctx.slots.inject('plugins.row.config', () => ctx.slots.register({
    name: 'plugins.row.config', key: '@deepoex/desktop#' + panel, locale: ns,
  }, RouteGroupsSetting));
  const forms = ctx.get('configForms');
  if (forms) ctx.effect(() => forms.whileServed([panel], () =>
    ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
      name: 'plugins.bundle.config', key: '@deepoex/desktop', locale: ns,
    }, RouteGroupsSettingLocation))));

  ctx.inject(['modelDirectories'], scope => {
    modelDirectories = scope.modelDirectories;
    scope.slots.inject('conversation.input.model', () => scope.slots.register({
      name: 'conversation.input.model',
      priority: -1,
      locale: ns,
    }, ModelGroupsSeatSlot));
  });
}

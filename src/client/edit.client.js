    function installEdit(ctx) {
      const style = `
        dialog.deepoex-edit {margin:auto;box-sizing:border-box;width:min(520px,92vw);max-height:86vh;overflow:auto;border:0;padding:22px;border-radius:18px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-size:14px;line-height:1.5;text-align:start;white-space:normal;visibility:visible;pointer-events:auto}
        .deepoex-edit::backdrop {background:var(--dsw-alias-bg-mask-1)}
        .deepoex-edit strong {font-size:17px}
        .deepoex-edit p {margin:10px 0 16px;overflow-wrap:anywhere;color:var(--dsw-alias-label-secondary)}
        .deepoex-edit textarea {box-sizing:border-box;width:100%;padding:12px;resize:vertical;max-height:45vh;border-radius:10px;font:inherit;background:transparent;color:inherit;border:1px solid var(--dsw-alias-border-l3)}
        .deepoex-edit footer {display:flex;justify-content:flex-end;gap:8px;margin-top:16px}
      `;
      const slot = 'conversation.chat.user-actions';
      const id = 'deepoex:edit';
      ctx.effect(() => ctx.locale.register(id, {
        zh: {
          edit: '编辑并重新生成', retry: '重新生成', cancel: '取消', close: '关闭', open: '查看新分支',
          text: '消息内容', send: '在新分支发送', busy: '正在创建分支并发送…',
          note: '保留此消息之前的对话，在新分支中发送。原会话不变，工作区文件不会回滚。',
          missing: '找不到这条原始消息，请重新打开会话。', mixed: '仅支持纯文本消息。含有附件或其他内容的消息无法自动重发。',
          queued: '新分支已有待处理消息，未发送。请先检查队列。', failed: '创建分支失败。',
          partial: '新分支已创建，请打开核对发送状态，避免重复提交。', locked: '正在处理另一条消息。'
        },
        en: {
          edit: 'Edit and regenerate', retry: 'Regenerate', cancel: 'Cancel', close: 'Close', open: 'Open branch',
          text: 'Message', send: 'Send in new branch', busy: 'Creating branch and sending…',
          note: 'Send in a new branch with the conversation before this message. The original stays intact. Workspace files are not rolled back.',
          missing: 'Original message not found. Reopen the session.', mixed: 'Only text messages can be resent. Attachments and other content cannot be replayed automatically.',
          queued: 'The branch has pending messages. Nothing was sent. Check the queue first.', failed: 'Could not create the branch.',
          partial: 'Branch created. Check delivery there before sending again.', locked: 'Another message is being processed.'
        }
      }));
      let pending = false;
      function Actions({ sessionId, messageId, t }) {
        const [form, setForm] = React.useState(null);
        const [busy, setBusy] = React.useState(false);
        const submitted = React.useRef(false);
        const dialog = React.useRef(null);
        React.useLayoutEffect(() => {
          const el = dialog.current;
          if (!el) return;
          el.showModal();
          return () => el.close();
        }, [!!form]);
        function launch(mode) {
          submitted.current = false;
          const entries = ctx.sessions.binding(sessionId)?.eventSource.getSnapshot().entries ?? [];
          const event = entries.findLast(({ event: e }) => e.type === 'user/message' && e.surfaceOp === 'append' && e.data.id === messageId && e.data.source?.kind === 'user')?.event;
          if (!event || event.seq < 1) return setForm({ mode, error: t('missing') });
          const parts = event.data.content;
          if (!parts.length || parts.some(part => part.type !== 'text')) return setForm({ mode, error: t('mixed') });
          // Fork is inclusive. Cut after the inbox claim, before the original user/message.
          setForm({ mode, sessionId, atSeq: event.seq - 1, text: parts.map(part => part.text).join('') });
        }
        async function send() {
          if (submitted.current || !form.text.trim()) return;
          if (pending) return setForm({ ...form, error: t('locked') });
          pending = true;
          submitted.current = true;
          setBusy(true);
          let child;
          try {
            child = await ctx.uiWorkspace.forkSession(form.sessionId, created => { child = created; }, { atSeq: form.atSeq, allowMigration: false });
            await ctx.sessions.using(child, { source: 'controllerOperation' }, async ({ binding: { session } }) => {
              const inbox = session.projections.faceOf('inbox').getSnapshot();
              if (inbox && (inbox['next-turn'].length || inbox['next-step'].length)) throw new Error(t('queued'));
              const text = form.text;
              const { requestId } = session.beginSubmission({ text, mode: 'queue', attachments: [] });
              const result = await session.prompt([{ type: 'text', text }], 'queue', undefined, requestId);
              if (!result.ok) throw new Error(result.error.message);
            });
            ctx.uiWorkspace.openSession(child);
            setForm(null);
          } catch (error) {
            setForm({ ...form, child, error: `${t(child ? 'partial' : 'failed')} ${error.message}` });
          } finally {
            pending = false;
            setBusy(false);
          }
        }
        const close = () => { if (!busy) setForm(null); };
        const action = (mode, path) => h('button', { type: 'button', ...hintEvents, 'aria-haspopup':'dialog', 'aria-label': t(mode), onClick: () => launch(mode), className: 'dpx-message-action' },
          h('svg', { viewBox: '0 0 24 24', width: 16, height: 16, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }, h('path', { d: path })),hint(t(mode)));
        return h(React.Fragment, null, action('edit', 'M13 5H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-6 M9 15l1-4 9-9 3 3-9 9z'),
          action('retry', 'M20 9a8.5 8.5 0 1 0 .1 6M20 4v5h-5'),
          form && h('dialog', { ref: dialog, className: 'deepoex-edit', 'aria-label': t(form.mode), onCancel: e => { e.preventDefault(); close(); },
            onClick: e => e.stopPropagation(), onKeyDown: e => e.stopPropagation() },
            h('style', null, style), h('strong', null, t(form.mode)),
            form.error ? h('p', { role: 'alert' }, form.error) : h('p', null, t('note')),
            form.text != null && h('textarea', { 'aria-label': t('text'), rows: 7, value: form.text, readOnly: !!form.error || busy || form.mode === 'retry',
              onChange: e => setForm({ ...form, text: e.target.value }) }),
            h('footer', null, h('button', { type: 'button', disabled: busy, onClick: close }, t(form.error ? 'close' : 'cancel')),
              form.child && h('button', { type: 'button', className: 'primary', onClick: () => { ctx.uiWorkspace.openSession(form.child); close(); } }, t('open')),
              !form.error && h('button', { type: 'button', className: 'primary', disabled: busy || !form.text.trim(), onClick: send }, t(busy ? 'busy' : 'send')))));
      }
      ctx.slots.inject(slot, () => ctx.slots.register({ name: slot, id, locale: id, order: 30 },
        props => h(Actions, { ...props, key: JSON.stringify([props.sessionId, props.messageId]) })));
    }

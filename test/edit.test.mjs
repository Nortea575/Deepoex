import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync(new URL('../src/client/controls.client.js', import.meta.url), 'utf8') + '\n' + readFileSync(new URL('../src/client/edit.client.js', import.meta.url), 'utf8');
function fixture({ fail, mixed, lang = 'en' } = {}) {
  let i, component, locale;
  const states = [], calls = [];
  const h = (type, props, ...children) => ({ type, ...props, children });
  const React = { Fragment: 'fragment', useLayoutEffect() {}, useState(value) {
    const k = i++; if (!(k in states)) states[k] = value;
    return [states[k], next => { states[k] = next; }];
  }, useRef(initial) { return states[i++] ??= { current: initial }; } };
  const install = runInNewContext(source + '\ninstallEdit', { React, h });
  const entries = [ { event: { type: 'step/start', seq: 7 } }, { event: { type: 'user/message', seq: 8, surfaceOp: 'append',
    data: { id: 'm', source: { kind: 'user' }, content: [{ type: 'text', text: 'original' },
      mixed ? { type: 'image' } : { type: 'text', text: '!' }] } } }, { event: { type: 'assistant/message', seq: 9 } } ];
  install({ effect: f => f(), locale: { register: (_, translations) => { locale = translations[lang]; } },
    slots: { inject(slot, f) { assert.equal(slot, 'conversation.chat.user-actions'); return f(); },
      register(opts, action) { assert.equal(opts.locale, 'deepoex:edit'); component = action; } },
    sessions: { binding: id => { assert.equal(id, 'source'); return { eventSource: { getSnapshot: () => ({ entries }) } }; },
      async using(id, options, work) { assert.equal(id, 'child'); assert.equal(options.source, 'controllerOperation');
        await work({ binding: { session: {
          projections: { faceOf: () => ({ getSnapshot: () => ({ 'next-turn': fail === 'queue' ? [1] : [], 'next-step': [] }) }) },
          beginSubmission({ text }) { calls.push(['echo', text]); return { requestId: 'uuid' }; },
          async prompt(parts, mode, signal, requestId) { calls.push(['send', parts[0].text, mode, requestId]);
            return fail === 'prompt' ? { ok: false, error: { message: 'rejected' } } : { ok: true }; }
        } } });
      } },
    uiWorkspace: { async forkSession(id, created, options) {
      calls.push(['fork', id, options.atSeq, options.allowMigration]);
      if (fail === 'fork') throw Error('denied');
      created('child'); if (fail === 'rename') throw Error('rename failed'); return 'child';
    }, openSession: id => calls.push(['open', id]) } });
  const row = component({ sessionId: 'source', messageId: 'm', t: key => locale[key] });
  function render() { i = 0; return row.type(row).children; }
  return { calls, launch: index => render()[index].onClick(), modal: () => {
    const el = render()[2]; if (!el) return null;
    return { title: el['aria-label'], alert: el.children[2], children: [el.children[3] || el.children[2]], footer: el.children[4], onClose: () => el.onCancel({ preventDefault() {} }) };
  } };
}
test('Edit only after confirmation; preserve prefix and send exactly once', async () => {
  const { calls, launch, modal } = fixture({ lang: 'zh' }); launch(0);
  assert.equal(modal().title, '编辑并重新生成'); assert.equal(modal().children[0].value, 'original!');
  modal().children[0].onChange({ target: { value: '   ' } }); assert.ok(modal().footer.children[2].disabled);
  modal().children[0].onChange({ target: { value: 'changed' } }); assert.deepEqual(calls, []);
  const send = modal().footer.children[2].onClick; await Promise.all([send(), send()]); await send();
  assert.deepEqual(calls, [['fork', 'source', 7, false], ['echo', 'changed'], ['send', 'changed', 'queue', 'uuid'], ['open', 'child']]);
  assert.equal(modal(), null);
});
test('Read-only regenerate; cancellation is a no-op', async () => {
  const { calls, launch, modal } = fixture(); launch(1); assert.equal(modal().title, 'Regenerate');
  assert.ok(modal().children[0].readOnly); modal().onClose(); assert.deepEqual(calls, []);
  launch(1); await modal().footer.children[2].onClick(); assert.equal(calls[2][1], 'original!');
});
test('Never silently discard attachments', () => {
  const { calls, launch, modal } = fixture({ mixed: true }); launch(1);
  assert.equal(modal().children[0].role, 'alert'); assert.equal(modal().footer.children[2], false); assert.deepEqual(calls, []);
});
for (const fail of ['fork', 'rename', 'queue', 'prompt']) test(`Handle ${fail} without retry or source submission`, async () => {
  const { calls, launch, modal } = fixture({ fail }); launch(1); await modal().footer.children[2].onClick();
  assert.equal(modal().alert.role, 'alert'); assert.equal(modal().footer.children[2], false);
  assert.equal(modal().children[0].value,'original!');
  assert.deepEqual(calls.map(call => call[0]), fail === 'prompt' ? ['fork', 'echo', 'send'] : ['fork']);
  if (fail !== 'fork') { modal().footer.children[1].onClick(); assert.deepEqual(calls.at(-1), ['open', 'child']); }
});

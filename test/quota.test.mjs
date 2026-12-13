import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { readMagpieQuota } from '../src/host/quota.host.js';

test('loopback cache only, no forwarding, no identity fields', async t => {
  const requests = [];
  let status = 200;
  const time = '2026-12-12T15:00:00Z';
  const card = { provider: 'codex', kind: 'subscription', windows: [], user: 'omit', pin: 'omit', alias: 'omit' };
  let body = JSON.stringify({ object: 'list', data: [
    { ...card, readAt: time, windows: [{ name: '5 hours', used: 38, remaining: 62, resetsAt: time }] },
    { ...card, readError: 'omit', windows: [
      { used: 0, remaining: 100, notReadSince: time },
      { used: 0, remaining: 100, unlimited: true },
      { used: 0, remaining: 100, text: true, display: '2/3' },
      { used: 0, remaining: 100, balance: 0, unit: 'points' },
    ] },
    { ...card, provider: 'example', kind: 'balance', balance: '$0.00' },
  ] });
  const server = createServer((req, res) => {
    requests.push([req.method, req.url, req.headers.authorization, req.headers.cookie]);
    if (status === 302) res.setHeader('Location', '/must-not-follow');
    res.writeHead(status); res.end(body);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());
  const port = server.address().port;
  const result = await readMagpieQuota(port);
  assert.equal(result.status, 'ok');
  assert.equal(JSON.stringify(result).includes('omit'), false);
  const [first, second, wallet] = result.entries;
  assert.equal(first.asOf, new Date(time).toISOString());
  assert.equal(first.windows[0].remaining, 62);
  assert.equal(first.windows[0].resetsAt, first.asOf);
  assert.equal(second.failed, true);
  assert.ok(second.windows.every(w => w.used === null && w.remaining === null));
  assert.deepEqual(second.windows.map(w => w.display), [null, null, '2/3', '0 points']);
  assert.equal(wallet.balance, '$0.00');
  for (const [code, payload, expected] of [
    [200, '{"object":"list","data":[]}', 'empty'], [200, 'bad', 'invalid'],
    [200, '{"object":"list","data":[null]}', 'invalid'], [403, 'omit', 'denied'], [302, '', 'invalid'],
  ]) {
    status = code; body = payload;
    assert.deepEqual(await readMagpieQuota(port), { status: expected, entries: [] });
  }
  assert.equal(requests.length, 6);
  for (const row of requests) assert.deepEqual(row, ['GET', '/v1/magpie/quotas?kept=1&holds=0', undefined, undefined]);
});

test('rejects non-port inputs before networking', async () => {
  for (const port of ['localhost', 0, 65536, null, 3.5]) assert.equal((await readMagpieQuota(port)).status, 'invalid');
});

import { get } from 'node:http';

const empty = status => ({ status, entries: [] });
const text = value => typeof value === 'string' && !/[\x00-\x1f@]/.test(value) && value.trim() && value.length <= 120 ? value.trim() : null;
const timestamp = value => text(value) && Number.isFinite(Date.parse(value)) ? new Date(value).toISOString() : null;
const percent = value => Number.isFinite(value) && value >= 0 && value <= 100 ? value : null;

function windowReading(w) {
  const unread = !!w.notReadSince;
  const unlimited = w.unlimited === true;
  // After a reset, Magpie uses 0/100 for routing, not as a measurement.
  const measured = !unread && !unlimited && !w.text && w.balance == null;
  const wallet = Number.isFinite(w.balance) ? [w.balance, text(w.unit)].filter(v => v !== null).join(' ') : null;
  return {
    name: text(w.name), unlimited, unread,
    used: measured ? percent(w.used) : null,
    remaining: measured ? percent(w.remaining) : null,
    resetsAt: timestamp(w.resetsAt),
    display: unread ? null : text(w.balanceText) ?? wallet ?? text(w.display),
  };
}

function report(payload) {
  if (payload?.object !== 'list' || !Array.isArray(payload.data)) return empty('invalid');
  const entries = [];
  for (const item of payload.data) {
    if (!text(item?.provider) || !['plan', 'balance', 'subscription'].includes(item.kind) ||
        !Array.isArray(item.windows) || item.windows.some(w => !w || typeof w !== 'object' || Array.isArray(w))) return empty('invalid');
    // No account identifiers, aliases, error messages or action payloads cross RPC.
    entries.push({
      provider: text(item.provider), kind: item.kind, plan: text(item.plan),
      balance: text(item.balance), asOf: timestamp(item.readAt) ?? timestamp(item.asOf),
      failed: !!(item.error || item.readError), windows: item.windows.map(windowReading),
    });
  }
  return { status: entries.length ? 'ok' : 'empty', entries };
}

// User-triggered only. kept=1 reads Magpie’s cache; holds=0 skips usage history.
export async function readMagpieQuota(port = 3425) {
  if (!Number.isInteger(port) || port < 1 || port > 65535) return empty('invalid');
  return new Promise(resolve => {
    const signal = AbortSignal.timeout(3000);
    const request = get({
      hostname: '127.0.0.1', port, agent: false, signal,
      path: '/v1/magpie/quotas?kept=1&holds=0',
    }, response => {
      response.on('error', () => resolve(empty(signal.aborted ? 'timeout' : 'offline')));
      if (response.statusCode !== 200) {
        resolve(empty([401, 403].includes(response.statusCode) ? 'denied' : 'invalid'));
        response.destroy();
        return;
      }
      let body = '';
      response.setEncoding('utf8');
      response.on('data', chunk => {
        body += chunk;
        if (body.length > 2_000_000) {
          resolve(empty('invalid'));
          response.destroy();
        }
      });
      response.on('end', () => {
        let payload;
        try { payload = JSON.parse(body); } catch { resolve(empty('invalid')); return; }
        resolve(report(payload));
      });
    });
    request.on('error', () => resolve(empty(signal.aborted ? 'timeout' : 'offline')));
  });
}

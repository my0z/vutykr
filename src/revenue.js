// 쿠팡 파트너스 수익 보고서를 하루 한 번 받아 D1(vutykr-db)의 rev 표에 쌓는다 — 워커에 이미 있는 쿠팡 키를 그대로 쓴다
import { sign } from './engine.js';
const BASE = '/v2/providers/affiliate_open_api/apis/openapi/v1/reports/';
const ymd = t => new Date(t + 9 * 36e5).toISOString().slice(0, 10).replace(/-/g, '');
export async function pullRevenue(env) {
  const db = env.DB;
  if (!db || !env.COUPANG_ACCESS_KEY || !env.COUPANG_SECRET_KEY) return 'no key';
  await db.prepare('CREATE TABLE IF NOT EXISTS rev (kind TEXT, day TEXT, sub TEXT, n REAL, raw TEXT, at INTEGER, PRIMARY KEY (kind, day, sub))').run();
  const last = await db.prepare("SELECT MAX(at) t FROM rev WHERE kind='_run'").first().catch(() => null);
  if (last && last.t && Date.now() - last.t < 20 * 36e5) return 'fresh';
  const q = `startDate=${ymd(Date.now() - 30 * 864e5)}&endDate=${ymd(Date.now() - 864e5)}`;
  const out = {}, stmts = [];
  const from = q.match(/startDate=(\d+)/)[1];
  for (const kind of ['clicks', 'orders', 'cancels', 'commission']) {
    try {
      const r = await fetch(`https://api-gateway.coupang.com${BASE}${kind}?${q}`, { headers: { Authorization: await sign('GET', BASE + kind, q, env) } });
      const j = await r.json().catch(() => ({}));
      const rows = Array.isArray(j.data) ? j.data : [];
      out[kind] = r.status + ' ' + (j.rCode || '') + ' ' + rows.length;
      stmts.push(db.prepare("INSERT OR REPLACE INTO rev VALUES (?, '_last', '', ?, ?, ?)").bind(kind, rows.length, JSON.stringify(j).slice(0, 4000), Date.now()));
      if (r.ok && rows.length) stmts.push(db.prepare("DELETE FROM rev WHERE kind = ? AND day >= ? AND day NOT IN ('', '_last')").bind(kind, from)); // 같은 날 상세가 덮어써지던 옛 행을 지우고 새로 쌓는다
      let ri = 0;
      for (const x of rows) {
        const day = String(x.date || x.orderDate || x.day || ''), sub0 = String(x.subId || x.trackingCode || ''), sub = kind === 'commission' ? sub0 : sub0 + '#' + (ri++); // 클릭과 주문 상세는 번호를 붙여 같은 날 행이 하나로 합쳐지지 않게 한다
        const n = Number(x.commission ?? x.click ?? x.clickCount ?? x.orderCount ?? x.quantity ?? x.gmv ?? 0) || 0;
        stmts.push(db.prepare('INSERT OR REPLACE INTO rev VALUES (?, ?, ?, ?, ?, ?)').bind(kind, day, sub, n, JSON.stringify(x).slice(0, 1000), Date.now()));
      }
    } catch (e) { out[kind] = 'err ' + e.message; }
  }
  stmts.push(db.prepare("INSERT OR REPLACE INTO rev VALUES ('_run', '', '', 0, ?, ?)").bind(JSON.stringify(out), Date.now()));
  for (let i = 0; i < stmts.length; i += 400) await db.batch(stmts.slice(i, i + 400)); // 클릭 상세가 많아도 잘리지 않게 나눠서 쓴다 (마지막 묶음에 _run 이 들어 있다)
  return out;
}

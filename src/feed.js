// 메인 페이지 한 줄 알림: 누가 어떤 상품을 즐겨찾기에 담았는지 · 무엇을 공유했는지 (D1 feed 표 · 자유 글은 받지 않고 아이디와 상품 번호만 저장)
const ID_RE = /^[a-z0-9가-힣_-]{2,16}$/;
const json = (o, s = 200, c = 'no-store') => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': c } });
const sha = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 16);
async function init(db) {
  await db.prepare('CREATE TABLE IF NOT EXISTS feed (id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER, t TEXT, u TEXT, p TEXT, ih TEXT)').run();
}
const MISS = /no such table/i;

export async function feedApi(req, env, getProducts) {
  if (!env.DB) return json({ items: [] });
  try { return await run(req, env, getProducts); } catch (e) { if (!MISS.test(String(e && e.message))) return json({ ok: false }, 500); await init(env.DB); try { return await run(req, env, getProducts); } catch (e2) { return json({ ok: false }, 500); } }
}

async function run(req, env, getProducts) {
  if (req.method === 'GET') {
    const rows = (await env.DB.prepare('SELECT ts, t, u, p FROM feed WHERE ts > ? ORDER BY id DESC LIMIT 10').bind(Date.now() - 3 * 864e5).all()).results || [];
    const d = await getProducts(env).catch(() => null), by = new Map(((d && d.products) || []).map(p => [String(p.id), p]));
    const items = rows.map(r => { const p = r.p ? by.get(r.p) : null; return { ts: r.ts, t: r.t, u: r.u || '', p: r.p || '', name: p ? String(p.name).slice(0, 40) : '' }; }).filter(x => x.t === 'l' || x.name);
    return json({ items }, 200, 'public,max-age=20');
  }
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const b = await req.json().catch(() => ({}));
  const t = String(b.t || ''), u = String(b.u || '').trim().toLowerCase(), p = String(b.p || '');
  if (!['f', 's', 'l'].includes(t) || (u && !ID_RE.test(u)) || (p && !/^\d{1,20}$/.test(p))) return json({ ok: false }, 400);
  if (t === 'l' ? !u : !p) return json({ ok: false }, 400);
  if (p) { const d = await getProducts(env).catch(() => null); if (!d || !(d.products || []).some(x => String(x.id) === p)) return json({ ok: false }, 400); }
  const ih = await sha((req.headers.get('cf-connecting-ip') || '') + '|feed'), now = Date.now();
  const recent = await env.DB.prepare('SELECT 1 x FROM feed WHERE ih = ? AND ts > ? LIMIT 1').bind(ih, now - 4000).first();
  const same = await env.DB.prepare('SELECT 1 x FROM feed WHERE t = ? AND u = ? AND p = ? AND ts > ? LIMIT 1').bind(t, u, p, now - 600000).first();
  if (recent || same) return json({ ok: true, skip: 1 });
  await env.DB.prepare('INSERT INTO feed (ts, t, u, p, ih) VALUES (?, ?, ?, ?, ?)').bind(now, t, u, p, ih).run();
  if (Math.random() < 0.02) await env.DB.prepare('DELETE FROM feed WHERE ts < ?').bind(now - 30 * 864e5).run().catch(() => {});
  return json({ ok: true });
}

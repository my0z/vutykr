// 사이트 즐겨찾기 저장소: 아이디마다 최대 10개를 6일 동안만 기억하고 오래된 것부터 지운다 (KV 키 fav:<아이디>)
const DAY = 864e5, TTL = 6 * DAY, MAX = 10;
const ID_RE = /^[a-z0-9가-힣_-]{2,16}$/;
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const clean = items => (Array.isArray(items) ? items : [])
  .map(x => ({ id: String((x && x.id) ?? ''), at: Math.min(Number(x && x.at) || 0, Date.now()) }))
  .filter(x => /^\d{1,20}$/.test(x.id) && Date.now() - x.at < TTL)
  .filter((x, i, a) => a.findIndex(y => y.id === x.id) === i)
  .sort((a, b) => b.at - a.at).slice(0, MAX);

export async function favApi(req, env, url) {
  const m = url.pathname.match(/^\/api\/fav\/([^/]+)$/);
  if (!m || !env.DATA) return null;
  let id = '';
  try { id = decodeURIComponent(m[1]).trim().toLowerCase(); } catch (e) {}
  if (!ID_RE.test(id)) return json({ error: '아이디는 한글 영문 숫자 - _ 만 2~16자로 써 주세요' }, 400);
  const key = 'fav:' + id;
  let rec = null;
  try { rec = JSON.parse((await env.DATA.get(key)) || 'null'); } catch (e) {}
  if (req.method === 'GET') return json({ id, items: rec ? clean(rec.items) : [], max: MAX, days: 6 });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const b = await req.json().catch(() => ({}));
  const token = String(b.token || '');
  if (token.length < 8 || token.length > 64) return json({ error: 'token' }, 400);
  if (rec && rec.token && rec.token !== token && clean(rec.items).length) return json({ error: '이미 다른 분이 쓰는 아이디예요' }, 403);
  const items = clean(b.items);
  if (!items.length) { await env.DATA.delete(key); return json({ id, items: [] }); }
  await env.DATA.put(key, JSON.stringify({ token, items }), { expirationTtl: Math.ceil(TTL / 1000) });
  return json({ id, items });
}

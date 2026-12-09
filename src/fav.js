// 사이트 즐겨찾기 저장소: 아이디마다 최대 10개를 6일 동안만 기억하고 오래된 것부터 지운다 (KV 키 fav:<아이디>)
const DAY = 864e5, TTL = 6 * DAY, MAX = 10;
const ID_RE = /^[a-z0-9가-힣_-]{2,16}$/;
const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const clean = items => (Array.isArray(items) ? items : [])
  .map(x => ({ id: String((x && x.id) ?? ''), at: Math.min(Number(x && x.at) || 0, Date.now()), pr: Math.max(0, Math.min(Math.round(Number(x && x.pr) || 0), 1e9)) })) // pr: 담을 때 가격 (가격 변동 표시용)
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

// 공유 주소 /f/<아이디>: 카카오톡 같은 미리보기 로봇에게 제목과 썸네일을 보여 주고 사람은 즐겨찾기 화면으로 보낸다
export async function favShare(env, SITE, id, products) {
  let n = 0, img = '', rec = null;
  id = String(id || '').trim().toLowerCase();
  const ok = ID_RE.test(id);
  if (ok && env.DATA) { try { rec = JSON.parse((await env.DATA.get('fav:' + id)) || 'null'); } catch (e) {} }
  const items = rec ? clean(rec.items) : [];
  const byId = new Map((products || []).map(p => [String(p.id), p]));
  const list = items.map(x => byId.get(x.id)).filter(Boolean);
  n = list.length; img = (list.find(p => p.image) || {}).image || '';
  const esc = v => String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const title = ok && n ? `${id}님의 즐겨찾기 ${n}개 | ${SITE.name}` : `${SITE.name} 즐겨찾기`;
  const desc = n ? list.slice(0, 3).map(p => p.name).join(' · ').slice(0, 110) : (SITE.title || SITE.name);
  const dest = ok ? '/#/fav/' + encodeURIComponent(id) : '/';
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)}</title><meta property="og:type" content="website"><meta property="og:site_name" content="${esc(SITE.name)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">${img ? `<meta property="og:image" content="${esc(img)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(img)}">` : ''}<meta http-equiv="refresh" content="0;url=${esc(dest)}"></head><body><p><a href="${esc(dest)}">즐겨찾기 보러 가기</a></p><script>location.replace(${JSON.stringify(dest)})</script></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'public,max-age=60', 'x-robots-tag': 'noindex' } });
}

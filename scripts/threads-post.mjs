// 작업: 2026-12-31 (UTC) · 사이트 블로그 가이드 글을 스레드(Threads)에 돌아가며 올린다
// 필요: THREADS_TOKEN (스레드 장기 토큰) · CLOUDFLARE_API_TOKEN (올린 글 기록용 KV) · 선택: COUNT(올릴 개수 기본 1) DRY(1 이면 올리지 않고 글만 보여 줌) ONLY(사이트 id)
import { SITES } from '../sites/index.js';

const TOKEN = process.env.THREADS_TOKEN, CF = process.env.CLOUDFLARE_API_TOKEN;
const ACCT = process.env.CLOUDFLARE_ACCOUNT_ID || '709dcc6af36c8ee7b6d3d99e7a9fe422', NS = process.env.KV_NAMESPACE_ID || '8bdd6ff58a6248e0b310bf0d2e5235c6';
const COUNT = Number(process.env.COUNT || 1), DRY = !!process.env.DRY, ONLY = process.env.ONLY || '';
if (!TOKEN || !CF) { console.log('THREADS_TOKEN 또는 CLOUDFLARE_API_TOKEN 없음'); process.exit(1); }
// 효능을 말하기 쉬운 건강과 화장품 사이트는 뺀다
const SKIP = new Set(['vuty', 'mogun', 'mohyo']);
const kvUrl = k => `https://api.cloudflare.com/client/v4/accounts/${ACCT}/storage/kv/namespaces/${NS}/values/${encodeURIComponent(k)}`;
const kvGet = async k => { const r = await fetch(kvUrl(k), { headers: { authorization: `Bearer ${CF}` } }); return r.ok ? r.text() : null; };
const kvPut = async (k, v) => { const r = await fetch(kvUrl(k), { method: 'PUT', headers: { authorization: `Bearer ${CF}` }, body: v }); if (!r.ok) throw new Error('KV 쓰기 ' + r.status); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const UA = { 'user-agent': 'vutykr-threads/1.0' };
const clean = s => String(s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/[,，]/g, ' ').replace(/\s+/g, ' ').trim();

let log = []; try { log = JSON.parse((await kvGet('threads:posted')) || '[]'); } catch (e) {}
const done = new Set(log.map(x => x.u));
const lastAt = id => Math.max(0, ...log.filter(x => x.s === id).map(x => x.t));

async function candidates(id) {
  const host = SITES[id].host.replace(/\/$/, '');
  const html = await (await fetch(host + '/blog', { headers: UA })).text();
  const paths = [...new Set([...html.matchAll(/href="(\/blog\/(?!p-)[a-z0-9-]+)"/g)].map(m => m[1]))];
  return paths.map(p => ({ host, p, u: host + p })).filter(x => !done.has(x.u));
}
async function compose(c) {
  const html = await (await fetch(c.u, { headers: UA })).text();
  const title = clean((html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/) || [])[1]?.replace(/<[^>]*>/g, ' ') || (html.match(/<title>([^<]*)/) || [])[1]?.split('|')[0]);
  const desc = clean((html.match(/<meta name="description" content="([^"]*)"/) || [])[1]);
  if (!title || !desc) return null;
  const short = desc.length > 200 ? desc.slice(0, 197).replace(/\s\S*$/, '') + '…' : desc;
  return `${title}\n${short}\n${c.u.replace(/^https?:\/\//, '')}`;
}

// 상품 글: 사진과 상품 이름과 가격과 쿠팡 링크(우리 사이트 이동 주소) 3번과 쿠팡 파트너스 고지 문구
const won = n => n >= 10000 ? (Math.round(n / 1000) / 10) + '만원' : n + '원';
const DISCLOSE = '이 포스팅은 쿠팡 파트너스 활동의 일환으로 수수료를 받습니다';
async function productCandidates(id) {
  const host = SITES[id].host.replace(/\/$/, '');
  const rs = await fetch(host + '/api/products', { headers: UA }); if (!rs.ok || !/json/.test(rs.headers.get('content-type') || '')) throw new Error('상품 목록 ' + rs.status);
  const list = await rs.json();
  return (Array.isArray(list) ? list : (list.products || [])).filter(x => x.url && x.image && x.name && x.price > 0 && !done.has(host + x.url)).map(x => ({ ...x, host, u: host + x.url }));
}
function composeProduct(x) {
  const name = clean(x.name).slice(0, 80).trim(), link = x.u;
  const cat = x.category ? clean(x.category) : '';
  const main = `${name}\n${cat ? cat + ' 분야 인기 상품입니다\n' : ''}쿠팡 판매가 ${won(x.price)}\n구매 전에 상품 구성과 크기를 확인하세요\n\n상품 링크는 댓글에 있습니다`;
  const reply = `쿠팡에서 확인하기\n${link}\n${link}\n${link}\n\n${DISCLOSE}`;
  return { text: main, reply, image: x.image };
}
async function post(text, image, replyTo) {
  const H = { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/x-www-form-urlencoded' };
  const a = await fetch('https://graph.threads.net/v1.0/me/threads', { method: 'POST', headers: H, body: new URLSearchParams({ ...(image ? { media_type: 'IMAGE', image_url: image } : { media_type: 'TEXT' }), text, ...(replyTo ? { reply_to_id: replyTo } : {}) }) });
  const aj = await a.json(); if (!a.ok || !aj.id) throw new Error('만들기 ' + a.status + ' ' + JSON.stringify(aj).slice(0, 200));
  await sleep(image ? 12000 : 6000);
  const b = await fetch('https://graph.threads.net/v1.0/me/threads_publish', { method: 'POST', headers: H, body: new URLSearchParams({ creation_id: aj.id }) });
  const bj = await b.json(); if (!b.ok || !bj.id) throw new Error('올리기 ' + b.status + ' ' + JSON.stringify(bj).slice(0, 200));
  return bj.id;
}

const MODE = process.env.MODE || 'product';
const ids = Object.keys(SITES).filter(id => !SKIP.has(id) && (!ONLY || id === ONLY)).sort((a, b) => lastAt(a) - lastAt(b)); // 가장 오래 안 올린 사이트부터
let made = 0;
for (const id of ids) {
  if (made >= COUNT) break;
  try {
    let text = null, image = '', key = '', reply = '';
    if (MODE === 'guide') {
      for (const c of (await candidates(id)).slice(0, 5)) { text = await compose(c); if (text && text.length <= 480) { key = c.u; break; } text = null; }
    } else {
      const x = (await productCandidates(id))[0];
      if (x) { ({ text, image, reply } = composeProduct(x)); key = x.u; }
    }
    if (!text) continue;
    console.log(`--- ${id}\n${text}${reply ? '\n  [댓글' + (image ? ' + 사진 ' + image : '') + ']\n' + reply : ''}`);
    if (!DRY) { const pid = await post(text, MODE === 'guide' ? image : '', ''); if (reply) { await sleep(4000); await post(reply, image, pid); } log.push({ u: key, s: id, t: Date.now(), id: pid }); await kvPut('threads:posted', JSON.stringify(log.slice(-2000))); console.log('올림', pid); }
    made++;
  } catch (e) { console.log('실패', id, e.message); }
}
console.log('완료', made);

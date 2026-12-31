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
async function post(text) {
  const H = { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/x-www-form-urlencoded' };
  const a = await fetch('https://graph.threads.net/v1.0/me/threads', { method: 'POST', headers: H, body: new URLSearchParams({ media_type: 'TEXT', text }) });
  const aj = await a.json(); if (!a.ok || !aj.id) throw new Error('만들기 ' + a.status + ' ' + JSON.stringify(aj).slice(0, 200));
  await sleep(6000);
  const b = await fetch('https://graph.threads.net/v1.0/me/threads_publish', { method: 'POST', headers: H, body: new URLSearchParams({ creation_id: aj.id }) });
  const bj = await b.json(); if (!b.ok || !bj.id) throw new Error('올리기 ' + b.status + ' ' + JSON.stringify(bj).slice(0, 200));
  return bj.id;
}

const ids = Object.keys(SITES).filter(id => !SKIP.has(id) && (!ONLY || id === ONLY)).sort((a, b) => lastAt(a) - lastAt(b)); // 가장 오래 안 올린 사이트부터
let made = 0;
for (const id of ids) {
  if (made >= COUNT) break;
  try {
    const list = await candidates(id);
    for (const c of list.slice(0, 5)) {
      const text = await compose(c); if (!text) continue;
      if (text.length > 480) continue;
      console.log(`--- ${id}\n${text}`);
      if (!DRY) { const pid = await post(text); log.push({ u: c.u, s: id, t: Date.now(), id: pid }); await kvPut('threads:posted', JSON.stringify(log.slice(-1000))); console.log('올림', pid); }
      made++; break;
    }
  } catch (e) { console.log('실패', id, e.message); }
}
console.log('완료', made);

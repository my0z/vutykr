// 사이트별 숏폼(세로 영상)을 만들어 KV 에 올린다: Pexels 무료 영상을 분야별 영어 상품 이름으로 찾아 세로로 자르고 사이트 이름과 분야 글자를 입힌다
// 가격은 영상에 넣지 않고 페이지에서 실시간으로 이어 붙인다. 필요: PEXELS_API_KEY CLOUDFLARE_API_TOKEN ffmpeg 그리고 fonts-noto-cjk
import { writeFileSync, mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRequire } from 'node:module';
import { SITES } from '../sites/index.js';
import { EN } from './product-en.mjs';

const PIXABAY = process.env.PIXABAY_API_KEY || '', PEXELS = process.env.PEXELS_API_KEY, TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const ACCT = process.env.CLOUDFLARE_ACCOUNT_ID || '709dcc6af36c8ee7b6d3d99e7a9fe422', NS = process.env.KV_NAMESPACE_ID || '8bdd6ff58a6248e0b310bf0d2e5235c6';
if (!PEXELS || !TOKEN) { console.log('PEXELS_API_KEY 또는 CLOUDFLARE_API_TOKEN 없음'); process.exit(1); }
const PER = Number(process.env.PER_SITE || 1), KEEP = Number(process.env.KEEP || 40), ONLY = process.env.ONLY || '', DRY = !!process.env.DRY;
const kvUrl = k => `https://api.cloudflare.com/client/v4/accounts/${ACCT}/storage/kv/namespaces/${NS}/values/${encodeURIComponent(k)}`;
const kvGet = async k => { const r = await fetch(kvUrl(k), { headers: { authorization: `Bearer ${TOKEN}` } }); return r.ok ? r.text() : null; };
const kvPut = async (k, body) => { const r = await fetch(kvUrl(k), { method: 'PUT', headers: { authorization: `Bearer ${TOKEN}` }, body }); if (!r.ok) throw new Error('KV 쓰기 ' + r.status); };
const kvDel = k => fetch(kvUrl(k), { method: 'DELETE', headers: { authorization: `Bearer ${TOKEN}` } });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const FONT = ['/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'].find(existsSync);
if (!FONT) { console.log('한글 글꼴 없음'); process.exit(1); }

const BAD = /\b(pill|pills|tablet|tablets|medicine|medication|drug|drugs|capsule|capsules|syringe|injection|whey|protein|bodybuilding|gym|workout|muscle|steroid)\b/i;
const PEOPLE = /\b(girl|boy|woman|women|man|men|child|children|kid|kids|people|person|portrait|face|model|couple|family|mother|father|toddler|newborn)\b/i;
const ART = /\b(stain|stains|stained|blood|bloody|dirty|dirt|mud|menstrual|period|spill|spilled|paint|painting|messy|trash|garbage|rotten|mold|moldy|art|artwork|painting|drawing|illustration|3d|render|cartoon|anime|green screen|greenscreen|candle|birthday|party|halloween|christmas)\b/i;
const words = q => String(q).toLowerCase().replace(/'s\b/g, 's').replace(/[^a-z ]/g, ' ').split(/\s+/).filter(Boolean);
const STOP = new Set(['a', 'an', 'the', 'pair', 'pack', 'set', 'of', 'in', 'on', 'with', 'and', 'for', 'folded', 'hanger', 'white', 'black', 'beige', 'small', 'compact', 'mini', 'womens', 'women', 'mens', 'men', 'leather', 'wooden', 'gold', 'pearl', 'baby', 'box', 'bag', 'bottle', 'jar', 'tube']);
const keys = q => words(q).filter(w => w.length >= 3 && !STOP.has(w));

let index = []; try { index = JSON.parse((await kvGet('shorts:index')) || '[]'); } catch (e) {}
const cnt = new Map(); for (const x of index) cnt.set(x.src, (cnt.get(x.src) || 0) + 1);
const VARIANTS = 3; // 같은 원본 영상을 문구만 바꿔 최대 3번까지 쓴다
const blocked = new Set();
const used = { has: k => blocked.has(k) || (cnt.get(k) || 0) >= VARIANTS, add: k => cnt.set(k, (cnt.get(k) || 0) + 1) };
for (const rid of (process.env.REMOVE || '').split(/[\s,]+/).filter(Boolean)) { // 어울리지 않는 영상을 지운다 (원본은 다시 쓰지 않게 차단 목록에 둔다)
  const hit = index.find(x => x.id === rid); if (!hit) continue;
  await kvDel(`shorts:vid:${rid}`); index = index.filter(x => x.id !== rid);
  let blk = []; try { blk = JSON.parse((await kvGet('shorts:block')) || '[]'); } catch (e) {} blk.push(hit.src); await kvPut('shorts:block', JSON.stringify(blk.slice(-3000)));
  console.log('지운 영상', rid);
}
try { for (const b of JSON.parse((await kvGet('shorts:block')) || '[]')) blocked.add(b); } catch (e) {}

let reqs = 0; const MAX_REQ = Number(process.env.MAX_REQ || 110); // Pexels 무료 한도(시간당 200회)를 배너 작업과 나눠 쓰므로 한 번에 쓰는 요청 수를 제한한다
async function searchPex(q, orientation) {
  if (++reqs > MAX_REQ) throw new Error('요청 예산 소진 (429)');
  const r = await fetch(`https://api.pexels.com/videos/search?query=${encodeURIComponent(words(q).filter(w => !['a', 'an', 'the'].includes(w)).join(' '))}&per_page=40&orientation=${orientation}`, { headers: { authorization: PEXELS, 'user-agent': 'shorts-bot/1.0' } });
  if (r.status === 429) throw new Error('Pexels 요청 한도 (429)');
  if (!r.ok) throw new Error('Pexels ' + r.status);
  return (await r.json()).videos || [];
}

// Pixabay 동영상: Pexels 한도(429)에 걸리면 이쪽에서 찾는다. 태그 앞쪽에 상품 낱말이 모두 있어야 쓴다 (가로 영상은 가운데를 세로로 자른다)
async function searchPix(q) {
  if (!PIXABAY) return [];
  if (++reqs > MAX_REQ + 40) throw new Error('요청 예산 소진 (Pixabay)');
  const r = await fetch(`https://pixabay.com/api/videos/?key=${PIXABAY}&q=${encodeURIComponent(words(q).filter(w => !['a', 'an', 'the'].includes(w)).join(' '))}&lang=en&safesearch=true&per_page=30`);
  if (r.status === 429) throw new Error('Pixabay 요청 한도 (Pixabay 429)');
  if (!r.ok) throw new Error('Pixabay ' + r.status);
  const kt = keys(q);
  return ((await r.json()).hits || []).map(h => {
    const tags = String(h.tags || '').toLowerCase().split(',').map(t => t.trim()).filter(Boolean), all = tags.join(' '), head = ', ' + tags.slice(0, 4).join(', ') + ', ';
    const v = h.videos || {}, f = ['medium', 'small', 'large'].map(k => v[k]).filter(x => x && x.url && Number(x.height) >= 720 && Number(x.size) < 30e6).sort((a, b) => a.width * a.height - b.width * b.height)[0];
    const ok = f && !used.has('pixabayv:' + h.id) && Number(h.duration) >= 4 && Number(h.duration) <= 60 && !BAD.test(all) && !ART.test(all) && !PEOPLE.test(all.replace(new RegExp('\\b(' + words(q).join('|') + ')\\b', 'g'), '')) && kt.length > 0 && kt.every(t => new RegExp('\\b' + t + 's?\\b').test(head));
    return ok ? { id: h.id, src: 'pixabayv:' + h.id, link: f.url, portrait: Number(f.height) > Number(f.width) } : null;
  }).filter(Boolean);
}
function fileOf(v, portrait) { // 세로 영상은 폭 720 이상 중 가장 작은 mp4 · 가로 영상은 높이 720 이상 중 가장 작은 mp4
  const f = (v.video_files || []).filter(x => x.file_type === 'video/mp4' && (portrait ? Number(x.height) > Number(x.width) && Number(x.width) >= 720 && Number(x.width) <= 1440 : Number(x.height) >= 720 && Number(x.height) <= 1440 && Number(x.width) > Number(x.height))).sort((a, b) => a.width * a.height - b.width * b.height);
  return f.length ? f[0].link : null;
}
function relevant(v, q) {
  const slug = String(v.url || '').replace(/^.*\/video\//, '').replace(/[-\/\d]+/g, ' ').trim().toLowerCase();
  if (used.has('pexelsv:' + v.id) || Number(v.duration) < 4 || Number(v.duration) > 60) return false;
  if (BAD.test(slug) || ART.test(slug)) return false;
  if (PEOPLE.test(slug.replace(new RegExp('\\b(' + words(q).join('|') + ')\\b', 'g'), ''))) return false;
  const kt = keys(q), noun = kt[kt.length - 1];
  return !!noun && kt.every(t => new RegExp('\\b' + t + 's?\\b').test(slug)) && new RegExp('\\b' + noun + 's?\\b').test(slug.split(/\s+/).slice(0, 10).join(' '));
}

// 정지 화면이 너무 어둡거나 한 가지 색뿐이면(검은 화면과 파란 화면 등) 쓰지 않는다
function badLook(file) {
  const r = spawnSync('ffmpeg', ['-nostdin', '-loglevel', 'error', '-ss', '2', '-i', file, '-frames:v', '1', '-vf', 'scale=160:90,format=gray', '-f', 'rawvideo', '-'], { encoding: 'buffer' });
  const fr = r.stdout; if (!fr || fr.length !== 160 * 90) return false;
  let sum = 0, sq = 0; for (let i = 0; i < fr.length; i++) { sum += fr[i]; sq += fr[i] * fr[i]; }
  const mean = sum / fr.length, sd = Math.sqrt(sq / fr.length - mean * mean);
  return mean < 40 || mean > 225 || sd < 22;
}
// 글자는 크로미엄으로 투명 PNG 에 그려 영상에 얹는다 (ffmpeg drawtext 는 환경마다 글꼴이 깨져 네모로 나온 적이 있다) · playwright 가 없으면 drawtext 로 돌아간다
let browser = null;
async function overlayPng(dir, text1, text2, credit) {
  if (browser === false) return null;
  if (!browser) {
    try { browser = await createRequire(import.meta.url)('playwright').chromium.launch(); } catch (e) { browser = false; console.log('playwright 없음 → drawtext 로 글자 넣기'); return null; }
  }
  const page = await browser.newPage({ viewport: { width: 720, height: 1280 } });
  try {
    const esc = t => String(t).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    await page.setContent(`<html><body style="margin:0;width:720px;height:1280px;background:transparent;overflow:hidden;font-family:'Noto Sans CJK KR','Noto Sans KR','Noto Sans CJK JP',sans-serif;font-weight:700;color:#fff"><style>div{position:absolute;white-space:nowrap;line-height:1.15;text-shadow:2px 2px 0 rgba(0,0,0,.7)}</style><div id="a" style="left:40px;top:62px;font-size:36px">${esc(text1)}</div><div id="b" style="left:40px;top:942px;font-size:70px">${esc(text2)}</div><div id="c" style="right:24px;top:1226px;font-size:22px">${esc(credit)}</div></body></html>`);
    await page.evaluate(() => { const b = document.getElementById('b'); let s = 70; while (b.scrollWidth > 640 && s > 34) { s -= 2; b.style.fontSize = s + 'px'; } });
    await page.evaluate(() => document.fonts.ready);
    const f = join(dir, 'ov.png'); await page.screenshot({ path: f, omitBackground: true }); return f;
  } finally { await page.close(); }
}
async function compose(dir, src, text1, text2, credit) {
  const out = join(dir, 'out.mp4'), base = ['scale=720:1280:force_original_aspect_ratio=increase', 'crop=720:1280', 'fps=24', 'format=yuv420p', 'drawbox=x=0:y=ih-420:w=iw:h=420:color=black@0.45:t=fill'];
  const enc = ['-an', '-c:v', 'libx264', '-crf', '29', '-preset', 'veryfast', '-movflags', '+faststart', out];
  const ov = await overlayPng(dir, text1, text2, credit); let a;
  if (ov) a = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-stream_loop', '-1', '-i', src, '-loop', '1', '-i', ov, '-t', '8', '-filter_complex', `[0:v]${base.join(',')}[v];[v][1:v]overlay=0:0:format=auto,format=yuv420p[o]`, '-map', '[o]', ...enc], { encoding: 'utf8' });
  else {
    const t1 = join(dir, 't1.txt'), t2 = join(dir, 't2.txt'), t3 = join(dir, 't3.txt');
    writeFileSync(t1, text1); writeFileSync(t2, text2); writeFileSync(t3, credit);
    const dt = (f, size, x, y) => `drawtext=fontfile=${FONT}:textfile=${f}:fontsize=${size}:fontcolor=white:x=${x}:y=${y}:shadowcolor=black@0.7:shadowx=2:shadowy=2`;
    a = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-stream_loop', '-1', '-i', src, '-t', '8', '-vf', [...base, dt(t1, 36, 40, 70), dt(t2, 70, 40, 'h-330'), dt(t3, 22, 'w-tw-24', 'h-44')].join(','), ...enc], { encoding: 'utf8' });
  }
  if (a.status !== 0) throw new Error('ffmpeg ' + String(a.stderr).slice(0, 300));
  return readFileSync(out);
}

// 글자가 깨진 영상 고치기: REDO_SINCE(예 2026-12-28T20:00:00Z) 이후 영상을 같은 원본으로 다시 만들어 새 번호로 올리고 옛 영상을 지운다 (고친 영상에는 fx 표시 · 한 번에 REDO_MAX 개)
if (process.env.REDO_SINCE) {
  const since = Date.parse(process.env.REDO_SINCE), LIM = Number(process.env.REDO_MAX || 40);
  if (!since) { console.log('REDO_SINCE 형식 오류'); process.exit(1); }
  const order = new Map(); for (const x of [...index].sort((a, b) => a.ts - b.ts)) { const l = order.get(x.src) || []; l.push(x.id); order.set(x.src, l); }
  const fixed = new Map(); let n = 0, rq = 0;
  for (const it of [...index].sort((a, b) => a.ts - b.ts)) {
    if (n >= LIM || rq >= 100) break;
    if ((it.ts || 0) < since || it.fx || !SITES[it.site]) continue;
    try {
      rq++; const [kind, pid] = it.src.split(':'); let link = null, portrait = false;
      if (kind === 'pexelsv') {
        const r = await fetch('https://api.pexels.com/videos/videos/' + pid, { headers: { authorization: PEXELS } }); if (r.status === 429) { console.log('Pexels 한도 → 여기서 멈춤'); break; } if (!r.ok) throw new Error('Pexels ' + r.status);
        const v = await r.json(); portrait = Number(v.height) > Number(v.width); link = fileOf(v, portrait); await sleep(600);
      } else if (kind === 'pixabayv' && PIXABAY) {
        const r = await fetch(`https://pixabay.com/api/videos/?key=${PIXABAY}&id=${pid}`); if (r.status === 429) { console.log('Pixabay 한도 → 여기서 멈춤'); break; } if (!r.ok) throw new Error('Pixabay ' + r.status);
        const h = ((await r.json()).hits || [])[0], vv = (h && h.videos) || {}, f = ['medium', 'small', 'large'].map(k => vv[k]).filter(x => x && x.url && Number(x.height) >= 720).sort((a, b) => a.width * a.height - b.width * b.height)[0];
        if (f) { link = f.url; portrait = Number(f.height) > Number(f.width); } await sleep(700);
      }
      if (!link) { console.log('원본 못 찾음', it.id); fixed.set(it.id, null); continue; }
      const dir = mkdtempSync(join(tmpdir(), 'rd-'));
      try {
        const vr = await fetch(link, { signal: AbortSignal.timeout(60000) }); if (!vr.ok) throw new Error('내려받기 ' + vr.status);
        const src = join(dir, 'src.mp4'); writeFileSync(src, Buffer.from(await vr.arrayBuffer()));
        const k = (order.get(it.src) || []).indexOf(it.id), cat = it.cat;
        const mp4 = await compose(dir, src, SITES[it.site].name, [`${cat} 인기템`, `요즘 많이 찾는 ${cat}`, `${cat} 이번 주 추천`][Math.max(0, k) % 3], kind.startsWith('pixabay') ? 'Video: Pixabay' : 'Video: Pexels');
        if (mp4.length > 6e6) throw new Error('용량 큼 ' + mp4.length);
        const nid = `${it.site}${Date.now().toString(36)}${pid}`;
        if (!DRY) { await kvPut(`shorts:vid:${nid}`, mp4); await kvDel(`shorts:vid:${it.id}`); }
        fixed.set(it.id, { id: nid, bytes: mp4.length, fx: 1 }); n++;
        console.log(DRY ? 'DRY 고침' : '고침', it.id, '→', nid, it.cat, Math.round(mp4.length / 1024) + 'KB');
      } finally { rmSync(dir, { recursive: true, force: true }); }
    } catch (e) { console.log('고치기 실패', it.id, e.message); }
  }
  if (!DRY && fixed.size) { // 쓰기 직전에 목록을 다시 읽어 그 사이 새로 생긴 영상이 지워지지 않게 합친다
    let cur = index; try { cur = JSON.parse((await kvGet('shorts:index')) || '[]'); } catch (e) {}
    cur = cur.map(x => fixed.has(x.id) ? (fixed.get(x.id) ? { ...x, ...fixed.get(x.id) } : { ...x, fx: 2 }) : x);
    await kvPut('shorts:index', JSON.stringify(cur));
  }
  if (browser) await browser.close();
  console.log('고친 영상', n, '· 남은 대상', index.filter(x => (x.ts || 0) >= since && !x.fx && !fixed.has(x.id) && SITES[x.site]).length);
  process.exit(0);
}

const ids = Object.keys(SITES).filter(id => (!ONLY || id === ONLY) && EN[id]).sort((a, b) => (index.filter(x => x.site === a).length - index.filter(x => x.site === b).length) || (Math.random() - 0.5)); // 영상이 적은 사이트부터
const count = (id, cat) => index.filter(x => x.site === id && x.cat === cat).length;
let made = 0, noPex = false, stopAll = false;
for (const id of ids) {
  const site = SITES[id];
  for (let n = 0; n < PER && !stopAll; n++) {
    const cats = Object.keys(site.cats).filter(c => (EN[id][c] || []).length && !(id === 'vuty' && c === '속옷')).sort((a, b) => (count(id, a) - count(id, b)) || (Math.random() - 0.5));
    let ok = false;
    for (let pass = 0; pass < 2 && !ok && !stopAll; pass++) {
      for (const cat of cats.slice(0, 8)) {
        if (ok || stopAll) break;
        for (const kw of EN[id][cat]) {
          let q = kw;
          if (pass === 1) { const w = keys(kw); if (w.length < 2) continue; q = w.slice(-2).join(' '); }
          try {
            let hits = [];
            if (!noPex) {
              try {
                hits = (await searchPex(q, 'portrait')).filter(v => relevant(v, q) && fileOf(v, true)).map(v => ({ id: v.id, src: 'pexelsv:' + v.id, link: fileOf(v, true), portrait: true })); await sleep(600);
                if (!hits.length) { hits = (await searchPex(q, 'landscape')).filter(v => relevant(v, q) && fileOf(v, false)).map(v => ({ id: v.id, src: 'pexelsv:' + v.id, link: fileOf(v, false), portrait: false })); await sleep(600); }
              } catch (e) { if (/429/.test(e.message)) { noPex = true; console.log('Pexels 한도 → Pixabay 로 전환'); } else throw e; }
            }
            if (!hits.length && noPex) { hits = await searchPix(q); await sleep(700); }
            if (!hits.length) continue;
            const hit = hits[Math.floor(Math.random() * Math.min(hits.length, 5))], portrait = hit.portrait;
            const dir = mkdtempSync(join(tmpdir(), 'sh-'));
            try {
              const vr = await fetch(hit.link, { signal: AbortSignal.timeout(60000) });
              if (!vr.ok) throw new Error('내려받기 ' + vr.status);
              const src = join(dir, 'src.mp4'); writeFileSync(src, Buffer.from(await vr.arrayBuffer()));
              if (badLook(src)) throw new Error('화면이 어둡거나 한 색뿐');
              const mp4 = await compose(dir, src, site.name, [`${cat} 인기템`, `요즘 많이 찾는 ${cat}`, `${cat} 이번 주 추천`][(cnt.get(hit.src) || 0) % 3], hit.src.startsWith('pixabay') ? 'Video: Pixabay' : 'Video: Pexels');
              if (mp4.length > 6e6) throw new Error('용량 큼 ' + mp4.length);
              const sid = `${id}${Date.now().toString(36)}${hit.id}`;
              const item = { id: sid, site: id, cat, q, src: hit.src, ts: Date.now(), bytes: mp4.length };
              if (!DRY) { await kvPut(`shorts:vid:${sid}`, mp4); index.push(item); used.add(item.src); }
              made++; ok = true;
              console.log(DRY ? 'DRY' : '만듦', sid, cat, '|', q, '|', portrait ? '세로' : '가로', '|', Math.round(mp4.length / 1024) + 'KB');
            } finally { rmSync(dir, { recursive: true, force: true }); }
            break;
          } catch (e) { console.log('실패', id, cat, q, e.message); if (/Pixabay/.test(e.message) && /429|소진/.test(e.message)) { stopAll = true; break; } }
        }
      }
    }
    if (!ok) console.log('맞는 영상을 못 찾음', id);
  }
}
// 사이트마다 KEEP 개를 넘으면 오래된 것부터 지운다
if (!DRY) {
  for (const id of Object.keys(SITES)) {
    const mine = index.filter(x => x.site === id).sort((a, b) => a.ts - b.ts);
    for (const old of mine.slice(0, Math.max(0, mine.length - KEEP))) { await kvDel(`shorts:vid:${old.id}`); index = index.filter(x => x.id !== old.id); console.log('지움', old.id); }
  }
  // 전체 용량 상한: 숏폼은 KV 에서 배너와 저장소를 나눠 쓰므로 합계가 SHORTS_MB(기본 500MB)를 넘으면 오래된 것부터 지운다
  const CAP = Number(process.env.SHORTS_MB || 500) * 1e6;
  let tot = index.reduce((a, x) => a + (x.bytes || 600000), 0);
  for (const old of [...index].sort((a, b) => a.ts - b.ts)) { if (tot <= CAP) break; await kvDel(`shorts:vid:${old.id}`); index = index.filter(x => x.id !== old.id); tot -= old.bytes || 600000; console.log('용량 초과로 지움', old.id); }
  console.log('숏폼 합계', Math.round(tot / 1e6) + 'MB');
  await kvPut('shorts:index', JSON.stringify(index));
}
if (browser) await browser.close();
console.log('완료 새로 만든 영상', made, '전체', index.length);

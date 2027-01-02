// 블로그 글에 붙일 사진 2장과 영상 1개를 Pexels 에서(한도에 걸리면 Pixabay 에서) 받아 KV 에 둔다. Oracle VM 의 배너 작업이 매시 부른다 (GitHub Actions 는 쓰지 않는다)
// 없는 글만 채운다. 어울리지 않는 것은 sites/blog-media-block.json 에 번호를 적으면 빠진다
import { readFileSync } from 'node:fs';

const read = f => JSON.parse(readFileSync(new URL('../sites/' + f, import.meta.url)));
const PEXELS = process.env.PEXELS_API_KEY, TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const ACCT = process.env.CLOUDFLARE_ACCOUNT_ID || '709dcc6af36c8ee7b6d3d99e7a9fe422', NS = process.env.KV_NAMESPACE_ID || '8bdd6ff58a6248e0b310bf0d2e5235c6';
const kv = (k, opt = {}) => fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCT}/storage/kv/namespaces/${NS}/values/${encodeURIComponent(k)}`, { ...opt, headers: { authorization: `Bearer ${TOKEN}` } });
const put = async (k, body) => { const r = await kv(k, { method: 'PUT', body }); if (!r.ok) throw new Error('KV 쓰기 ' + r.status); };
const search = async url => { const r = await fetch(url, { headers: { authorization: PEXELS }, signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error('Pexels ' + r.status); return r.json(); };
const grab = async (url, max) => { const r = await fetch(url, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error('내려받기 ' + r.status); const b = Buffer.from(await r.arrayBuffer()); return b.length <= max ? b : null; };

const PIXABAY = process.env.PIXABAY_API_KEY;
const PIX = 9000000000000; // Pixabay 번호는 앞에 9 를 붙여 Pexels 번호와 겹치지 않게 한다
let noPex = !PEXELS;
// Pixabay 는 태그가 느슨해 엉뚱한 것이 많다: 만화와 초록 배경은 빼고 영상은 검색어 낱말이 두 개 이상 태그에 있어야 쓴다
const ART = /cartoon|animation|animated|illustration|green screen|chroma|3d|render/i;
const hitsOf = (q, tags) => q.toLowerCase().split(/\s+/).filter(w => w.length >= 3).filter(w => tags.toLowerCase().includes(w.replace(/s$/, ''))).length;

// 두 곳의 결과를 같은 모양으로 맞춘다: { id, by, url, alt, src, link }
async function photos(q) {
  if (!noPex) try {
    return ((await search(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=15&orientation=landscape`)).photos || []).map(p => ({ id: p.id, by: p.photographer, url: p.url, alt: p.alt || q, src: 'Pexels', link: p.src.large }));
  } catch (e) { if (!/429/.test(e.message)) throw e; noPex = true; console.log('블로그 사진: Pexels 한도 → Pixabay'); }
  if (!PIXABAY) throw new Error('Pexels 429 · Pixabay 키 없음');
  const r = await fetch(`https://pixabay.com/api/?key=${PIXABAY}&q=${encodeURIComponent(q)}&image_type=photo&orientation=horizontal&safesearch=true&per_page=20`, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('Pixabay ' + r.status);
  return ((await r.json()).hits || []).filter(p => !ART.test(p.tags)).map(p => ({ id: PIX + p.id, by: p.user, url: p.pageURL, alt: p.tags, src: 'Pixabay', link: p.largeImageURL }));
}
async function videos(q) {
  if (!noPex) try {
    return ((await search(`https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&per_page=10&orientation=landscape`)).videos || []).map(v => {
      const f = (v.video_files || []).filter(x => x.file_type === 'video/mp4' && x.width >= 600 && x.width <= 1280).sort((a, b) => a.width - b.width)[0];
      return f && { id: v.id, by: v.user && v.user.name, url: v.url, alt: q, src: 'Pexels', link: f.link, duration: v.duration };
    }).filter(Boolean);
  } catch (e) { if (!/429/.test(e.message)) throw e; noPex = true; console.log('블로그 사진: Pexels 한도 → Pixabay'); }
  if (!PIXABAY) throw new Error('Pexels 429 · Pixabay 키 없음');
  const r = await fetch(`https://pixabay.com/api/videos/?key=${PIXABAY}&q=${encodeURIComponent(q)}&safesearch=true&per_page=20`, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('Pixabay ' + r.status);
  return ((await r.json()).hits || []).filter(v => !ART.test(v.tags) && hitsOf(q, v.tags) >= Math.min(2, q.split(/\s+/).length)).map(v => {
    const f = [v.videos.small, v.videos.medium].find(x => x && x.url && x.width >= 600 && x.width <= 1280);
    return f && { id: PIX + v.id, by: v.user, url: v.pageURL, alt: v.tags, src: 'Pixabay', link: f.url, duration: v.duration };
  }).filter(Boolean);
}

async function run() {
  if ((!PEXELS && !PIXABAY) || !TOKEN) return console.log('블로그 사진: 키 없음');
  const queries = read('blog-media-queries.json'), block = new Set(read('blog-media-block.json').map(String));
  const got = await kv('blogm:index');
  if (!got.ok && got.status !== 404) throw new Error('KV 읽기 ' + got.status); // 읽기에 실패하면 목록을 덮어쓰지 않는다
  const index = got.ok ? await got.json() : {};
  const used = new Set(block);
  for (const m of Object.values(index)) { const n = m.photos.length; m.photos = m.photos.filter(x => !block.has(String(x.id))); if (m.photos.length < n) m.pn = false; if (m.video && block.has(String(m.video.id))) { m.video = null; m.vn = false; } for (const x of [...m.photos, m.video]) if (x) used.add(String(x.id)); }
  let left = Number(process.env.BLOG_PER_RUN || 30);
  for (const [key, q] of Object.entries(queries)) {
    const m = index[key] || { photos: [], video: null };
    if (index[key]) continue; // 한 번 채운 글은 다시 받지 않는다 (빼낸 자리에 확인 안 한 사진이 붙지 않게 · 다시 받으려면 KV 목록에서 그 글을 지운다)
    if (!left--) break;
    try {
      if (m.photos.length < 2 && !m.pn) for (const p of await photos(q)) {
        if (m.photos.length >= 2) break;
        if (used.has(String(p.id))) continue;
        const buf = await grab(p.link, 1.5e6); if (!buf) continue;
        await put(`blogm:img:${p.id}`, buf); used.add(String(p.id));
        m.photos.push({ id: p.id, by: p.by, url: p.url, alt: p.alt, src: p.src });
      }
      m.pn = true;
      if (!m.video) for (const v of await videos(q)) {
        if (v.duration > 30 || used.has(String(v.id))) continue;
        const buf = await grab(v.link, 8e6); if (!buf) continue;
        await put(`blogm:vid:${v.id}`, buf); used.add(String(v.id));
        m.video = { id: v.id, by: v.by, url: v.url, alt: v.alt, src: v.src };
        break;
      }
      m.vn = true;
      await new Promise(r => setTimeout(r, 1500)); // Pixabay 분당 100회 제한
    } catch (e) { console.log('블로그 사진', key, e.message); if (/429/.test(e.message)) break; }
    index[key] = m;
    await put('blogm:index', JSON.stringify(index));
  }
  await put('blogm:index', JSON.stringify(index));
  console.log('블로그 사진 완료', Object.values(index).filter(m => m.photos.length >= 2 && m.video).length, '/', Object.keys(queries).length);
}
await run().catch(e => console.log('블로그 사진 실패', e.message));
// 한 번도 못 채운 글이 남아 있으면 이어서 도는 배너 작업은 Pexels 를 쓰지 않는다 (시간당 200회를 블로그에 먼저 준다 · 배너는 Pixabay 로 만든다)
try {
  const r = await kv('blogm:index'), done = r.ok ? await r.json() : {};
  if (Object.keys(read('blog-media-queries.json')).some(k => !done[k])) delete process.env.PEXELS_API_KEY;
} catch (e) {}

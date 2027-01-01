// 블로그 글에 붙일 사진 2장과 영상 1개를 Pexels 에서 받아 KV 에 둔다. Oracle VM 의 배너 작업이 매시 부른다 (GitHub Actions 는 쓰지 않는다)
// 없는 글만 채운다. 어울리지 않는 것은 sites/blog-media-block.json 에 Pexels 번호를 적으면 지우고 다시 받는다
import { readFileSync } from 'node:fs';

const read = f => JSON.parse(readFileSync(new URL('../sites/' + f, import.meta.url)));
const PEXELS = process.env.PEXELS_API_KEY, TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const ACCT = process.env.CLOUDFLARE_ACCOUNT_ID || '709dcc6af36c8ee7b6d3d99e7a9fe422', NS = process.env.KV_NAMESPACE_ID || '8bdd6ff58a6248e0b310bf0d2e5235c6';
const kv = (k, opt = {}) => fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCT}/storage/kv/namespaces/${NS}/values/${encodeURIComponent(k)}`, { ...opt, headers: { authorization: `Bearer ${TOKEN}` } });
const put = async (k, body) => { const r = await kv(k, { method: 'PUT', body }); if (!r.ok) throw new Error('KV 쓰기 ' + r.status); };
const search = async url => { const r = await fetch(url, { headers: { authorization: PEXELS }, signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error('Pexels ' + r.status); return r.json(); };
const grab = async (url, max) => { const r = await fetch(url, { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error('내려받기 ' + r.status); const b = Buffer.from(await r.arrayBuffer()); return b.length <= max ? b : null; };

async function run() {
  if (!PEXELS || !TOKEN) return console.log('블로그 사진: 키 없음');
  const queries = read('blog-media-queries.json'), block = new Set(read('blog-media-block.json').map(String));
  const got = await kv('blogm:index');
  if (!got.ok && got.status !== 404) throw new Error('KV 읽기 ' + got.status); // 읽기에 실패하면 목록을 덮어쓰지 않는다
  const index = got.ok ? await got.json() : {};
  const used = new Set(block);
  for (const m of Object.values(index)) { m.photos = m.photos.filter(x => !block.has(String(x.id))); if (m.video && block.has(String(m.video.id))) m.video = null; for (const x of [...m.photos, m.video]) if (x) used.add(String(x.id)); }
  let left = Number(process.env.BLOG_PER_RUN || 30);
  for (const [key, q] of Object.entries(queries)) {
    const m = index[key] || { photos: [], video: null };
    if (m.photos.length >= 2 && m.video) continue;
    if (!left--) break;
    try {
      const e = encodeURIComponent(q);
      if (m.photos.length < 2) for (const p of (await search(`https://api.pexels.com/v1/search?query=${e}&per_page=15&orientation=landscape`)).photos || []) {
        if (m.photos.length >= 2) break;
        if (used.has(String(p.id))) continue;
        const buf = await grab(p.src.large, 1e6); if (!buf) continue;
        await put(`blogm:img:${p.id}`, buf); used.add(String(p.id));
        m.photos.push({ id: p.id, by: p.photographer, url: p.url, alt: p.alt || q });
      }
      if (!m.video) for (const v of (await search(`https://api.pexels.com/videos/search?query=${e}&per_page=10&orientation=landscape`)).videos || []) {
        const f = (v.video_files || []).filter(x => x.file_type === 'video/mp4' && x.width >= 600 && x.width <= 1280).sort((a, b) => a.width - b.width)[0];
        if (!f || v.duration > 30 || used.has(String(v.id))) continue;
        const buf = await grab(f.link, 8e6); if (!buf) continue;
        await put(`blogm:vid:${v.id}`, buf); used.add(String(v.id));
        m.video = { id: v.id, by: v.user && v.user.name, url: v.url };
        break;
      }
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

// 로고 옆 인물 후보 사진 찾기 (임시): Unsplash 공식 API 의 small 크기만 받는다
import { mkdirSync, writeFileSync } from 'node:fs';
const K = process.env.UNSPLASH_ACCESS_KEY;
const Q = {
  bodcar: ['korean man smiling', 'asian man jacket portrait', 'korean man portrait'],
  zakgong: ['korean older man', 'asian senior man worker', 'korean craftsman'],
  noridong: ['korean woman smiling', 'asian woman toys', 'korean teacher children'],
  moban: ['korean grandmother', 'korean woman cooking', 'asian woman apron'],
  mogun: ['korean middle aged man', 'asian man 50s portrait', 'korean senior man'],
  mohon: ['korean woman casual', 'asian woman thumbs up', 'korean girl smile']
};
for (const [id, qs] of Object.entries(Q)) {
  mkdirSync(`cand/${id}`, { recursive: true });
  const meta = [];
  for (const q of qs) {
    const r = await fetch(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&per_page=20&orientation=portrait&content_filter=high`, { headers: { Authorization: `Client-ID ${K}`, 'Accept-Version': 'v1' } });
    if (!r.ok) { console.log(id, q, 'api', r.status, r.headers.get('x-ratelimit-remaining')); continue; }
    for (const h of (await r.json()).results || []) {
      if (meta.some(m => m.id === h.id)) continue;
      const img = await fetch(h.urls.small);
      if (!img.ok) { console.log(id, h.id, 'dl', img.status); continue; }
      writeFileSync(`cand/${id}/${h.id}.jpg`, Buffer.from(await img.arrayBuffer()));
      meta.push({ id: h.id, alt: h.alt_description, user: h.user && h.user.name, page: h.links && h.links.html, dl: h.links && h.links.download_location, q });
    }
  }
  writeFileSync(`cand/${id}/meta.json`, JSON.stringify(meta));
  console.log(id, meta.length);
}

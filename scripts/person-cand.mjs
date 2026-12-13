// 모두의 건강 인물 후보 (임시): Unsplash 검색 결과 썸네일을 받는다
import { mkdirSync, writeFileSync } from 'node:fs';
const U = process.env.UNSPLASH_ACCESS_KEY;
mkdirSync('cand', { recursive: true });
const qs = ['middle aged man gym workout portrait', 'asian middle aged man exercise', 'senior man fitness smiling', 'man stretching outdoors smiling', 'asian man dumbbell workout', 'middle aged man yoga'];
const seen = new Set(); const meta = [];
for (const q of qs) {
  const r = await fetch(`https://api.unsplash.com/search/photos?query=${encodeURIComponent(q)}&per_page=8&orientation=portrait`, { headers: { Authorization: `Client-ID ${U}`, 'Accept-Version': 'v1' } });
  if (!r.ok) { console.log(q, r.status); continue; }
  for (const p of (await r.json()).results) {
    if (seen.has(p.id)) continue; seen.add(p.id);
    const img = await fetch(p.urls.small);
    writeFileSync(`cand/${p.id}.jpg`, Buffer.from(await img.arrayBuffer()));
    meta.push({ id: p.id, q, d: (p.description || p.alt_description || '').slice(0, 80), w: p.width, h: p.height });
  }
}
writeFileSync('cand/meta.json', JSON.stringify(meta, null, 1)); console.log(meta.length);

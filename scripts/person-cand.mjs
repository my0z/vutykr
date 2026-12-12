// 로고 옆 인물 후보 사진 찾기 (임시): Pixabay 공식 API 의 webformatURL 만 일반 요청으로 받는다
import { mkdirSync, writeFileSync } from 'node:fs';
const K = process.env.PIXABAY_API_KEY;
const Q = {
  vuty: ['asian woman long hair smile', 'korean woman portrait', 'asian girl white shirt'],
  bodcar: ['asian man smile jacket', 'korean man portrait', 'asian man driver'],
  seareal: ['asian chef smile', 'asian man fisherman', 'korean chef'],
  zakgong: ['asian man worker', 'asian carpenter', 'senior asian man craftsman'],
  pemily: ['asian woman dog', 'asian woman puppy', 'woman holding white dog'],
  bebepong: ['asian mother smile', 'asian woman mom portrait', 'korean mother'],
  noridong: ['asian woman toys blocks', 'asian woman smile blocks', 'asian girl toy'],
  moban: ['asian elderly woman apron', 'korean grandmother', 'asian woman cook smile'],
  mogun: ['asian middle aged man smile', 'korean man senior portrait', 'asian man 50s'],
  mohyo: ['asian elderly woman smile', 'korean grandmother portrait', 'asian old woman'],
  mohon: ['asian woman thumbs up', 'asian woman smile casual', 'korean woman thumbs up']
};
for (const [id, qs] of Object.entries(Q)) {
  mkdirSync(`cand/${id}`, { recursive: true });
  const meta = [];
  for (const q of qs) {
    const r = await fetch(`https://pixabay.com/api/?key=${K}&q=${encodeURIComponent(q)}&image_type=photo&per_page=12&safesearch=true`);
    if (!r.ok) { console.log(id, q, 'api', r.status); continue; }
    for (const h of (await r.json()).hits || []) {
      if (meta.some(m => m.id === h.id)) continue;
      const img = await fetch(h.webformatURL);
      if (!img.ok) { console.log(id, h.id, 'dl', img.status); continue; }
      writeFileSync(`cand/${id}/${h.id}.jpg`, Buffer.from(await img.arrayBuffer()));
      meta.push({ id: h.id, tags: h.tags, user: h.user, page: h.pageURL, w: h.webformatWidth, h: h.webformatHeight, q });
    }
  }
  writeFileSync(`cand/${id}/meta.json`, JSON.stringify(meta));
  console.log(id, meta.length);
}

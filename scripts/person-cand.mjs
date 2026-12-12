// 로고 옆 인물 후보 사진 찾기 (임시): Pexels 공식 API 의 medium 크기만 일반 요청으로 받는다
import { mkdirSync, writeFileSync } from 'node:fs';
const K = process.env.PEXELS_API_KEY;
const Q = {
  vuty: ['korean woman portrait smile', 'asian woman long hair portrait', 'korean girl white shirt'],
  bodcar: ['korean man smiling portrait', 'asian man smile jacket', 'korean man driver'],
  seareal: ['korean chef smiling', 'asian chef portrait white uniform', 'asian fisherman smile'],
  zakgong: ['korean man worker portrait', 'asian senior man craftsman', 'asian carpenter smile'],
  pemily: ['asian woman holding dog', 'korean woman with white dog', 'asian woman puppy smile'],
  bebepong: ['korean mother smiling portrait', 'asian mom portrait', 'asian woman 30s cardigan smile'],
  noridong: ['asian woman toy blocks', 'korean woman smiling toys', 'asian woman building blocks'],
  moban: ['korean grandmother apron smile', 'asian elderly woman cooking apron', 'korean ajumma smile'],
  mogun: ['korean middle aged man smile', 'asian man 50s portrait smile', 'korean senior man jacket'],
  mohyo: ['korean grandmother smiling', 'asian elderly woman portrait smile', 'korean old woman'],
  mohon: ['asian woman thumbs up', 'korean woman smile casual', 'korean woman thumbs up']
};
for (const [id, qs] of Object.entries(Q)) {
  mkdirSync(`cand/${id}`, { recursive: true });
  const meta = [];
  for (const q of qs) {
    let r; for (let t = 0; t < 45; t++) { r = await fetch(`https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=14&orientation=portrait`, { headers: { Authorization: K } }); if (r.status !== 429) break; await new Promise(z => setTimeout(z, 90000)); } // 시간당 호출 한도에 걸리면 기다렸다 다시 한다
    if (!r.ok) { console.log(id, q, 'api', r.status); continue; }
    for (const h of (await r.json()).photos || []) {
      if (meta.some(m => m.id === h.id)) continue;
      const img = await fetch(h.src.medium);
      if (!img.ok) { console.log(id, h.id, 'dl', img.status); continue; }
      writeFileSync(`cand/${id}/${h.id}.jpg`, Buffer.from(await img.arrayBuffer()));
      meta.push({ id: h.id, alt: h.alt, user: h.photographer, page: h.url, q });
    }
  }
  writeFileSync(`cand/${id}/meta.json`, JSON.stringify(meta));
  console.log(id, meta.length);
}

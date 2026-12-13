// 로고 옆 인물 후보 사진 찾기 (임시): Pixabay 공식 API 의 webformat 크기만 일반 요청으로 받는다
import { mkdirSync, writeFileSync } from 'node:fs';
const K = process.env.PIXABAY_API_KEY;
const Q = {
  bodcar: ['asian man', 'chinese man', 'japanese man', 'asian man portrait', 'asian businessman', 'asian mechanic', 'asian driver', 'asian man casual', 'young asian man', 'asian guy smile'],
  zakgong: ['asian man worker', 'asian old man', 'chinese old man', 'japanese old man', 'asian farmer', 'asian craftsman', 'asian carpenter', 'asian man apron', 'asian handyman', 'asian elderly man'],
  noridong: ['asian woman', 'asian woman smile', 'asian teacher', 'asian woman kids', 'asian mother child', 'chinese woman', 'japanese woman', 'asian woman playing', 'young asian woman', 'asian girl'],
  moban: ['asian woman cooking', 'asian cook woman', 'asian woman apron', 'chinese woman cooking', 'japanese woman cooking', 'asian elderly woman', 'asian woman kitchen', 'asian housewife', 'asian chef woman', 'asian woman smile'],
  mogun: ['asian man', 'asian man 50', 'asian man portrait', 'chinese man', 'japanese man', 'asian businessman', 'asian old man smile', 'asian man jacket', 'asian senior man', 'asian man beard'],
  mohon: ['asian woman', 'asian woman casual', 'asian woman smile', 'asian woman thumbs up', 'young asian woman', 'chinese woman', 'japanese woman', 'asian girl portrait', 'asian woman happy', 'asian woman standing']
};
for (const [id, qs] of Object.entries(Q)) {
  mkdirSync(`cand/${id}`, { recursive: true });
  const meta = [];
  for (const q of qs) for (const pg of [1, 2]) {
    const r = await fetch(`https://pixabay.com/api/?key=${K}&q=${encodeURIComponent(q)}&image_type=photo&safesearch=true&per_page=30&page=${pg}`);
    if (!r.ok) { console.log(id, q, 'api', r.status); if (r.status === 429) await new Promise(z => setTimeout(z, 65000)); continue; }
    for (const h of (await r.json()).hits || []) {
      if (meta.some(m => m.id === h.id)) continue;
      const img = await fetch(h.webformatURL);
      if (!img.ok) { console.log(id, h.id, 'dl', img.status); continue; }
      writeFileSync(`cand/${id}/${h.id}.jpg`, Buffer.from(await img.arrayBuffer()));
      meta.push({ id: h.id, tags: h.tags, page: h.pageURL, q });
    }
  }
  writeFileSync(`cand/${id}/meta.json`, JSON.stringify(meta));
  console.log(id, meta.length);
}

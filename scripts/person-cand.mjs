// 로고 옆 인물 후보 사진 찾기 (임시): Pixabay 공식 API 의 webformat 크기만 일반 요청으로 받는다
import { mkdirSync, writeFileSync } from 'node:fs';
const K = process.env.PIXABAY_API_KEY;
const Q = {
  vuty: ['한국 여성 인물', '한국 여자 웃음', 'korean woman', 'korean girl portrait', 'asian woman white shirt'],
  bodcar: ['한국 남자 인물', '한국 남성 웃음', 'korean man', 'asian man denim jacket', 'asian man smile'],
  zakgong: ['한국 중년 남자', '한국 노인 남성 작업', 'korean worker', 'asian old man worker', 'asian craftsman'],
  bebepong: ['한국 엄마', '한국 여성 가디건', 'korean mother', 'asian mother smile', 'asian woman cardigan'],
  noridong: ['한국 여성 장난감', '한국 여자 블록', 'asian woman toys', 'korean teacher kids', 'asian woman blocks'],
  moban: ['한국 할머니', '한국 아주머니 앞치마', 'korean grandmother', 'asian grandmother apron', 'asian woman apron'],
  mogun: ['한국 중년 남자', '한국 아저씨', 'korean middle aged man', 'asian man 50s', 'asian senior man smile'],
  mohyo: ['한국 할머니 웃음', '한국 노인 여성', 'korean old woman', 'asian elderly woman', 'asian grandmother smile'],
  mohon: ['한국 여성 엄지', '한국 여자 캐주얼', 'korean woman casual', 'asian woman thumbs up', 'asian young woman smile']
};
for (const [id, qs] of Object.entries(Q)) {
  mkdirSync(`cand/${id}`, { recursive: true });
  const meta = [];
  for (const q of qs) {
    const r = await fetch(`https://pixabay.com/api/?key=${K}&q=${encodeURIComponent(q)}&image_type=photo&orientation=vertical&safesearch=true&per_page=20`);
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

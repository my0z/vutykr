// 인물 원본 고화질 받기 (임시): Unsplash regular(1080) 와 Pixabay large(1280) 를 공식 API 로 받는다
import { mkdirSync, writeFileSync } from 'node:fs';
const U = process.env.UNSPLASH_ACCESS_KEY, P = process.env.PIXABAY_API_KEY;
const UN = { bodcar: 'RLz345_a7oM', zakgong: 'saptNEU0He0', mogun: 'ndNCLUSZTFQ', moban: 'rrXCRZbHZG8', mohon: '4kAOk-OToVg', noridong: 'VekCrnSrK0c', seareal: 'Kf5hQdBGWRc' };
const PX = { pemily: 5723392, vuty: 9588284, bebepong: 2111681, mohyo: 783567 };
mkdirSync('hi', { recursive: true });
for (const [id, pid] of Object.entries(UN)) {
  const r = await fetch(`https://api.unsplash.com/photos/${pid}`, { headers: { Authorization: `Client-ID ${U}`, 'Accept-Version': 'v1' } });
  if (!r.ok) { console.log(id, 'api', r.status); continue; }
  const j = await r.json();
  await fetch(j.links.download_location, { headers: { Authorization: `Client-ID ${U}` } }); // Unsplash 가이드: 사진을 쓰면 다운로드 지점을 알린다
  const img = await fetch(j.urls.regular);
  writeFileSync(`hi/${id}.jpg`, Buffer.from(await img.arrayBuffer())); console.log(id, j.width, j.height);
}
for (const [id, pid] of Object.entries(PX)) {
  const r = await fetch(`https://pixabay.com/api/?key=${P}&id=${pid}`);
  if (!r.ok) { console.log(id, 'api', r.status); continue; }
  const h = (await r.json()).hits[0];
  const img = await fetch(h.largeImageURL);
  writeFileSync(`hi/${id}.jpg`, Buffer.from(await img.arrayBuffer())); console.log(id, h.imageWidth, h.imageHeight);
}

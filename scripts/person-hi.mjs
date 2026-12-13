// 혼수담 인물 원본 고화질 받기 (임시)
import { mkdirSync, writeFileSync } from 'node:fs';
const P = process.env.PIXABAY_API_KEY;
mkdirSync('hi', { recursive: true });
const r = await fetch(`https://pixabay.com/api/?key=${P}&id=10320402`);
const h = (await r.json()).hits[0];
const img = await fetch(h.largeImageURL);
writeFileSync('hi/honsu.jpg', Buffer.from(await img.arrayBuffer())); console.log('honsu', h.imageWidth, h.imageHeight);

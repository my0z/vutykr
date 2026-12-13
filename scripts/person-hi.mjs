// 노리동 인물 원본 고화질 받기 (임시)
import { mkdirSync, writeFileSync } from 'node:fs';
const U = process.env.UNSPLASH_ACCESS_KEY;
mkdirSync('hi', { recursive: true });
const r = await fetch('https://api.unsplash.com/photos/YxevSjLyWeo', { headers: { Authorization: `Client-ID ${U}`, 'Accept-Version': 'v1' } });
const j = await r.json();
await fetch(j.links.download_location, { headers: { Authorization: `Client-ID ${U}` } });
const img = await fetch(j.urls.regular);
writeFileSync('hi/noridong.jpg', Buffer.from(await img.arrayBuffer())); console.log(j.width, j.height);

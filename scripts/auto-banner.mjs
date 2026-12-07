// 매일 사이트마다 새 배너를 한두 개씩 만든다 (Cloudflare Workers AI 무료 한도 안에서)
// 필요: 환경변수 CLOUDFLARE_API_TOKEN 과 CLOUDFLARE_ACCOUNT_ID, 그리고 playwright (npm i --no-save playwright)
import { readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { korean } from './korean.mjs';
import { chromium } from 'playwright';
import { SITES } from '../sites/index.js';
import { EN } from './product-en.mjs';
import { buildHtml, randomDesign, copyOf, subjOf } from './banner-design.mjs';

const TOKEN = process.env.CLOUDFLARE_API_TOKEN, ACCT = process.env.CLOUDFLARE_ACCOUNT_ID || '709dcc6af36c8ee7b6d3d99e7a9fe422';
const MAX_PER_DAY = Number(process.env.BANNERS_MAX || 3); // 하루에 만드는 배너 수의 상한 (무료 한도 보호)
const KEEP_PER_SITE = 300; // 이전 배너는 지우지 않고 계속 쓴다 (사이트마다 300개가 넘을 때만 가장 오래된 것부터 정리)
const LIST = new URL('../sites/auto-promos.json', import.meta.url);
const OUT = new URL('../public/promo/', import.meta.url);
const ai = (model, init) => fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCT}/ai/run/${model}`, { method: 'POST', headers: { authorization: `Bearer ${TOKEN}`, ...(init.json ? { 'content-type': 'application/json' } : {}) }, body: init.json ? JSON.stringify(init.json) : init.form });
const ONLY = process.env.ONLY, SCHNELL = process.env.IMAGE_MODEL === 'schnell'; // ONLY=사이트 하나만 · IMAGE_MODEL=schnell 이면 상품 단독 사진을 아주 싸게 만든다 (장당 약 170 뉴런)
const pick = a => a[Math.floor(Math.random() * a.length)];
const yymmdd = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(2, 10).replace(/-/g, '');

// 한 장면을 영어 문장으로 만든다 (사람은 육아와 건강과 효도 사이트에서만 쓰고 속옷은 상품만 보여 준다)
async function scene(site, cat) {
  const cfg = site.cats[cat];
  const people = site.id === 'bebepong' ? 'A baby may appear and must be fully clothed and wholesome.'
    : ['mogun', 'mohyo'].includes(site.id) ? 'Show one or two Korean adults such as a Korean senior couple or a Korean middle aged person naturally using or holding the products in a warm home setting. Everyone is fully clothed and the mood is wholesome. No medical equipment on the body.' // 건강과 효도 사이트는 한국인이 나와야 한다
    : 'Do not include any people.';
  const r = await ai('@cf/meta/llama-3.1-8b-instruct', { json: { max_tokens: 90, messages: [
    { role: 'system', content: 'You write one short English sentence describing a realistic lifestyle photograph for a shopping banner. Output only the sentence. No text or logos in the picture.' },
    { role: 'user', content: `Site: ${site.tagline}. Category: ${cat}. Example items: ${cfg.kw.slice(0, 3).join(' ')}. Translate the Korean words into the matching real products and describe a bright attractive scene showing them. ${people} Never describe underwear being worn.` }
  ] } });
  const j = await r.json();
  const t = j.result && j.result.response;
  if (!t) throw new Error('장면 문장 실패 ' + JSON.stringify(j.errors || j).slice(0, 120));
  return t.replace(/\s+/g, ' ').trim();
}

// 한국어 상품 낱말을 영어 상품 이름으로 옮긴다
async function productEn(kw) {
  const r = await ai('@cf/meta/llama-3.1-8b-instruct', { json: { max_tokens: 20, messages: [
    { role: 'system', content: 'Translate the Korean shopping keyword into a short English product noun phrase of 2 to 4 words. Output only the phrase.' },
    { role: 'user', content: kw },
  ] } });
  const t = ((await r.json()).result || {}).response;
  if (!t) throw new Error('상품 이름 번역 실패');
  return t.replace(/[^A-Za-z -]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
}

// FLUX.1 schnell 은 가로세로를 못 정해서 1024 정사각형이 나온다. 상품이 화면을 가득 채우게 요청한다
async function schnellImage(en) {
  const r = await ai('@cf/black-forest-labs/flux-1-schnell', { json: { steps: 8, prompt: `Photorealistic studio product photo of ${en} on a clean bright white background, soft natural light, close-up with the product filling most of the frame and centered, no people, no text, no logo.` } });
  const j = await r.json();
  if (!(j.result && j.result.image)) throw new Error('이미지 실패 ' + JSON.stringify(j.errors || j).slice(0, 160));
  return Buffer.from(j.result.image, 'base64');
}

async function image(text, subj = 'right') {
  const place = { right: 'with the subject on the right side and empty space on the left', left: 'with the subject on the far left side and empty space on the right', center: 'with the subject centered and empty space on both the left and right sides' }[subj];
  const f = new FormData(); f.append('prompt', `Photorealistic candid photo. ${korean(text)} Natural soft light shallow depth of field wide composition ${place}.`); f.append('width', '1344'); f.append('height', '768');
  const r = await ai('@cf/black-forest-labs/flux-2-klein-9b', { form: f });
  if ((r.headers.get('content-type') || '').startsWith('image/')) return Buffer.from(await r.arrayBuffer());
  const j = await r.json();
  if (!(j.result && j.result.image)) throw new Error('이미지 실패 ' + JSON.stringify(j.errors || j).slice(0, 160));
  return Buffer.from(j.result.image, 'base64');
}

async function shoot(browser, site, cat, photo, narrow, design) {
  const w = narrow ? 960 : 1920, h = narrow ? 300 : 240;
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  await p.setContent(buildHtml(site, cat, photo.toString('base64'), narrow, design));
  const png = await p.screenshot({ type: 'png' });
  const webp = await p.evaluate(async b64 => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return (await new Promise(r => c.toBlob(r, 'image/webp', 0.84)).then(b => b.arrayBuffer().then(x => btoa(String.fromCharCode(...new Uint8Array(x)))))); }, png.toString('base64'));
  await p.close();
  return Buffer.from(webp, 'base64');
}

const list = JSON.parse(readFileSync(LIST, 'utf8'));
const ids = Object.keys(SITES).filter(id => !SITES[id].draft && !SITES[id].noBanner).sort(() => Math.random() - 0.5);
const extra = new Set(ids.filter(() => Math.random() < 0.33)); // 일부 사이트는 두 개
let plan = ONLY ? Array(MAX_PER_DAY).fill(ONLY) : SCHNELL ? ids.slice(0, MAX_PER_DAY) : // schnell 은 사이트마다 한 장씩
   ids.flatMap(id => extra.has(id) ? [id, id] : [id]).slice(0, MAX_PER_DAY);
const catOrder = {};
const browser = await chromium.launch();
let made = 0; const day = yymmdd(); const used = new Set(list.map(x => x.id));
for (const id of plan) {
  const site = SITES[id];
  try {
    let cat, text, design, subj, photo;
    if (SCHNELL) { // 상품 단독 사진: 카테고리를 돌아가며 대표 낱말 하나씩 (밝은 카드 배치만 쓴다)
      const cats = (catOrder[id] ||= Object.keys(site.cats).sort(() => Math.random() - 0.5));
      cat = cats[made % cats.length];
      text = (EN[id] && EN[id][cat] && pick(EN[id][cat])) || await productEn(pick(site.cats[cat].kw)); // 미리 적어 둔 영어 이름을 먼저 쓴다
      photo = await schnellImage(text);
      design = { ...randomDesign(pick(['light', 'circle'])), contain: true }; subj = 'center';
    } else {
      cat = pick(Object.keys(site.cats));
      text = await scene(site, cat);
      design = randomDesign(); subj = subjOf(design.layout);
      photo = await image(text, subj);
    }
    let n = 1, bid; do { bid = `${id[0]}${day}${n++}${subj === 'left' ? 'L' : ''}`; } while (used.has(bid)); // 끝 L = 상품이 왼쪽 (광고 표시를 오른쪽 아래로)
    writeFileSync(new URL(`${bid}-w.webp`, OUT), await shoot(browser, site, cat, photo, false, design));
    writeFileSync(new URL(`${bid}-n.webp`, OUT), await shoot(browser, site, cat, photo, true, design));
    used.add(bid);
    list.push({ id: bid, site: id, text: copyOf(site, cat, design).title, url: `${site.host}/c/${encodeURIComponent(cat)}` });
    made++; console.log('만듦', bid, cat, design.layout, design.btn, '|', text.slice(0, 60));
  } catch (e) { console.log('실패', id, e.message); if (/quota|limit|429|10000|capacity/i.test(e.message)) break; }
}
await browser.close();
// 오래된 자동 배너 정리
const bySite = {};
for (const b of list) (bySite[b.site] ||= []).push(b);
const keep = [];
for (const arr of Object.values(bySite)) { arr.sort((a, b) => a.id.localeCompare(b.id)); for (const old of arr.slice(0, Math.max(0, arr.length - KEEP_PER_SITE))) for (const s of ['w', 'n']) { const f = new URL(`${old.id}-${s}.webp`, OUT); if (existsSync(f)) rmSync(f); } keep.push(...arr.slice(-KEEP_PER_SITE)); }
writeFileSync(LIST, JSON.stringify(keep, null, 1) + '\n');
console.log('오늘 만든 배너', made);
if (!made) process.exit(1);

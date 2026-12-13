// Pixabay 무료 사진으로 배너를 만든다 (이미지 생성 AI 를 쓰지 않아 뉴런 비용이 0 이다)
// 필요: PIXABAY_API_KEY 와 playwright. 환경변수 COUNT (기본 60) 로 전체 장수를 정한다.
// 관련성: 카테고리 대표 낱말로 한국어 검색하고 사진 태그에 그 낱말이 들어 있어야 쓴다. 사람이 나오는 사진은 뺀다.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { chromium } from 'playwright';
import { SITES } from '../sites/index.js';
import { buildHtml, randomDesign, copyOf } from './banner-design.mjs';

const KEY = process.env.PIXABAY_API_KEY;
if (!KEY) { console.log('PIXABAY_API_KEY 없음'); process.exit(1); }
const COUNT = Number(process.env.COUNT || 60);
const LIST = new URL('../sites/auto-promos.json', import.meta.url);
const USED = new URL('../sites/stock-used.json', import.meta.url);
const OUT = new URL('../public/promo/', import.meta.url);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => [...a].sort(() => Math.random() - 0.5);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const day = new Date(Date.now() + 9 * 3600e3).toISOString().slice(2, 10).replace(/-/g, '');
// 왼쪽이 색 바탕이고 글자가 들어가는 배치만 쓴다 (사진 위치를 알 수 없으므로 사진이 왼쪽인 배치는 뺀다)
const LAYOUTS = ['split', 'full', 'light', 'slant', 'glass', 'circle'];
// 뜻이 여러 가지라 엉뚱한 사진이 나오는 낱말은 쓰지 않고 이 검색어로 바꾼다 (카테고리 이름 기준)
const QMAP = {
  // 뷰티 혼: 웨딩 준비 사진용
  신부뷰티: ['화장품', '립스틱', '향수'], 헤어액세서리: ['진주', '머리핀', '티아라'], 웨딩슈즈: ['구두', '하이힐', '웨딩'], 웨딩이너: ['드레스', '웨딩드레스', '레이스'], 한복예단: ['한복', '폐백', '전통'],
  청첩답례: ['청첩장', '선물상자', '편지'], 웨딩소품: ['웨딩', '부케', '반지'], 신혼여행: ['캐리어', '여행', '여권'], 신혼가전: ['가전제품', '로봇청소기', '밥솥'], 신혼침구식기: ['침구', '이불', '그릇'],
  // 건강식품과 시니어 사이트(제품 사진용): 제품 이름은 사진이 적으니 가까운 사물 낱말로 찾는다
  종합비타민: ['비타민', '영양제', '오렌지'], 유산균: ['요거트', '프로바이오틱스', '유산균'], 오메가3: ['오메가3', '연어', '피쉬오일'], 루테인눈건강: ['눈', '안경', '블루베리'],
  홍삼인삼: ['홍삼', '인삼', '인삼차'], 콜라겐: ['콜라겐', '화장품', '스킨케어'], 관절뼈: ['칼슘', '우유', '영양제'], 다이어트보조: ['샐러드', '단백질', '체중계'],
  안마기: ['마사지', '안마', '마사지기'], 보행안전: ['지팡이', '보행기', '휠체어'], 혈압혈당: ['혈압계', '체온계', '청진기'], 돋보기시력: ['돋보기', '안경', '독서'],
  온열보온: ['전기장판', '담요', '핫팩'], 보청청각: ['보청기', '헤드폰', '이어폰'], 효도선물: ['선물', '선물상자', '꽃바구니'], 생활편의: ['약통', '시계', '달력'],
  관상어: ['열대어', '수족관', '금붕어'], 메이크업: ['화장품', '립스틱', '아이섀도'],
  // 육아 사이트: 사람이 나오는 사진은 거르므로 용품 하나만 찍힌 사진이 나오는 낱말로 찾는다
  기저귀물티슈: ['기저귀', '물티슈'], 분유이유식: ['이유식', '분유'], 수유용품: ['젖병', '유축기'], 유모차카시트: ['유모차', '카시트'],
  아기침구가구: ['아기 침대', '요람', '아기 이불'], 장난감완구: ['딸랑이', '모빌', '치발기', '곰인형', '블록 장난감', '장난감 자동차'],
  아기옷: ['아기 옷', '배냇저고리', '아기 양말', '아기 신발'], 목욕스킨케어: ['아기 로션', '비누', '욕조'], 이유식용품: ['아기 숟가락', '빨대컵', '식판', '하이체어'],
  안전용품: ['안전문', '아기 안전'], 외출용품: ['아기띠', '기저귀 가방', '아기 신발'], 신생아용품: ['속싸개', '손수건', '아기 양말'], 건강위생: ['체온계', '가습기', '손톱가위'],
  바디헤어: ['바디워시', '바디로션', '헤어 에센스'], 장신구: ['목걸이', '귀걸이', '팔찌'],
  // 존이 추천하는 살림템(mohon)과 노리동의 반려로봇: 낱말 하나로 찾아야 태그와 맞는다
  '1인주방': ['주방', '냄비', '프라이팬'], 주방용품: ['식기', '접시', '컵'], 소형가전: ['믹서', '전기포트', '토스터'], 수납정리: ['수납', '선반', '정리'], 청소세탁: ['청소', '세탁', '빨래'], 침구패브릭: ['침구', '이불', '베개'], 욕실용품: ['욕실', '샤워', '수건'], 간편식: ['라면', '도시락', '컵밥'], 원룸인테리어: ['인테리어', '조명', '소파'], 안전방범: ['자물쇠', '도어락', '열쇠'],
  반려로봇: ['로봇', '장난감 로봇', '인공지능'],
};
const AMBIG = new Set(['쿠션', '어항', '팩', '배', '차', '밤', '눈', '물']);
const PEOPLE = /사람|여성|여자|남성|남자|소녀|소년|아기|아이|어린이|유아|모델|얼굴|커플|가족|엄마|아빠|초상|신부|신랑|사진가|인물|girl|boy|woman|women|man|men|baby|child|kid|people|person|portrait|face|model|couple|family/i;

async function search(q) {
  const u = `https://pixabay.com/api/?key=${KEY}&q=${encodeURIComponent(q)}&lang=ko&image_type=photo&orientation=horizontal&min_width=1600&safesearch=true&order=popular&per_page=40`;
  const r = await fetch(u);
  if (r.status === 429) throw new Error('Pixabay 요청 한도 (429)');
  if (!r.ok) throw new Error('Pixabay ' + r.status);
  return (await r.json()).hits || [];
}

// 모든 사이트는 한국인이 나오는 사진도 섞는다 — 사용자 규칙: 사람은 한국인 중심으로 찾는다 (태그에 한국이나 아시아가 있는 사진만 쓴다)
const PQ = {
  mogun: ['한국 운동', '한국 요리', '한국 건강', '한국 중년', '한국 식사'], honsu: ['한국 신부', '한국 결혼식', '한국 웨딩', '한국 신혼부부', '한국 한복', '한국 신혼여행'], mohon: ['한국 자취', '한국 원룸', '한국 요리', '한국 청소', '한국 혼밥', '한국 인테리어'], mohyo: ['한국 노인', '한국 할머니', '한국 할아버지', '한국 노부부', '한국 시니어'],
  vuty: ['한국 여성 스킨케어', '한국 여성 선크림', '한국 여성 세안', '한국 여성 화장', '한국 여성 헤어', '한국 여성 바디케어', '한국 여성 패션', '한국 여성 신발', '한국 여성 가방', '한국 여성 액세서리'], bodcar: ['한국 자동차 정비', '한국 타이어', '한국 엔진오일', '한국 배터리', '한국 블랙박스', '한국 전기차', '한국 차박', '한국 캠핑카', '한국 세차', '한국 운전', '한국 드라이브', '한국 주유'],
  seareal: ['한국 낚시', '한국 낚시대', '한국 갯벌', '한국 수산시장', '한국 조개', '한국 해산물', '한국 어부', '한국 해변', '한국 스노클링', '한국 서핑', '한국 카약'], zakgong: ['한국 전동공구', '한국 수공구', '한국 목공', '한국 용접', '한국 작업자', '한국 정원 가꾸기', '한국 수리', '한국 작업'],
  pemily: ['한국 강아지 사료', '한국 고양이 간식', '한국 반려견 산책', '한국 고양이 놀이', '한국 강아지 목욕', '한국 강아지', '한국 고양이', '한국 반려동물'], noridong: ['한국 어린이 블록', '한국 어린이 인형', '한국 어린이 보드게임', '한국 어린이 소꿉놀이', '한국 어린이 그림', '한국 어린이 물놀이', '한국 어린이 장난감', '한국 가족 놀이'],
  moban: ['한국 반찬', '한국 김치', '한국 나물', '한국 찌개', '한국 젓갈', '한국 고기', '한국 생선', '한국 도시락', '한국 전', '한국 김', '한국 요리', '한국 음식'],
};
const PEOPLE_SITES = new Set(Object.keys(PQ));
const KOR = /한국|korea|아시아|asian/i;
function relevantPeople(hit, q) {
  const tags = String(hit.tags || '').replace(/\s/g, '');
  const HUM = /사람|여성|여자|남성|남자|노인|할머니|할아버지|어르신|부부|가족|어린이|아이|소녀|소년|엄마|아빠|어부|작업자|운전자|woman|women|man|men|girl|boy|senior|elderly|family|child|people|person|couple/i;
  const NOSC = /항공|드론|풍경|도시 풍경|스카이라인|사원|궁전|등대|마을|일몰|일출|산|aerial|drone|landscape|cityscape|skyline|temple|palace|lighthouse|village|sunset/i;
  return KOR.test(tags) && HUM.test(tags) && !NOSC.test(tags) && q.split(/\s+/).filter(t => t.length >= 2 && !/^한국|^아시아/.test(t)).some(t => tags.includes(t));
}
// 검색어 낱말이 태그에 들어 있고 사람 태그가 없는 사진만 고른다
function relevant(hit, q) {
  const tags = String(hit.tags || '').replace(/\s/g, '');
  if (PEOPLE.test(String(hit.tags || ''))) return false;
  const toks = q.split(/\s+/).map(t => t.replace(/\s/g, '')).filter(t => t.length >= 2);
  return toks.length > 0 && toks.every(t => tags.includes(t)); // 낱말이 모두 태그에 있어야 한다
}

async function download(hit) {
  const url = hit.fullHDURL || hit.largeImageURL;
  const r = await fetch(url);
  if (!r.ok) throw new Error('사진 내려받기 ' + r.status);
  return Buffer.from(await r.arrayBuffer());
}

async function shoot(browser, site, cat, photo, narrow, design) {
  const w = narrow ? 960 : 1920, h = narrow ? 300 : 240;
  const p = await browser.newPage({ viewport: { width: w, height: h } });
  await p.setContent(buildHtml(site, cat, photo.toString('base64'), narrow, design));
  const png = await p.screenshot({ type: 'png' });
  const webp = await p.evaluate(async b64 => { const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; c.getContext('2d').drawImage(im, 0, 0); return c.toDataURL('image/webp', 0.82).split(',')[1]; }, png.toString('base64'));
  await p.close();
  return Buffer.from(webp, 'base64');
}

const list = JSON.parse(readFileSync(LIST, 'utf8'));
const usedPhotos = new Set(existsSync(USED) ? JSON.parse(readFileSync(USED, 'utf8')) : []);
const usedIds = new Set(list.map(x => x.id));
const siteIds = Object.keys(SITES).filter(id => !SITES[id].draft && !SITES[id].noBanner);
// QUOTA="사이트:장수,..." 로 사이트마다 장수를 따로 정한다 (없으면 COUNT 를 똑같이 나눈다)
const quota = Object.fromEntries((process.env.QUOTA || '').split(',').filter(Boolean).map(x => x.split(':')).map(([k, v]) => [k, Number(v)]));
const perDefault = Math.ceil(COUNT / siteIds.length);
const browser = await chromium.launch();
let made = 0, stop = false;

for (const id of siteIds) {
  const site = SITES[id];
  const per = quota[id] ?? perDefault;
  if (!per) continue;
  const cats = shuffle(Object.keys(site.cats));
  let got = 0, tries = 0;
  while (got < per && tries < cats.length * 5 && !stop) {
    const cat = cats[tries % cats.length];
    const kws = (QMAP[cat] || site.cats[cat].kw).filter(k => !AMBIG.has(k));
    let q = kws[Math.floor(tries / cats.length) % kws.length]; // 같은 카테고리를 다시 만나면 다른 대표 낱말로 찾는다
    const peopleMode = PEOPLE_SITES.has(id) && cat !== '속옷' && Math.random() < 0.7; // 모든 사이트가 열에 일곱은 한국인이 나오는 사진으로 찾는다
    if (peopleMode) q = pick(PQ[id]);
    tries++;
    try {
      let hits = (await search(q)).filter(h => !usedPhotos.has(h.id) && (peopleMode ? relevantPeople(h, q) : relevant(h, q)));
      if (peopleMode && !hits.length) { // 한국인 사진이 없으면 같은 낱말을 아시아인으로 바꿔 다시 찾는다 (사용자 규칙)
        await sleep(700); q = q.replace(/한국/g, '아시아');
        hits = (await search(q)).filter(h => !usedPhotos.has(h.id) && relevantPeople(h, q));
      }
      await sleep(700);
      if (!hits.length) { console.log('관련 사진 없음', id, cat, q); continue; }
      const hit = pick(hits.slice(0, 8));
      const photo = await download(hit);
      let n = 1, bid; do { bid = `${id[0]}${day}${n++}P`; } while (usedIds.has(bid)); // 끝 P = 무료 사진 (AI 표시 없이 광고 표시만)
      const design = { ...randomDesign(pick(LAYOUTS)), px: '50%' };
      writeFileSync(new URL(`${bid}-w.webp`, OUT), await shoot(browser, site, cat, photo, false, design));
      writeFileSync(new URL(`${bid}-n.webp`, OUT), await shoot(browser, site, cat, photo, true, design));
      usedIds.add(bid); usedPhotos.add(hit.id);
      list.push({ id: bid, site: id, text: copyOf(site, cat, design).title, url: `${site.host}/c/${encodeURIComponent(cat)}`, src: `pixabay:${hit.id}`, q });
      got++; made++;
      console.log('만듦', bid, cat, design.layout, '|', q, '|', String(hit.tags).slice(0, 50));
    } catch (e) { console.log('실패', id, e.message); if (/429|한도/.test(e.message)) stop = true; }
  }
  console.log(id, got + '/' + per);
}
await browser.close();
writeFileSync(LIST, JSON.stringify(list, null, 1) + '\n');
writeFileSync(USED, JSON.stringify([...usedPhotos]) + '\n');
console.log('만든 배너', made);
if (!made) process.exit(1);

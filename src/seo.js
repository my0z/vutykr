// SEO와 AEO 공용 모듈: 메타태그 JSON-LD 서버 렌더링 sitemap robots llms.txt
import MEDIA_BLOCK from '../sites/blog-media-block.json' with { type: 'json' };
import { DISC, SITES, ADS } from '../sites/index.js';
import { indexNowKey } from './indexnow.js';
import { legalPage, siteMail } from './legal.js';
import { faqChat } from './faqchat.js';
import { aboutVuty } from './about-vuty.js';

// 사이트 설정을 받아 그 사이트의 서버 렌더링과 sitemap과 robots와 llms.txt를 만든다
export function createSeo(SITE) {
const GUIDE = Object.fromEntries(Object.entries(SITE.cats).map(([c, v]) => [c, v.tips]));

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ld = o => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...o }).replace(/</g, '\\u003c')}</script>`;
const abs = p => (/^https?:/.test(p) ? p : SITE.host + p);
const won = n => (n ? `${n}원` : '가격 확인');
const catUrl = c => `/c/${encodeURIComponent(c)}`;

let cache = { t: 0, v: null };
async function load(env) {
  if (Date.now() - cache.t < 60000) return cache.v;
  let v = null;
  try { v = JSON.parse((await env.DATA.get('products', { cacheTtl: 60 })) || 'null'); } catch (e) {}
  if (v && v.products) v.products = v.products.filter(p => p.category in SITE.cats); // 정의 안 된 분야 상품은 색인과 사이트맵에서 뺀다
  cache = { t: Date.now(), v };
  return v;
}

function product(p) {
  const o = { '@type': 'Product', name: p.name, url: abs('/item/' + p.id) }; // 상품 주소는 상품 정보 페이지로 둔다 (짧은 링크는 noindex) · category 는 구글이 정한 상품 분류 값이 아니면 오류로 봐서 넣지 않는다
  if (p.image) o.image = p.image;
  o.description = `${p.name} ${p.price ? fmt(p.price) + '원' : ''} ${p.category || ''} 인기 상품 정보`.replace(/\s+/g, ' ').trim();
  const br = brandOf(p.name);
  if (br && br.length >= 2 && !/^\d/.test(br) && !GEN.has(br)) o.brand = { '@type': 'Brand', name: br };
  if (p.price) o.offers = { '@type': 'Offer', priceCurrency: 'KRW', price: p.price, url: abs('/item/' + p.id), availability: 'https://schema.org/InStock' };
  return o;
}
const itemList = (list, name) => ({
  '@type': 'ItemList', name,
  itemListElement: list.map((p, i) => ({ '@type': 'ListItem', position: i + 1, item: product(p) }))
});
const crumbs = items => ld({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: abs(u) }))
});
const faqLd = (faq = SITE.faq) => ld({
  '@type': 'FAQPage',
  mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }))
});
// 검색엔진용 목록은 상품 본문 페이지로 잇는다 (방문자가 보는 화면의 상품 링크는 쿠팡으로 바로 간다)
const RK = p => (p.rocket ? ' <span class="rk" style="color:#0a7d4f;font-size:.85em">로켓배송</span>' : '');
const rfirst = a => { const w = p => (p.rocket === 1 ? 0 : p.rocket === 0 ? 2 : 1); return a.map((p, i) => [p, i]).sort((x, y) => w(x[0]) - w(y[0]) || x[1] - y[1]).map(x => x[0]); }; // 로켓배송을 앞에 둔다 (모르는 상품은 가운데 · 같은 그룹 안에서는 원래 인기 순서 그대로)
const li = list => `<ul>${list.map(p => `<li><a href="/item/${esc(p.id)}">${esc(p.name)}</a> ${won(p.price)}${RK(p)}</li>`).join('')}</ul>`;
const faqHtml = (faq = SITE.faq) => `<section class="faq"><h2>자주 묻는 질문</h2>${faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</section>`;
// 분야마다 질문과 답을 만든다 (검색엔진과 AI 답변이 그대로 가져갈 수 있게 짧고 분명한 문장으로 쓴다)
const catFaq = c => {
  const cfg = SITE.cats[c];
  return [
    { q: `${c} 고를 때 무엇을 확인하나요`, a: (cfg.tips || []).join(' ') },
    { q: `${c} 인기 순위는 어떻게 정하나요`, a: `쿠팡의 판매 데이터와 인기 순위를 기준으로 상품을 모아 ${SITE.refresh} 같은 상품은 중복 없이 한 번만 보여 드립니다.` },
    { q: `${c} 가격은 실시간인가요`, a: '쿠팡 기준으로 주기적으로 갱신되며 실제 가격과 재고는 쿠팡에서 바뀔 수 있으니 구매 전에 꼭 확인하세요.' },
    { q: `${c} 상품은 어디서 구매하나요`, a: `상품을 누르면 안내 페이지를 거쳐 쿠팡으로 이동하며 구매와 배송과 교환과 환불은 쿠팡에서 직접 처리합니다. ${SITE.name} 사이트는 상품을 소개만 하는 사이트입니다.` }
  ];
};
const nav = () => `<nav><a href="/">홈</a> <a href="/all">전체 상품</a> <a href="/blog">블로그</a> <a href="/log">가격 소식</a> <a href="/premium">고가 비교</a> ${Object.keys(SITE.cats).map(c => `<a href="${catUrl(c)}">${esc(c)}</a>`).join(' ')}</nav>`;

const guideUrl = c => '/guide/' + encodeURIComponent(c);
const hasGuide = c => !!(SITE.guides && SITE.guides[c]);


// ---------- 주제 모음 페이지: 분야의 검색 낱말과 가격대마다 실제 상품 데이터로 만든다 (/t/분야/낱말 또는 p0~p3) ----------
const NORM = s => String(s || '').toLowerCase().replace(/\s+/g, '');
const BANDS = [[0, 10000, '1만원 이하'], [10000, 30000, '1만원 이상 3만원 미만'], [30000, 50000, '3만원 이상 5만원 미만'], [50000, 1e12, '5만원 이상']];
const TMIN = 6; // 상품이 이만큼 안 되면 페이지를 만들지 않는다 (얇은 글 방지)
const GEN = new Set(['프리미엄', '국내산', '국산', '고급', '대용량', '무선', '충전식', '휴대용', '신형', '대형', '소형', '정품', '일본', '한국', '프로', '미니', '슈퍼', '울트라', '스마트', '더', '뉴', '새로운', '올인원', '다용도', '실리콘']);
const brandOf = n => String(n || '').replace(/^\s*[\[(][^\])]*[\])]\s*/, '').split(/\s+/)[0].replace(/[^0-9a-zA-Z가-힣]/g, '');
const isBrand = (c, b) => { if (!b || b.length < 2 || /^\d/.test(b) || GEN.has(b)) return false; const stop = NORM(c + ' ' + ((SITE.cats[c].kw || []).join(' '))); return !stop.includes(NORM(b)) && !/^(강아지|고양이|아기|유아|여성|남성|신생아|아동|어린이|초등|주방|욕실|차량|자동차|낚시|캠핑)/.test(b); };
const topicUrl = (c, k) => `/t/${encodeURIComponent(c)}/${encodeURIComponent(k)}`;
const UP = [10000, 20000, 30000, 50000, 100000];
const topicLabel = (c, k) => { if (c === '시즌') return k; let m2; if (k === 'r') return `${c} 로켓배송`; if (k === 'h') return `${c} 10만원 이상 프리미엄`; if ((m2 = /^(.+)@(u(\d+)|r|h)$/.exec(k))) return m2[3] ? `${m2[1]} ${m2[3] / 10000}만원 이하` : m2[2] === 'h' ? `${m2[1]} 10만원 이상 프리미엄` : `${m2[1]} 로켓배송`; if (k.startsWith('a:')) return `${k.slice(2).split('|').join(' 대 ')} ${c} 비교`; const m = /^p([0-3])$/.exec(k); return m ? `${c} ${BANDS[m[1]][2]}` : k.startsWith('b:') ? `${k.slice(2)} ${c}` : k; };
const SEASON = '시즌';
const seasonDef = k => (SITE.seasons || []).find(x => x.k === k);
function topicItems(list, c, k) {
  if (c === SEASON) { // 시기별 모음: 분야에 상관없이 이름에 낱말이 있는 상품을 모은다
    const def = seasonDef(k);
    if (!def) return null;
    const re = new RegExp(def.re, 'i');
    const out = list.filter(p => p.price && re.test(p.name)).slice(0, 60);
    return out.length >= TMIN ? out : null;
  }
  if (!SITE.cats[c]) return null;
  const inCat = list.filter(p => p.category === c && p.price);
  let out;
  const bm = /^p([0-3])$/.exec(k);
  let cm;
  const kwOut = kw => { const toks = kw.split(/\s+/).map(NORM).filter(Boolean); return inCat.filter(p => toks.every(t => NORM(p.name).includes(t))); };
  if (k === 'r') out = inCat.filter(p => p.rocket === 1);
  else if (k === 'h') out = inCat.filter(p => p.price >= 100000);
  else if ((cm = /^(.+)@(u(\d+)|r|h)$/.exec(k))) {
    if (!((SITE.cats[c].kw || []).includes(cm[1]))) return null;
    const base = kwOut(cm[1]);
    out = cm[3] ? base.filter(p => p.price <= Number(cm[3])) : cm[2] === 'h' ? base.filter(p => p.price >= 100000) : base.filter(p => p.rocket === 1);
    if (out.length >= base.length) return null; // 기본 모음과 같으면 만들지 않는다
  } else if (k.startsWith('a:')) {
    const [x, y] = k.slice(2).split('|');
    if (!isBrand(c, x) || !isBrand(c, y)) return null;
    out = inCat.filter(p => { const b = brandOf(p.name); return b === x || b === y; });
    if (!out.some(p => brandOf(p.name) === x) || !out.some(p => brandOf(p.name) === y)) return null;
  } else if (bm) { const [lo, hi] = BANDS[bm[1]]; out = inCat.filter(p => p.price >= lo && p.price < hi); }
  else if (k.startsWith('b:')) {
    const b = k.slice(2);
    if (!isBrand(c, b)) return null;
    out = inCat.filter(p => brandOf(p.name) === b);
  } else {
    if (!((SITE.cats[c].kw || []).includes(k))) return null;
    const toks = k.split(/\s+/).map(NORM).filter(Boolean);
    out = inCat.filter(p => toks.every(t => NORM(p.name).includes(t)));
  }
  if (out.length < TMIN || (!cm && !k.startsWith('a:') && out.length > inCat.length * 0.9)) return null; // 분야 전체와 거의 같으면 따로 만들 이유가 없다
  return out;
}
const TL = new WeakMap();
function topicList(list) {
  if (TL.has(list)) return TL.get(list);
  const out = [];
  for (const d of SITE.seasons || []) { const it = topicItems(list, SEASON, d.k); if (it) out.push({ c: SEASON, k: d.k, n: it.length }); }
  for (const c of Object.keys(SITE.cats)) {
    const bc = {};
    for (const p of list) if (p.category === c && p.price) { const b = brandOf(p.name); if (b) bc[b] = (bc[b] || 0) + 1; }
    const brands = Object.keys(bc).filter(b => bc[b] >= TMIN).sort((a, b) => bc[b] - bc[a]).map(b => 'b:' + b);
    const top = brands.slice(0, 5).map(b => b.slice(2)), pairs = [];
    for (let i = 0; i < top.length; i++) for (let j = i + 1; j < top.length; j++) pairs.push('a:' + top[i] + '|' + top[j]);
    // 10만원 이상 상품이 2개 이상인 브랜드끼리도 비교 쌍을 만든다 (고가 상품이 수익 핵심)
    const hc = {};
    for (const p of list) if (p.category === c && p.price >= 100000) { const b = brandOf(p.name); if (b) hc[b] = (hc[b] || 0) + 1; }
    const hot = Object.keys(hc).filter(b => hc[b] >= 2 && bc[b] >= TMIN).sort((a, b) => hc[b] - hc[a]).slice(0, 6);
    for (let i = 0; i < hot.length; i++) for (let j = i + 1; j < hot.length; j++) { const a = 'a:' + hot[i] + '|' + hot[j], z = 'a:' + hot[j] + '|' + hot[i]; if (!pairs.includes(a) && !pairs.includes(z)) pairs.push(a); }
    const kws = SITE.cats[c].kw || [];
    for (const k of [...kws, ...brands, 'p0', 'p1', 'p2', 'p3', 'r', 'h', ...kws.flatMap(w => [...UP.map(n => w + '@u' + n), w + '@r', w + '@h']), ...pairs]) {
      const it = topicItems(list, c, k);
      if (it) out.push({ c, k, n: it.length });
    }
  }
  TL.set(list, out);
  return out;
}
const median = a => { const b = [...a].sort((x, y) => x - y), m = b.length >> 1; return b.length % 2 ? b[m] : Math.round((b[m - 1] + b[m]) / 2); };
function buildTopic(c, k, list) {
  const items = topicItems(list, c, k);
  if (!items) return null;
  const season = c === SEASON, sdef = season ? seasonDef(k) : null, cfg = season ? { intro: sdef.lead || '', tips: sdef.tips || [] } : SITE.cats[c];
  const label = topicLabel(c, k), now = new Date(Date.now() + 9 * 3600e3), ym = `${now.getUTCFullYear()}년 ${now.getUTCMonth() + 1}월`;
  const prices = items.map(p => p.price), mn = Math.min(...prices), mx = Math.max(...prices), md = median(prices);
  const cheap = [...items].sort((a, b) => a.price - b.price).slice(0, 5);
  const top = items.slice(0, 10);
  const units = items.map(p => ({ p, u: unitPrice(p.name, p.price) })).filter(x => x.u).slice(0, 5);
  const dist = BANDS.map(([lo, hi, nm]) => [nm, items.filter(p => p.price >= lo && p.price < hi).length]).filter(x => x[1]);
  const rel = topicList(list).filter(t => t.c === c && t.k !== k).slice(0, 8);
  const tip = (cfg.tips || []).map(t => `<li>${esc(t)}</li>`).join('');
  const title = `${label} 추천 가격 비교 TOP${Math.min(10, items.length)} ${ym} | ${SITE.name}`;
  const desc = `${label} 상품 ${items.length}개를 쿠팡 판매 데이터로 비교했습니다. 최저가 ${fmt(mn)}원 중간 가격 ${fmt(md)}원 최고가 ${fmt(mx)}원이고 인기 순위와 가격대별 분포를 ${ym} 기준으로 정리했습니다`.slice(0, 160);
  const faq = [
    { q: `${label} 가장 싼 상품은 얼마인가요`, a: `${ym} 이 사이트에 담긴 ${items.length}개 중 가장 낮은 쿠팡 판매가는 ${fmt(mn)}원(${cheap[0].name.slice(0, 40)})입니다. 가격은 수시로 바뀌니 구매 전에 쿠팡에서 확인하세요.` },
    { q: `${label} 평균 가격대는 어떻게 되나요`, a: `중간 가격은 ${fmt(md)}원이고 ${fmt(mn)}원에서 ${fmt(mx)}원까지 분포합니다. ${dist.map(([nm, n]) => `${nm} ${n}개`).join(' ')}.` },
    { q: `${label} 인기 상품은 무엇인가요`, a: `쿠팡 인기 순위 기준 1위는 ${top[0].name.slice(0, 50)}입니다. 아래 목록에서 인기 순서대로 확인할 수 있습니다.` }
  ];
  const body = `<article class="ip gd ssr" data-cat="${esc(c)}">
<nav class="crumb"><a href="/">홈</a> › ${season ? '<span>시즌 추천</span>' : `<a href="${catUrl(c)}">${esc(c)}</a>`} › <span>${esc(label)}</span></nav>
<section><h1>${esc(label)} 추천 가격 비교 (${ym})</h1><p>${esc(label)} 상품 ${items.length}개를 쿠팡 판매 데이터로 모았습니다. 가장 싼 상품은 ${fmt(mn)}원 중간 가격은 ${fmt(md)}원 가장 비싼 상품은 ${fmt(mx)}원입니다. ${esc(cfg.intro || '')}</p></section>
<section><h2>가격대별 분포</h2><table class="ip-table"><tbody>${dist.map(([nm, n]) => `<tr><th>${esc(nm)}</th><td>${n}개</td></tr>`).join('')}</tbody></table></section>
<section><h2>${esc(label)} 인기 순위 TOP${top.length}</h2><ol>${top.map(p => `<li><a href="/item/${esc(p.id)}">${esc(p.name)}</a> ${won(p.price)}${RK(p)}</li>`).join('')}</ol></section>
<section><h2>${esc(label)} 가장 저렴한 상품 TOP${cheap.length}</h2><ol>${cheap.map(p => `<li><a href="/item/${esc(p.id)}">${esc(p.name)}</a> ${won(p.price)}</li>`).join('')}</ol></section>
${units.length ? `<section><h2>단위 가격으로 비교하면</h2><ul class="ip-tips">${units.map(x => `<li><a href="/item/${esc(x.p.id)}">${esc(x.p.name)}</a> ${esc(x.u)}</li>`).join('')}</ul><p class="ip-note">상품명에 적힌 용량으로 계산한 추정값입니다.</p></section>` : ''}
${tip ? `<section><h2>${esc(season ? label : c)} 고를 때 확인할 점</h2><ul class="ip-tips">${tip}</ul>${!season && hasGuide(c) ? `<p><a href="${guideUrl(c)}">${esc(c)} 구매 가이드 전체 보기</a></p>` : ''}</section>` : ''}
${rel.length ? `<section><h2>${esc(season ? '다른 시즌 추천' : c + ' 다른 추천 모음')}</h2><ul class="ip-tips">${rel.map(t => `<li><a href="${topicUrl(t.c, t.k)}">${esc(topicLabel(t.c, t.k))}</a> ${t.n}개</li>`).join('')}</ul></section>` : ''}
<p class="ip-note"><a href="${season ? '/all' : catUrl(c)}">${season ? '전체 상품' : esc(c) + ' 인기 랭킹'} 전체 보기</a> 가격과 재고는 쿠팡에서 바뀔 수 있습니다. ${esc(SITE.name)} 사이트는 상품을 소개만 하는 사이트이며 판매 당사자가 아닙니다.</p>
</article>${faqHtml(faq)}`;
  return {
    title, desc, canonical: abs(topicUrl(c, k)), body,
    ld: [
      crumbs(season ? [['홈', '/'], [label, topicUrl(c, k)]] : [['홈', '/'], [c, catUrl(c)], [label, topicUrl(c, k)]]),
      ld({ '@type': 'CollectionPage', name: `${label} 추천 가격 비교`, url: abs(topicUrl(c, k)), description: desc, inLanguage: 'ko-KR' }),
      ld(itemList(top, `${SITE.name} ${label} 인기 순위`)),
      faqLd(faq)
    ]
  };
}


// ---------- 가격 내림 특가: 최근 14일 최고가보다 5% 이상 싸진 상품 (이 사이트가 기록한 가격 기준) ----------
async function getDrops(env, list) {
  if (!env.DB) return [];
  try {
    const rows = (await env.DB.prepare('SELECT l.pid pid, (SELECT MAX(h.price) FROM price_hist h WHERE h.pid = l.pid AND h.ts > ?) mx, (SELECT COUNT(*) FROM price_hist h2 WHERE h2.pid = l.pid AND h2.ts > ?) cnt FROM price_last l').bind(Date.now() - 14 * 86400e3, Date.now() - 14 * 86400e3).all()).results || [];
    const byId = new Map(list.map(p => [p.id, p]));
    return rows.map(r => { const p = byId.get(String(r.pid)); return p && p.price && r.mx && r.mx > p.price && r.cnt <= 4 ? { p, old: r.mx, cur: p.price, pct: Math.round((r.mx - p.price) / r.mx * 100) } : null; }) // 가격이 오르내림을 자주 반복하거나 한 번에 크게 바뀐 상품은 옵션이 바뀐 것일 수 있어 뺀다
      .filter(x => x && x.pct >= 5 && x.pct <= 30 && x.old - x.cur >= 500).sort((a, b) => (b.p.rocket || 0) - (a.p.rocket || 0) || b.pct - a.pct).slice(0, 40);
  } catch (e) { return []; }
}
function buildDeals(drops, list) {
  if (drops.length < TMIN) return null;
  const now = new Date(Date.now() + 9 * 3600e3), ym = `${now.getUTCFullYear()}년 ${now.getUTCMonth() + 1}월`;
  const title = `가격 내림 특가 TOP${Math.min(10, drops.length)} ${ym} | ${SITE.name}`;
  const desc = `최근 2주 동안 가격이 내린 쿠팡 상품 ${drops.length}개를 모았습니다. 가장 많이 내린 상품은 ${drops.reduce((m, x) => Math.max(m, x.pct), 0)}%이고 이 사이트가 기록한 가격 기준입니다`.slice(0, 150);
  const faq = [
    { q: '가격 내림은 어떻게 계산하나요', a: '이 사이트가 쿠팡 파트너스 데이터를 불러올 때 기록한 가격에서 최근 14일 안의 가장 높은 가격과 지금 가격을 비교합니다. 5% 이상 싸진 상품만 보여 줍니다.' },
    { q: '표시된 가격이 쿠팡 가격과 다를 수 있나요', a: '네 가격과 재고는 수시로 바뀝니다. 기록 시점과 다를 수 있으니 구매 전에 쿠팡에서 최신 가격을 확인하세요.' }
  ];
  const body = `<article class="ip gd ssr"><nav class="crumb"><a href="/">홈</a> › <span>가격 내림 특가</span></nav>
<section><h1>가격 내림 특가 (${ym})</h1><p>최근 2주 동안 가격이 내린 상품 ${drops.length}개를 모았습니다. 로켓배송 상품을 앞에 두었습니다.</p></section>
<section><h2>가격이 내린 상품</h2><table class="ip-table cmp"><thead><tr><th>상품</th><th>이전 최고가</th><th>지금</th><th>내림</th></tr></thead><tbody>${drops.map(x => `<tr><td><a href="/item/${esc(x.p.id)}">${esc(x.p.name)}</a>${RK(x.p)}</td><td>${fmt(x.old)}원</td><td>${fmt(x.cur)}원</td><td>-${x.pct}%</td></tr>`).join('')}</tbody></table></section>
<p class="ip-note">이 사이트가 기록한 가격 기준이며 가격과 재고는 쿠팡에서 바뀔 수 있습니다. ${esc(SITE.name)} 사이트는 상품을 소개만 하는 사이트이며 판매 당사자가 아닙니다.</p></article>${faqHtml(faq)}`;
  return {
    title, desc, canonical: abs('/deals'), body,
    ld: [crumbs([['홈', '/'], ['가격 내림 특가', '/deals']]), ld({ '@type': 'CollectionPage', name: '가격 내림 특가', url: abs('/deals'), description: desc, inLanguage: 'ko-KR' }), ld(itemList(drops.slice(0, 10).map(x => x.p), `${SITE.name} 가격 내림 특가`)), faqLd(faq)]
  };
}

// ---------- 고가 상품 비교: 10만원 이상 상품을 비싼 순으로 모아 비교한다 (수수료가 가격에 비례해 수익 핵심) ----------
function buildPremium(list) {
  const priced = list.filter(p => p.price);
  let items = priced.filter(p => p.price >= 100000), hi = true;
  if (items.length < TMIN) { items = [...priced].sort((a, b) => b.price - a.price).slice(0, 30); hi = false; }
  else items = [...items].sort((a, b) => b.price - a.price).slice(0, 40);
  if (items.length < TMIN) return null;
  const rank = new Map(list.map((p, i) => [p.id, i + 1]));
  const now = new Date(Date.now() + 9 * 3600e3), ym = `${now.getUTCFullYear()}년 ${now.getUTCMonth() + 1}월`;
  const prices = items.map(p => p.price), mn = Math.min(...prices), mx = Math.max(...prices), md = median(prices);
  const label = hi ? '10만원 이상 고가 상품' : '가격이 높은 인기 상품';
  const pop = [...items].sort((a, b) => rank.get(a.id) - rank.get(b.id)).slice(0, 5);
  const cats = Object.keys(SITE.cats).map(c => ({ c, l: items.filter(p => p.category === c).slice(0, 5) })).filter(x => x.l.length >= 2);
  const title = `${label} 비교 TOP${Math.min(10, items.length)} ${ym} | ${SITE.name}`;
  const desc = `${label} ${items.length}개를 비싼 순으로 비교했습니다. 가격은 ${fmt(mn)}원에서 ${fmt(mx)}원까지이고 중간 가격은 ${fmt(md)}원입니다. 인기 순위와 분야별 고가 상품을 ${ym} 기준으로 정리했습니다`.slice(0, 160);
  const faq = [
    { q: '고가 상품은 어떻게 골랐나요', a: hi ? '이 사이트에 담긴 쿠팡 상품 가운데 판매가가 10만원 이상인 상품을 비싼 순으로 보여 줍니다.' : '이 사이트에 담긴 쿠팡 상품 가운데 판매가가 높은 상품을 비싼 순으로 보여 줍니다.' },
    { q: '비싼 상품은 무엇을 확인하고 사야 하나요', a: '모델명과 보증 기간과 설치나 배송 조건을 먼저 확인하세요. 같은 이름이라도 구성과 옵션에 따라 가격이 달라질 수 있습니다.' },
    { q: '표시된 가격이 쿠팡 가격과 다를 수 있나요', a: '네 가격과 재고는 수시로 바뀝니다. 구매 전에 쿠팡에서 최신 가격을 확인하세요.' }
  ];
  const body = `<article class="ip gd ssr"><nav class="crumb"><a href="/">홈</a> › <span>고가 상품 비교</span></nav>
<section><h1>${esc(label)} 비교 (${ym})</h1><p>${esc(label)} ${items.length}개를 비싼 순으로 모았습니다. 가장 싼 상품은 ${fmt(mn)}원 중간 가격은 ${fmt(md)}원 가장 비싼 상품은 ${fmt(mx)}원입니다. 인기 순위를 함께 적어 두었으니 가격과 인기를 같이 비교해 보세요.</p></section>
<section><h2>가격 비교표</h2><table class="ip-table cmp"><thead><tr><th>상품</th><th>분야</th><th>가격</th><th>인기 순위</th></tr></thead><tbody>${items.map(p => `<tr><td><a href="/item/${esc(p.id)}">${esc(p.name)}</a>${RK(p)}</td><td>${esc(p.category || '')}</td><td>${fmt(p.price)}원</td><td>${rank.get(p.id)}위</td></tr>`).join('')}</tbody></table></section>
<section><h2>고가 상품 중 인기 순위 TOP${pop.length}</h2><ol>${pop.map(p => `<li><a href="/item/${esc(p.id)}">${esc(p.name)}</a> ${won(p.price)}${RK(p)}</li>`).join('')}</ol></section>
${cats.map(x => `<section><h2><a href="${catUrl(x.c)}">${esc(x.c)}</a> 고가 상품</h2><ol>${x.l.map(p => `<li><a href="/item/${esc(p.id)}">${esc(p.name)}</a> ${won(p.price)}${RK(p)}</li>`).join('')}</ol></section>`).join('\n')}
<p class="ip-note"><a href="/all">전체 상품 인기 랭킹</a> 가격과 재고는 쿠팡에서 바뀔 수 있습니다. ${esc(SITE.name)} 사이트는 상품을 소개만 하는 사이트이며 판매 당사자가 아닙니다.</p></article>${faqHtml(faq)}`;
  return {
    title, desc, canonical: abs('/premium'), body,
    ld: [crumbs([['홈', '/'], ['고가 상품 비교', '/premium']]), ld({ '@type': 'CollectionPage', name: `${label} 비교`, url: abs('/premium'), description: desc, inLanguage: 'ko-KR' }), ld(itemList(items.slice(0, 10), `${SITE.name} ${label}`)), faqLd(faq)]
  };
}

const UNDER = [30000, 50000, 100000];
const GADGET = /믹서|청소기|스피커|가습기|프로젝터|공기청정|에어프라이어|블루투스|무선\s?충전|건조기|히터|선풍기|제습기|밥솥|전자레인지|모니터|이어폰|헤드폰|태블릿|노트북|전기\s?(?:포트|밥솥|장판|담요|요|히터)|보조\s?배터리|블랙박스|내비/;
const underItems = (list, max) => list.filter(p => p.price && p.price <= max).slice(0, 40); // list 는 인기순이라 앞쪽이 인기 상품이다
const gadgetItems = list => list.filter(p => p.price && GADGET.test(p.name)).slice(0, 40);
const underSpec = (list, max) => ({ items: underItems(list, max), url: '/under/' + max, label: `${max / 10000}만원 이하`, what: '인기 상품', how: `이 사이트에 담긴 쿠팡 상품 가운데 판매가가 ${fmt(max)}원 이하인 상품을 인기 순으로 보여 줍니다.`, others: UNDER.filter(m => m !== max && underItems(list, m).length >= TMIN).map(m => [`/under/${m}`, `${m / 10000}만원 이하`]) });
const gadgetSpec = list => ({ items: gadgetItems(list), url: '/gadgets', label: '가전 디지털', what: '인기 상품', how: '이 사이트에 담긴 쿠팡 상품 가운데 가전과 디지털 기기로 분류되는 상품을 인기 순으로 보여 줍니다.', others: UNDER.filter(m => underItems(list, m).length >= TMIN).map(m => [`/under/${m}`, `${m / 10000}만원 이하`]) });
function buildGroup(list, sp) {
  const { items, url, label, what, how, others } = sp;
  if (items.length < TMIN) return null;
  const rank = new Map(list.map((p, i) => [p.id, i + 1]));
  const now = new Date(Date.now() + 9 * 3600e3), ym = `${now.getUTCFullYear()}년 ${now.getUTCMonth() + 1}월`;
  const prices = items.map(p => p.price), mn = Math.min(...prices), mx = Math.max(...prices), md = median(prices);
  const cats = Object.keys(SITE.cats).map(c => ({ c, l: items.filter(p => p.category === c).slice(0, 4) })).filter(x => x.l.length >= 2);
  const name = `${label} ${what}`, title = `${name} TOP${Math.min(10, items.length)} ${ym} | ${SITE.name}`;
  const desc = `${name} ${items.length}개를 인기 순으로 정리했습니다. 가격은 ${fmt(mn)}원에서 ${fmt(mx)}원까지이고 중간 가격은 ${fmt(md)}원입니다. ${ym} 기준 분야별 추천도 함께 봅니다`.slice(0, 160);
  const faq = [
    { q: `${name}은 어떻게 골랐나요`, a: how },
    { q: '고를 때 무엇을 보면 되나요', a: '모델명과 크기와 구성과 보증 조건을 먼저 확인하세요. 같은 이름이라도 옵션에 따라 가격과 구성이 달라질 수 있습니다.' },
    { q: '표시된 가격이 쿠팡 가격과 다를 수 있나요', a: '네 가격과 재고는 수시로 바뀝니다. 구매 전에 쿠팡에서 최신 가격을 확인하세요.' }
  ];
  const body = `<article class="ip gd ssr"><nav class="crumb"><a href="/">홈</a> › <span>${esc(name)}</span></nav>
<section><h1>${esc(name)} (${ym})</h1><p>${esc(name)} ${items.length}개를 인기 순으로 모았습니다. 가장 싼 상품은 ${fmt(mn)}원 중간 가격은 ${fmt(md)}원 가장 비싼 상품은 ${fmt(mx)}원입니다.</p></section>
<section><h2>인기 순 가격표</h2><table class="ip-table cmp"><thead><tr><th>상품</th><th>분야</th><th>가격</th><th>인기 순위</th></tr></thead><tbody>${items.map(p => `<tr><td><a href="/item/${esc(p.id)}">${esc(p.name)}</a>${RK(p)}</td><td>${esc(p.category || '')}</td><td>${fmt(p.price)}원</td><td>${rank.get(p.id)}위</td></tr>`).join('')}</tbody></table></section>
${cats.map(x => `<section><h2><a href="${catUrl(x.c)}">${esc(x.c)}</a> ${esc(label)}</h2><ol>${x.l.map(p => `<li><a href="/item/${esc(p.id)}">${esc(p.name)}</a> ${won(p.price)}${RK(p)}</li>`).join('')}</ol></section>`).join('\n')}
<p class="ip-note">${others.map(([u, l]) => `<a href="${u}">${l}</a>`).join(' ')} <a href="/premium">고가 비교</a> <a href="/all">전체 상품 인기 랭킹</a> 가격과 재고는 쿠팡에서 바뀔 수 있습니다. ${esc(SITE.name)} 사이트는 상품을 소개만 하는 사이트이며 판매 당사자가 아닙니다.</p></article>${faqHtml(faq)}`;
  return {
    title, desc, canonical: abs(url), body,
    ld: [crumbs([['홈', '/'], [name, url]]), ld({ '@type': 'CollectionPage', name, url: abs(url), description: desc, inLanguage: 'ko-KR' }), ld(itemList(items.slice(0, 10), `${SITE.name} ${name}`)), faqLd(faq)]
  };
}

function route(p) {
  if (p === '/' || p === '/index.html') return { t: 'home' };
  if (p === '/about' || p === '/privacy' || p === '/terms') return { t: 'legal', k: p.slice(1) };
  if (p === '/all') return { t: 'all' };
  if (p === '/deals') return { t: 'deals' };
  if (p === '/premium') return { t: 'premium' };
  if (p === '/gadgets') return { t: 'gadgets' };
  { const um = p.match(/^\/under\/(\d+)$/); if (um && UNDER.includes(Number(um[1]))) return { t: 'under', max: Number(um[1]) }; }
  { const pm = p.match(/^\/blog\/p-(\d{1,20})$/); if (pm) return { t: 'pblog', id: pm[1] }; }
  if (p === '/blog') return { t: 'blogs' };
  { const bm = p.match(/^\/blog\/([a-z0-9-]{1,80})$/); if (bm) { const post = (SITE.blog || []).find(x => x.slug === bm[1]); return post ? { t: 'blog', post } : null; } }
  if (p === '/log') return { t: 'logs' };
  { const lm = p.match(/^\/log\/([a-z0-9-]{1,80})$/); if (lm) return { t: 'log', slug: lm[1] }; }
  const im = p.match(/^\/item\/(\d{1,20})$/);
  if (im) return { t: 'item', id: im[1] };
  const gm = p.match(/^\/guide\/(.+)$/);
  if (gm) {
    let c = '';
    try { c = decodeURIComponent(gm[1]); } catch (e) { return null; }
    if (hasGuide(c)) return { t: 'guide', c };
  }
  const tm = p.match(/^\/t\/([^/]+)\/([^/]+)$/);
  if (tm) {
    let c = '', k = '';
    try { c = decodeURIComponent(tm[1]); k = decodeURIComponent(tm[2]); } catch (e) { return null; }
    if (SITE.cats[c] || (c === '시즌' && SITE.seasons)) return { t: 'topic', c, k };
  }
  const m = p.match(/^\/c\/(.+)$/);
  if (m) {
    let c = '';
    try { c = decodeURIComponent(m[1]); } catch (e) { return null; }
    if (SITE.cats[c]) return { t: 'cat', c };
  }
  return null;
}


const NF = new Intl.NumberFormat('ko-KR');
const fmt = n => NF.format(Number(n));
const mdate = ts => { const d = new Date(ts + 9 * 3600e3); return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`; };

// 상품명에 용량이 하나만 적혀 있을 때만 단위 가격을 추정한다 (묶음 상품은 계산하지 않는다)
function unitPrice(name, price) {
  if (!price) return '';
  const rest = name.replace(/\d+(?:\.\d+)?\s?(?:ml|g|kg|l)\b/gi, ' ');
  if (/\d+\s?(?:개입|개|입|팩|세트|set|매|병|통|ea)|[x×*+]\s?\d/i.test(rest)) return '';
  const m = [...name.matchAll(/(\d+(?:\.\d+)?)\s?(ml|g|kg|l)\b/gi)];
  if (m.length !== 1) return '';
  let v = parseFloat(m[0][1]);
  const u = m[0][2].toLowerCase();
  if (u === 'kg' || u === 'l') v *= 1000;
  if (!v || v < 5) return '';
  return `${Math.round(price / v * 100)}원 (${u === 'ml' || u === 'l' ? '100ml' : '100g'}당)`;
}

function spark(h) {
  if (h.length < 2) return '';
  const W = 640, H = 140, P = 12;
  const ps = h.map(x => x.price), mn = Math.min(...ps), mx = Math.max(...ps), rg = mx - mn || 1;
  const x = i => P + i * (W - 2 * P) / (h.length - 1);
  const y = v => H - P - (v - mn) * (H - 2 * P) / rg;
  const pts = h.map((r, i) => `${x(i).toFixed(1)},${y(r.price).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="spark" role="img" aria-label="가격 변화 그래프"><polyline fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" points="${pts}"/>${h.map((r, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(r.price).toFixed(1)}" r="4" fill="currentColor"/>`).join('')}</svg>`;
}

// 스레드 공유 창 주소: 상품명과 가격과 이 페이지 주소와 대가성 문구를 글 내용으로 채워 준다 (500자 제한 안쪽)
const shareLink = p => /^\/[a-z0-9]{4}$/.test(p.url || '') ? abs(p.url + 's') : abs('/item/' + p.id); // 공유 주소는 단축 주소 (끝에 s: 안내 페이지만 보이고 자동 이동은 없다)
const bandUrl = p => 'https://band.us/plugin/share?body=' + encodeURIComponent(`${String(p.name).slice(0, 80)}${p.price ? ' ' + p.price + '원' : ''}\n${shareLink(p)}`) + '&route=' + encodeURIComponent(shareLink(p));
const shareUrl = p => 'https://www.threads.net/intent/post?text=' + encodeURIComponent(`${String(p.name).slice(0, 100)}${p.price ? ' ' + p.price + '원' : ''}\n${shareLink(p)}\n\n${DISC}`);

// 상품마다 검색에 쓰일 태그를 이름과 분야와 가격에서 뽑는다 (3개 이상 8개까지)
function tagsOf(p) {
  const cat = p.category, nm = String(p.name || ''), flat = nm.replace(/\s+/g, '').toLowerCase(), out = [];
  const add = t => { t = String(t || '').trim(); if (t && t.length >= 2 && !out.includes(t)) out.push(t); };
  const br = brandOf(nm); if (isBrand(cat, br)) add(br);
  for (const k of ((SITE.cats[cat] && SITE.cats[cat].kw) || [])) { const f = k.replace(/\s+/g, '').toLowerCase(); if (f.length >= 2 && flat.includes(f)) add(k); }
  add(cat);
  const m = nm.match(/(\d{1,4}(?:\.\d)?)\s?(ml|mL|ML|l|L|g|kg|KG|mg|cm|mm|인치|매|롤|켤레|팩|구|입)(?![a-z가-힣])/);
  if (m) add(`${cat} ${m[1]}${m[2]}`);
  if (p.price) add(p.price >= 10000 ? `${Math.floor(p.price / 10000)}만원대 ${cat}` : `${Math.max(1, Math.floor(p.price / 1000))}천원대 ${cat}`);
  if (p.rocket) add(`${cat} 로켓배송`);
  add(`${cat} 추천`); add(`${cat} 인기상품`); add(`${cat} 가격비교`); add(`${SITE.name} ${cat}`);
  return out.slice(0, 8);
}
function buildItem(p, list, hist) {
  const cat = p.category;
  const same = list.filter(x => x.category === cat);
  const byPrice = same.filter(x => x.price).sort((a, b) => a.price - b.price);
  const idx = byPrice.findIndex(x => x.id === p.id);
  const start = Math.max(0, Math.min(Math.max(0, byPrice.length - 8), idx - 3));
  const near = byPrice.slice(start, start + 8);
  const similar = same.filter(x => x.id !== p.id).slice(0, 8);
  const unit = unitPrice(p.name, p.price);
  const prices = hist.map(r => r.price);
  let trend = '';
  if (hist.length >= 2) trend = `<p>${mdate(hist[0].ts)}부터 기록한 가격 중 가장 낮은 값은 ${fmt(Math.min(...prices))}원 가장 높은 값은 ${fmt(Math.max(...prices))}원이고 마지막으로 바뀐 날은 ${mdate(hist[hist.length - 1].ts)}입니다.</p>`;
  else if (hist.length === 1) trend = `<p>${mdate(hist[0].ts)}부터 이 상품의 가격을 기록하고 있으며 지금까지 가격이 바뀐 적은 없습니다.</p>`;
  else trend = '<p>이 상품의 가격 기록을 쌓는 중입니다. 쿠팡 파트너스 데이터를 불러올 때 가격이 바뀐 것이 확인되면 이곳에 표시합니다.</p>';
  // 이 상품만의 데이터: 개수당 가격과 가격 위치와 같은 브랜드와 이 상품이 들어 있는 추천 모음 (비슷한 틀의 얇은 페이지로 보이지 않게 한다)
  const cm = [...String(p.name).matchAll(/(\d{1,4})\s?(피스|pcs|개입|개|매|장|롤|켤레|팩|색)(?![가-힣a-z])/gi)];
  const perUnit = cm.length === 1 && p.price && Number(cm[0][1]) >= 2 ? `${fmt(Math.round(p.price / Number(cm[0][1])))}원 (${cm[0][2]}당)` : '';
  const cheaperThan = byPrice.length >= 8 && idx >= 0 ? Math.round((1 - idx / (byPrice.length - 1)) * 100) : null;
  const br = brandOf(p.name);
  const sameBrand = isBrand(cat, br) ? same.filter(x => x.id !== p.id && brandOf(x.name) === br).slice(0, 4) : [];
  const inTopics = topicList(list).filter(t => (topicItems(list, t.c, t.k) || []).some(x => x.id === p.id)).slice(0, 5);
  const facts = [
    ['카테고리', cat],
    perUnit ? ['개수당 가격', perUnit + ' 상품명의 개수 기준 추정'] : null,
    cheaperThan !== null ? ['가격 위치', `${cat} ${byPrice.length}개 중 ${cheaperThan >= 50 ? `${cheaperThan}%보다 저렴` : `${100 - cheaperThan}%보다 비싼 편`}`] : null,
    ['쿠팡 판매가', p.price ? `${fmt(p.price)}원` : '쿠팡에서 확인'],
    p.rocket ? ['배송', '로켓배송'] : null,
    hist.length >= 2 && hist.filter(h => h.ts > Date.now() - 14 * 86400e3).length <= 4 && p.price && Math.max(...hist.filter(h => h.ts > Date.now() - 14 * 86400e3).map(h => h.price), 0) > p.price && Math.max(...hist.filter(h => h.ts > Date.now() - 14 * 86400e3).map(h => h.price)) <= p.price / 0.7 ? ['14일 최고가 대비', `${Math.round((1 - p.price / Math.max(...hist.filter(h => h.ts > Date.now() - 14 * 86400e3).map(h => h.price))) * 100)}% 낮음 (이 사이트 기록 기준)`] : null,
    unit ? ['단위 가격', unit + ' 상품명의 용량 기준 추정'] : null,
    idx >= 0 ? ['같은 카테고리 가격 순위', `${byPrice.length}개 중 ${idx + 1}번째로 저렴 (이 사이트에 담긴 상품 기준)`] : null
  ].filter(Boolean);
  const tags = tagsOf(p);
  const title = `${p.name} 가격 정보 | ${SITE.name}`;
  const desc = `${p.name} ${cat} 상품의 쿠팡 판매가${p.price ? ' ' + p.price + '원' : ''}과 가격 변화와 같은 카테고리 가격 비교와 고르는 법을 정리했습니다`.slice(0, 150);
  const tip = (GUIDE[cat] || []).map(t => `<li>${esc(t)}</li>`).join('');
  const faq = [
    p.price ? { q: `${p.name} 가격은 얼마인가요`, a: `쿠팡 판매가는 ${fmt(p.price)}원으로 확인됩니다. 가격과 재고는 수시로 바뀌니 구매 전에 쿠팡에서 다시 확인하세요.` } : null,
    { q: `${p.name} 어디서 구매하나요`, a: `쿠팡에서 구매합니다. 이 페이지의 버튼을 누르면 쿠팡으로 연결되며 구매와 배송과 교환과 환불은 쿠팡에서 직접 처리합니다. ${SITE.name} 사이트는 상품을 소개만 하는 사이트입니다.` },
    { q: `${p.name}은 ${cat} 중 어떤 상품인가요`, a: `${cat} 분야에서 쿠팡 인기 기준으로 모은 상품입니다. ${(SITE.cats[cat] && SITE.cats[cat].intro) || ''}` }
  ].filter(Boolean);
  const body = `<article class="ip ssr" data-cat="${esc(cat)}">
<nav class="crumb"><a href="/">홈</a> › <a href="${catUrl(cat)}">${esc(cat)}</a> › <span>상품 정보</span></nav>
<div class="ip-top"><div class="ip-img">${p.image ? `<img src="${esc(p.image)}" alt="${esc(p.name)}" fetchpriority="high" decoding="async" referrerpolicy="no-referrer">` : `<span>${SITE.emptyIcon}</span>`}</div>
<div class="ip-info"><span class="bd">${esc(cat)}</span><h1>${esc(p.name)}</h1>
<div class="ip-price">${p.price ? `${fmt(p.price)}<small>원</small>` : '가격 확인'}</div>
<p class="ip-note">쿠팡 파트너스 데이터 기준이며 실제 가격과 재고는 쿠팡에서 바뀔 수 있습니다.</p>
<a class="ip-cta" href="${esc(p.url)}" target="_blank" rel="sponsored nofollow noopener">쿠팡에서 최신 가격 확인하기</a>
<div class="ip-sh" role="group" aria-label="공유하기"><button type="button" class="kk" data-sh="kakao" data-p="${esc(p.id)}" data-u="${esc(shareLink(p))}" data-t="${esc(String(p.name).slice(0, 80) + (p.price ? ' ' + fmt(p.price) + '원' : ''))}">💬 카카오톡 공유</button><button type="button" data-sh="copy" data-p="${esc(p.id)}" data-u="${esc(shareLink(p))}">🔗 링크 복사</button><a class="bd2" data-sh="band" data-p="${esc(p.id)}" href="${esc(bandUrl(p))}" target="_blank" rel="noopener nofollow">밴드 공유</a></div>
<a class="ip-share" href="${esc(shareUrl(p))}" target="_blank" rel="noopener nofollow">스레드에 올리기</a>
</div></div>
<section><h2>관련 태그</h2><ul class="ip-tags">${tags.map(t => `<li>${t === cat ? `<a href="${catUrl(cat)}">${esc(t)}</a>` : esc(t)}</li>`).join('')}</ul></section>
<p class="ip-note"><a href="/blog/p-${esc(p.id)}">이 상품 소개 글 읽기</a></p>
<section><h2>상품 한눈에 보기</h2><table class="ip-table"><tbody>${facts.map(([k, v]) => `<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table></section>
<section><h2>가격 변화</h2>${spark(hist)}${trend}<p class="ip-note">쿠팡 파트너스 데이터를 불러온 시점의 가격이 바뀐 경우만 기록한 값이며 상품마다 불러오는 시점이 다릅니다.</p></section>
<section><h2>${esc(cat)} 가격 비교</h2><table class="ip-table cmp"><thead><tr><th>상품</th><th>쿠팡 판매가</th></tr></thead><tbody>${near.map(x => `<tr class="${x.id === p.id ? 'me' : ''}"><td><a href="/item/${esc(x.id)}">${esc(x.name)}</a></td><td>${fmt(x.price)}원</td></tr>`).join('')}</tbody></table></section>
${tip ? `<section><h2>${esc(cat)} 고를 때 확인할 점</h2><ul class="ip-tips">${tip}</ul>${SITE.guides && SITE.guides[cat] ? `<p><a href="${guideUrl(cat)}">${esc(cat)} 구매 가이드 전체 보기</a></p>` : ''}</section>` : ''}
${inTopics.length ? `<section><h2>이 상품이 들어 있는 추천 모음</h2><ul class="ip-tips">${inTopics.map(t => `<li><a href="${topicUrl(t.c, t.k)}">${esc(topicLabel(t.c, t.k))}</a> ${t.n}개 중</li>`).join('')}</ul></section>` : ''}
${sameBrand.length ? `<section><h2>같은 브랜드의 다른 상품</h2><ul class="ip-tips">${sameBrand.map(x => `<li><a href="/item/${esc(x.id)}">${esc(x.name)}</a> ${won(x.price)}</li>`).join('')}</ul></section>` : ''}
${similar.length ? `<section><h2>같은 카테고리의 다른 상품</h2><div class="ip-sim">${similar.map(x => `<a href="/item/${esc(x.id)}">${x.image ? `<img src="${esc(x.image)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : `<span>${SITE.emptyIcon}</span>`}<b>${esc(x.name)}</b><em>${x.price ? fmt(x.price) + '원' : ''}</em></a>`).join('')}</div></section>` : ''}
</article>${faqHtml(faq)}`;
  return {
    title, desc, canonical: abs('/item/' + p.id), body,
    ld: [
      crumbs([['홈', '/'], [cat, catUrl(cat)], [p.name, '/item/' + p.id]]),
      ld({ ...product(p), keywords: tags.join(' '), '@id': abs('/item/' + p.id), url: abs('/item/' + p.id), description: desc, offers: p.price ? { '@type': 'Offer', priceCurrency: 'KRW', price: p.price, url: abs('/item/' + p.id), availability: 'https://schema.org/InStock' } : undefined }),
      faqLd(faq)
    ]
  };
}

// 상품 카드 목록 (사진과 이름과 가격과 쿠팡 버튼) · 글 안에서 쓴다
const PC_CSS = '<style>.pcg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin:12px 0;padding:0;list-style:none}.pcg li{border:1px solid #e5e7eb;border-radius:14px;overflow:hidden;background:#fff;display:flex;flex-direction:column}.pcg img{width:100%;aspect-ratio:1/1;object-fit:cover;background:#f3f4f6}.pcg .pn{display:block;padding:8px 10px 0;font-size:.86rem;line-height:1.4;color:inherit;text-decoration:none;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.pcg .pp{padding:4px 10px;font-weight:800}.pcg .pb{margin:auto 10px 10px;padding:8px;border-radius:10px;background:#ffd84d;color:#222;text-align:center;font-weight:800;font-size:.84rem;text-decoration:none}</style>';
const prodCards = items => items.length ? `${PC_CSS}<ul class="pcg">${items.map(p => `<li>${p.image ? `<a href="${esc(p.url)}" target="_blank" rel="sponsored nofollow noopener"><img src="${esc(p.image)}" alt="${esc(shortName(p.name, 40))}" loading="lazy" decoding="async" referrerpolicy="no-referrer"></a>` : ''}<a class="pn" href="${esc(p.url)}" target="_blank" rel="sponsored nofollow noopener">${esc(shortName(p.name, 60))}</a><span class="pp">${won(p.price)}</span><a class="pb" href="${esc(p.url)}" target="_blank" rel="sponsored nofollow noopener">쿠팡에서 보기</a></li>`).join('')}</ul>` : '';
const DISCLOSE = '<p class="ip-note">쿠팡 파트너스 활동의 일환으로 이에 따른 일정액의 수수료를 제공받을 수 있습니다.</p>';

function buildGuide(c, list) {
  const g = SITE.guides[c];
  const items = list.filter(p => p.category === c).slice(0, 12);
  const others = Object.keys(SITE.guides).filter(k => k !== c);
  const title = `${c} 구매 가이드 | ${SITE.name}`;
  const desc = g.lead.slice(0, 150);
  const body = `<article class="ip gd ssr" data-cat="${esc(c)}">
<nav class="crumb"><a href="/">홈</a> › <a href="${catUrl(c)}">${esc(c)}</a> › <span>구매 가이드</span></nav>
<section><h1>${esc(c)} 구매 가이드</h1><p>${esc(g.lead)}</p></section>
${g.sections.map(([h, t]) => `<section><h2>${esc(h)}</h2><p>${esc(t)}</p></section>`).join('')}
<section><h2>구매 전 체크리스트</h2><ul class="ip-tips">${g.check.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
${items.length ? `<section><h2>${esc(c)} 인기 상품</h2>${prodCards(items)}${DISCLOSE}</section>` : ''}
${others.length ? `<section><h2>다른 분야 구매 가이드</h2><ul class="ip-tips">${others.map(k => `<li><a href="${guideUrl(k)}">${esc(k)} 구매 가이드</a></li>`).join('')}</ul></section>` : ''}
<p class="ip-note"><a href="${catUrl(c)}">${esc(c)} 인기 랭킹 전체 보기</a> 가격과 재고는 쿠팡에서 바뀔 수 있습니다. ${esc(SITE.name)} 사이트는 상품을 소개만 하는 사이트이며 판매 당사자가 아닙니다.</p>
</article>${faqHtml(catFaq(c))}`;
  const img = (items.find(p => p.image) || {}).image;
  return {
    title, desc, canonical: abs(guideUrl(c)), body,
    ld: [
      crumbs([['홈', '/'], [c, catUrl(c)], ['구매 가이드', guideUrl(c)]]),
      ld({ '@type': 'Article', headline: `${c} 구매 가이드`, description: desc, inLanguage: 'ko-KR', datePublished: '2026-11-19', dateModified: '2026-11-19', image: img || undefined, author: { '@type': 'Organization', name: SITE.name }, publisher: { '@type': 'Organization', name: SITE.name }, mainEntityOfPage: abs(guideUrl(c)) }),
      faqLd(catFaq(c))
    ]
  };
}

// 사이트별 블로그 (sites/blog/<사이트>.js · 직접 쓴 정보 글 · 글마다 분야와 이어진 상품을 아래에 붙인다)
const blogUrl = slug => '/blog/' + slug;
function buildBlogs(list = []) {
  const posts = [...(SITE.blog || [])].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const title = `블로그 | ${SITE.name}`, desc = `${SITE.name} 블로그에서 고르는 방법과 쓰는 방법과 알아둘 점을 정리합니다.`;
  const body = `<article class="ip gd ssr"><nav class="crumb"><a href="/">홈</a> › <span>블로그</span></nav><section><h1>${esc(SITE.name)} 블로그</h1><p>${esc(desc)}</p></section>
${posts.length ? `<section><ul class="ip-tips">${posts.map(x => `<li><a href="${blogUrl(x.slug)}">${esc(x.title)}</a> <small>${esc(x.date)}</small><br>${esc(x.lead)}</li>`).join('')}</ul></section>` : ''}
${list.length ? `<section><h2>상품 소개 글</h2><ul class="ip-tips">${list.slice(0, 60).map(x => `<li><a href="${pblogUrl(x)}">${esc(shortName(x.name, 50))}</a> ${won(x.price)}</li>`).join('')}</ul><p class="ip-note">상품마다 소개 글이 있으며 분야 페이지의 상품 목록에서도 찾을 수 있습니다.</p></section>` : ''}</article>`;
  return { title, desc, canonical: abs('/blog'), body, ld: [crumbs([['홈', '/'], ['블로그', '/blog']])] };
}

// 상품마다 있는 블로그 글 (/blog/p-<상품번호>): 상품 이름과 가격과 가격 기록과 비슷한 상품으로 사실만 풀어 쓴다 · 글에는 쉼표와 효능 표현을 쓰지 않는다
const pblogUrl = p => '/blog/p-' + p.id;
// 블로그 글 짧은 주소: 사이트/<4자리 코드> · 영문 대소문자와 숫자가 섞이고 대문자가 반드시 하나 들어가 소문자만 쓰는 쿠팡 단축 주소와 겹치지 않는다 · 상품마다 고정된 무작위 모양
const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
function h32(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return h >>> 0; }
function blogCodeOf(id, salt) {
  let n = h32(SITE.id + '|' + id + '|' + salt), c = '';
  for (let i = 0; i < 4; i++) { c += B62[n % 62]; n = Math.floor(n / 62); }
  if (!/[A-Z]/.test(c)) c = B62[10 + (h32(c + salt) % 26)] + c.slice(1);
  return c;
}
const codeMaps = new WeakMap();
function blogCodes(list) { // 같은 코드가 겹치면 번호 순서가 앞선 상품이 코드를 갖고 나머지는 다시 뽑는다
  let m = codeMaps.get(list); if (m) return m;
  const byCode = new Map(), byId = new Map();
  for (const p of [...new Map(list.map(x => [x.id, x])).values()].sort((a, b) => String(a.id).localeCompare(String(b.id), 'en', { numeric: true }))) {
    let salt = 0, c; do { c = blogCodeOf(p.id, salt++); } while (byCode.has(c) && salt < 50);
    byCode.set(c, p); byId.set(p.id, c);
  }
  m = { byCode, byId }; codeMaps.set(list, m); return m;
}

const shortName = (n, k = 40) => { const t = String(n || '').replace(/[,，]/g, ' ').replace(/\s+/g, ' ').trim(); return t.length > k ? t.slice(0, k - 1) + '…' : t; };
const clean = t => String(t).replace(/[,，]/g, ' ').replace(/\s{2,}/g, ' ');
function specsOf(name) { // 상품 이름에 적힌 구성 정보를 뽑는다
  const n = String(name), out = [];
  for (const m of n.matchAll(/(\d{1,4}(?:\.\d+)?)\s?(ml|mL|ℓ|L|g|kg|mg|cm|mm|m|인치|인용|단|칸|구|종|피스|개입|개|매|장|롤|켤레|팩|색|입|세트|포|정|캡슐|병|박스|P)(?![가-힣a-zA-Z])/g)) out.push(m[0].replace(/\s/g, ''));
  const sizes = [...n.matchAll(/\b(XXS|XS|S|M|L|XL|XXL|XXXL|FREE|프리)\b/g)].map(m => m[0]);
  if (sizes.length) out.push('사이즈 ' + [...new Set(sizes)].join('/'));
  const cols = [...n.matchAll(/(블랙|화이트|그레이|베이지|네이비|핑크|브라운|아이보리|레드|블루|그린|옐로우|카키|민트|퍼플|오렌지|실버|골드)/g)].map(m => m[1]);
  if (cols.length) out.push('색상 ' + [...new Set(cols)].slice(0, 4).join('/'));
  if (/세트|SET|set|\+/.test(n)) out.push('세트 구성');
  if (/무료배송|무배/.test(n)) out.push('상품명에 무료배송 표기');
  return [...new Set(out)].slice(0, 8);
}
function buildPBlog(p, list, hist) {
  const cat = p.category, same = list.filter(x => x.category === cat);
  const byPrice = same.filter(x => x.price).sort((a, b) => a.price - b.price);
  const idx = byPrice.findIndex(x => x.id === p.id);
  const start = Math.max(0, Math.min(Math.max(0, byPrice.length - 6), idx - 2));
  const near = byPrice.slice(start, start + 6).filter(x => x.id !== p.id).slice(0, 5);
  const nm = shortName(p.name, 46), specs = specsOf(p.name), unit = unitPrice(p.name, p.price);
  const prices = hist.map(r => r.price), br = brandOf(p.name);
  const posText = idx >= 0 && byPrice.length >= 8 ? (() => { const cheaper = Math.round((1 - idx / (byPrice.length - 1)) * 100); return cheaper >= 50 ? `${cat} 상품 ${byPrice.length}개 중 ${idx + 1}번째로 저렴해 가격이 낮은 쪽에 속합니다.` : `${cat} 상품 ${byPrice.length}개 중 ${idx + 1}번째로 저렴해 가격이 높은 쪽에 속합니다.`; })() : '';
  const histText = hist.length >= 2 ? `${mdate(hist[0].ts)}부터 가격을 기록했고 가장 낮았던 값은 ${fmt(Math.min(...prices))}원 가장 높았던 값은 ${fmt(Math.max(...prices))}원입니다. 마지막으로 가격이 바뀐 날은 ${mdate(hist[hist.length - 1].ts)}입니다.` : hist.length === 1 ? `${mdate(hist[0].ts)}부터 가격을 기록하고 있으며 지금까지 바뀐 적은 없습니다.` : '아직 가격 기록이 충분히 쌓이지 않았습니다.';
  const hw = (SITE.pblog || {})[p.id]; // 직접 쓴 소개 글이 있으면 그것을 앞에 쓴다
  const lead = hw ? `${hw.lead} 쿠팡 판매가는 ${p.price ? fmt(p.price) + '원' : '쿠팡에서 확인'}입니다.` : `${nm} 상품을 정리했습니다. ${cat} 분야 인기 상품이며 쿠팡 판매가는 ${p.price ? fmt(p.price) + '원' : '쿠팡에서 확인'}입니다. 상품 이름에 적힌 구성과 가격 위치와 비슷한 상품 비교를 한 번에 볼 수 있게 모았습니다.`;
  const desc = clean(lead).slice(0, 150);
  const tips = (GUIDE[cat] || []).slice(0, 4);
  const code = blogCodes(list).byId.get(p.id) || '';
  const shortUrl = code ? abs('/' + code) : '';
  const secs = [];
  const hwPoints = hw && hw.points && hw.points.length ? `<section><h2>구매 전에 알아둘 점</h2><ul class="ip-tips">${hw.points.map(t => `<li>${esc(t)}</li>`).join('')}</ul><p>이 글은 상품 이름에 적힌 정보와 일반적인 상식만으로 썼습니다. 실제 구성과 사양은 쿠팡 상세 페이지에서 확인하세요.</p></section>` : '';
  secs.push(['상품 이름으로 보는 구성', specs.length ? `상품 이름에는 ${specs.map(clean).join(' 과 ')} 같은 정보가 적혀 있습니다. 실제 구성과 크기는 쿠팡 상세 페이지의 설명을 한 번 더 확인하는 것이 좋습니다.` : '상품 이름만으로는 구성이 자세히 드러나지 않습니다. 구매하기 전에 쿠팡 상세 페이지에서 구성과 크기와 사용 방법을 확인하세요.']);
  secs.push(['가격은 어느 정도인가', [p.price ? `쿠팡 판매가는 ${fmt(p.price)}원입니다.` : '', posText, unit ? `상품 이름의 용량 기준으로 단위 가격은 ${clean(unit)}으로 계산됩니다.` : '', p.rocket ? '로켓배송 표시가 있는 상품입니다.' : '', histText].filter(Boolean).join(' ')]);
  const body = `<article class="ip gd ssr" data-cat="${esc(cat)}"><nav class="crumb"><a href="/">홈</a> › <a href="/blog">블로그</a> › <span>${esc(nm)}</span></nav>
<section><h1>${esc(nm)} 상품 소개</h1><p>${esc(lead)}</p>${p.image ? `<p><img src="${esc(p.image)}" alt="${esc(p.name)}" style="max-width:320px;width:100%;border-radius:12px" decoding="async" referrerpolicy="no-referrer"></p>` : ''}
<p><a class="ip-cta" href="${esc(p.url)}" target="_blank" rel="sponsored nofollow noopener">쿠팡에서 최신 가격 확인하기</a></p><p class="ip-note">쿠팡 파트너스 활동의 일환으로 이에 따른 일정액의 수수료를 제공받을 수 있습니다.</p></section>
${hwPoints}${secs.map(([h, t]) => `<section><h2>${esc(h)}</h2><p>${esc(t)}</p></section>`).join('')}
${near.length ? `<section><h2>비슷한 가격대 상품</h2><ul class="ip-tips">${near.map(x => `<li><a href="${pblogUrl(x)}">${esc(shortName(x.name, 50))}</a> ${won(x.price)}</li>`).join('')}</ul></section>` : ''}
${tips.length ? `<section><h2>${esc(cat)} 고를 때 확인할 점</h2><ul class="ip-tips">${tips.map(t => `<li>${esc(clean(t))}</li>`).join('')}</ul>${hasGuide(cat) ? `<p><a href="${guideUrl(cat)}">${esc(cat)} 구매 가이드 전체 보기</a></p>` : ''}</section>` : ''}
<section><h2>더 보기</h2><ul class="ip-tips"><li><a href="/item/${esc(p.id)}">이 상품의 가격 변화와 비교표</a></li><li><a href="${catUrl(cat)}">${esc(cat)} 인기 랭킹</a></li>${shortUrl ? `<li>공유용 짧은 주소 <a href="${esc(shortUrl)}">${esc(shortUrl.replace(/^https?:\/\//, ''))}</a></li>` : ''}</ul></section>
<p class="ip-note"><a href="/blog">블로그 전체 보기</a> 가격과 재고는 쿠팡에서 바뀔 수 있습니다. ${esc(SITE.name)} 사이트는 상품을 소개만 하는 사이트이며 판매 당사자가 아닙니다. 구매와 배송과 교환과 환불은 쿠팡에서 직접 처리합니다.</p></article>`;
  const date = new Date().toISOString().slice(0, 10);
  return { title: `${nm} 상품 소개 | ${SITE.name}`, desc, canonical: abs(pblogUrl(p)), body, ld: [crumbs([['홈', '/'], ['블로그', '/blog'], [nm, pblogUrl(p)]]), ld({ '@type': 'Article', headline: `${nm} 상품 소개`, description: desc, inLanguage: 'ko-KR', datePublished: date, dateModified: date, image: p.image || undefined, author: { '@type': 'Organization', name: SITE.name }, publisher: { '@type': 'Organization', name: SITE.name }, mainEntityOfPage: abs(pblogUrl(p)) })] };
}
function buildBlog(post, list, media, short) {
  const same = list.filter(p => p.category === post.cat);
  const items = same.slice(0, 8);
  const priced = same.filter(p => p.price).sort((x, y) => x.price - y.price);
  const low = priced.slice(0, 4);
  const med = priced.length ? priced[Math.floor(priced.length / 2)].price : 0;
  const stat = priced.length >= 5 ? `쿠팡에 올라온 ${post.cat} 상품 ${priced.length}개의 판매가는 ${fmt(priced[0].price)}원부터 ${fmt(priced[priced.length - 1].price)}원까지이고 가운데 값은 ${fmt(med)}원입니다. 같은 분야라도 구성과 용량에 따라 가격 차이가 크니 상품 이름의 구성을 함께 비교하세요.` : '';
  const tips = (GUIDE[post.cat] || []).slice(0, 5);
  const others = (SITE.blog || []).filter(x => x.slug !== post.slug).slice(0, 6);
  const desc = post.lead.slice(0, 150);
  const credit = (kind, x) => `<figcaption class="ip-note">${kind}: <a href="${esc(x.url)}" target="_blank" rel="nofollow noopener">${esc(x.by || '작가')} / ${esc(x.src || 'Pexels')}</a></figcaption>`;
  const box = 'width:100%;height:auto;border-radius:14px;display:block';
  const photo = n => { const x = media && media.photos && media.photos[n]; return x ? `<figure style="margin:14px 0"><img src="/blogm/${esc(x.id)}.jpg" alt="${esc(post.title)}" loading="${n ? 'lazy' : 'eager'}" style="${box}">${credit('사진', x)}</figure>` : ''; };
  const mv = media && media.video;
  const video = mv ? `<figure style="margin:14px 0"><video src="/blogm/${esc(mv.id)}.mp4" controls muted loop playsinline preload="metadata" style="${box}"></video>${credit('영상', mv)}</figure>` : short ? `<figure style="margin:14px auto;max-width:320px"><video src="/shorts/${esc(short.id)}.mp4" controls muted loop playsinline preload="metadata" style="${box}"></video></figure>` : '';
  const mid = Math.ceil(post.sections.length / 2);
  const body = `<article class="ip gd ssr" data-cat="${esc(post.cat)}"><nav class="crumb"><a href="/">홈</a> › <a href="/blog">블로그</a> › <span>${esc(post.title)}</span></nav>
<section><h1>${esc(post.title)}</h1><p><small>${esc(post.date)}</small></p><p>${esc(post.lead)}</p>${photo(0)}</section>
${post.sections.map(([h, t], n) => `<section><h2>${esc(h)}</h2><p>${esc(t)}</p>${n === mid - 1 ? photo(1) : ''}</section>`).join('')}${video ? `<section>${video}</section>` : ''}
${post.check && post.check.length ? `<section><h2>정리하면</h2><ul class="ip-tips">${post.check.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
${stat ? `<section><h2>${esc(post.cat)} 가격 한눈에 보기</h2><p>${esc(stat)}</p>${low.length ? `<h3>가격이 낮은 상품</h3>${prodCards(low)}` : ''}</section>` : ''}
${items.length ? `<section><h2>${esc(post.cat)} 인기 상품</h2>${prodCards(items)}<p><a href="${catUrl(post.cat)}">${esc(post.cat)} 인기 랭킹 전체 보기</a>${hasGuide(post.cat) ? ` · <a href="${guideUrl(post.cat)}">${esc(post.cat)} 구매 가이드</a>` : ''}</p>${DISCLOSE}</section>` : ''}
${tips.length ? `<section><h2>${esc(post.cat)} 고를 때 확인할 점</h2><ul class="ip-tips">${tips.map(t => `<li>${esc(clean(t))}</li>`).join('')}</ul></section>` : ''}
${others.length ? `<section><h2>다른 글</h2><ul class="ip-tips">${others.map(x => `<li><a href="${blogUrl(x.slug)}">${esc(x.title)}</a></li>`).join('')}</ul></section>` : ''}
<p class="ip-note"><a href="/blog">블로그 전체 보기</a> 가격과 재고는 쿠팡에서 바뀔 수 있습니다. ${esc(SITE.name)} 사이트는 상품을 소개만 하는 사이트이며 판매 당사자가 아닙니다.</p></article>${SITE.cats[post.cat] ? faqHtml(catFaq(post.cat)) : ''}`;
  const img = media && media.photos && media.photos[0] ? abs(`/blogm/${media.photos[0].id}.jpg`) : (items.find(p => p.image) || {}).image;
  return { title: `${post.title} | ${SITE.name}`, desc, canonical: abs(blogUrl(post.slug)), body, ld: [crumbs([['홈', '/'], ['블로그', '/blog'], [post.title, blogUrl(post.slug)]]), ld({ '@type': 'Article', headline: post.title, description: desc, inLanguage: 'ko-KR', datePublished: post.date, dateModified: post.date, image: img || undefined, author: { '@type': 'Organization', name: SITE.name }, publisher: { '@type': 'Organization', name: SITE.name }, mainEntityOfPage: abs(blogUrl(post.slug)) }), ...(SITE.cats[post.cat] ? [faqLd(catFaq(post.cat))] : [])] };
}

// 숏폼 영상 페이지 (하위 주소): 분야에 맞는 세로 영상과 그 분야 인기 상품의 실시간 가격을 함께 보여 준다
function buildStudio(list, shorts) {
  const host = `${SITE.studio}.${new URL(SITE.host).hostname}`, self = `https://${host}/`;
  const vids = [...(shorts || [])].sort((a, b) => (b.ts || 0) - (a.ts || 0)).slice(0, 40);
  const title = `${SITE.name} 숏폼 | 지금 인기 있는 상품을 영상으로`;
  const desc = `${SITE.name} 에서 인기 있는 상품을 짧은 세로 영상으로 보고 쿠팡 실시간 가격을 바로 확인하세요.`;
  const card = v => {
    const items = list.filter(p => p.category === v.cat && p.image).slice(0, 3);
    return `<figure class="sh"><video src="/shorts/${esc(v.id)}.mp4" muted loop playsinline preload="metadata" aria-label="${esc(v.cat)} 인기템 영상"></video><figcaption><b>${esc(v.cat)} 인기템</b>${items.length ? `<ul>${items.map(p => `<li><a href="${abs('/item/' + p.id)}?s=sh">${esc(p.name)}</a> <span>${won(p.price)}</span> <a class="shc" href="${esc(p.url)}${/^\/[a-z0-9]{4}$/.test(p.url || '') ? '?s=sh' : ''}" target="_blank" rel="sponsored nofollow noopener">쿠팡에서 보기</a></li>`).join('')}</ul>` : ''}<a class="shb" href="${abs(catUrl(v.cat))}?s=sh">${esc(v.cat)} 인기 랭킹 보기</a></figcaption></figure>`;
  };
  const css = '<style>.shc{display:inline-block;margin-left:4px;padding:2px 8px;border-radius:99px;background:#ffd84d;color:#222!important;font-size:12px;font-weight:700;text-decoration:none}.shg{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px;margin:14px 0}.sh{margin:0;border-radius:14px;overflow:hidden;background:#111;color:#fff}.sh video{display:block;width:100%;aspect-ratio:9/16;object-fit:cover;background:#000}.sh figcaption{padding:10px 12px 14px;font-size:14px;line-height:1.5}.sh ul{list-style:none;margin:6px 0 8px;padding:0}.sh li{margin:3px 0}.sh a{color:#fff}.sh li span{opacity:.8}.sh .shb{display:inline-block;margin-top:4px;padding:6px 10px;border-radius:8px;background:rgba(255,255,255,.18);text-decoration:none}</style>';
  const js = '<script>(function(){var v=[].slice.call(document.querySelectorAll(".sh video"));if(!("IntersectionObserver" in window)){return}var o=new IntersectionObserver(function(es){es.forEach(function(e){var x=e.target;if(e.isIntersecting){var p=x.play();if(p&&p.catch)p.catch(function(){})}else{x.pause()}})},{threshold:.6});v.forEach(function(x){o.observe(x)})})()</script>';
  const body = `<article class="ip gd ssr" data-studio="1"><section><h1>${esc(SITE.name)} 숏폼</h1><p>${esc(desc)}</p><p><a href="${SITE.host}/">${esc(SITE.name)} 바로가기</a></p></section>
${vids.length ? `<section>${css}<div class="shg">${vids.map(card).join('')}</div>${js}</section>` : `<section><p>숏폼 영상을 준비하고 있습니다. 먼저 인기 랭킹을 보세요.</p><ul class="ip-tips">${list.filter(p => p.image).slice(0, 8).map(p => `<li><a href="${abs('/item/' + p.id)}">${esc(p.name)}</a> ${won(p.price)}</li>`).join('')}</ul></section>`}
<p class="ip-note">영상은 분위기를 보여 주는 참고용이며 실제 상품과 다를 수 있습니다. 가격과 재고는 쿠팡에서 바뀔 수 있습니다. ${esc(SITE.name)} 사이트는 상품을 소개만 하는 사이트이며 판매 당사자가 아닙니다.</p></article>`;
  return { title, desc, canonical: self, body, ld: [] };
}

// 사이트마다 매일 올라오는 가격 소식 글 (KV 'logs' · 발행기가 쓴다). 허용한 태그만 남기고 나머지는 지운다
const cleanHtml = h => String(h || '').replace(/<(\/?)([a-z0-9]+)[^>]*>/gi, (m, c, t) => /^(p|strong|ul|li|h2|h3|br)$/i.test(t) ? `<${c}${t.toLowerCase()}>` : '');
const logUrl = slug => '/log/' + slug;
function buildLogs(logs) {
  const title = `가격 소식 | ${SITE.name}`, desc = `${SITE.name} 에서 매일 정리하는 가격 변동과 인기 상품 소식입니다.`;
  const body = `<article class="ip gd ssr"><nav class="crumb"><a href="/">홈</a> › <span>가격 소식</span></nav><section><h1>${esc(SITE.name)} 가격 소식</h1><p>${esc(desc)}</p></section>
<section><ul class="ip-tips">${logs.map(l => `<li><a href="${logUrl(l.slug)}">${esc(l.title)}</a> <small>${esc(String(l.date).slice(0, 10))}</small></li>`).join('') || '<li>아직 글이 없습니다</li>'}</ul></section></article>`;
  return { title, desc, canonical: abs('/log'), body, ld: [crumbs([['홈', '/'], ['가격 소식', '/log']])] };
}
function buildLog(l, list) {
  const items = (l.ids || []).map(id => list.find(p => p.id === String(id))).filter(Boolean).slice(0, 8);
  const desc = String(l.desc || '').slice(0, 150);
  const body = `<article class="ip gd ssr"><nav class="crumb"><a href="/">홈</a> › <a href="/log">가격 소식</a> › <span>${esc(l.title)}</span></nav>
<section><h1>${esc(l.title)}</h1><p><small>${esc(String(l.date).slice(0, 10))}</small></p>${cleanHtml(l.body)}</section>
${items.length ? `<section><h2>글에 나온 상품</h2><ul class="ip-tips">${items.map(p => `<li><a href="${esc(p.url)}" target="_blank" rel="sponsored nofollow noopener">${esc(p.name)}</a> ${won(p.price)}</li>`).join('')}</ul></section>` : ''}
<p class="ip-note"><a href="/log">다른 가격 소식 보기</a> 가격과 재고는 쿠팡에서 바뀔 수 있습니다. ${esc(SITE.name)} 사이트는 상품을 소개만 하는 사이트이며 판매 당사자가 아닙니다.</p></article>`;
  const img = (items.find(p => p.image) || {}).image;
  return { title: `${l.title} | ${SITE.name}`, desc, canonical: abs(logUrl(l.slug)), body, ld: [crumbs([['홈', '/'], ['가격 소식', '/log'], [l.title, logUrl(l.slug)]]), ld({ '@type': 'Article', headline: l.title, description: desc, inLanguage: 'ko-KR', datePublished: String(l.date).slice(0, 10), dateModified: String(l.date).slice(0, 10), image: img || undefined, author: { '@type': 'Organization', name: SITE.name }, publisher: { '@type': 'Organization', name: SITE.name } })] };
}

function build(r, list) {
  if (r.t === 'item') return buildItem(r.p, list, r.hist || []);
  if (r.t === 'pblog') return buildPBlog(r.p, list, r.hist || []);
  if (r.t === 'guide') return buildGuide(r.c, list);
  if (r.t === 'studio') return buildStudio(list, r.shorts);
  if (r.t === 'blogs') return buildBlogs(list);
  if (r.t === 'blog') return buildBlog(r.post, list, r.media, r.short);
  if (r.t === 'logs') return buildLogs(r.logs || []);
  if (r.t === 'log') return r.l ? buildLog(r.l, list) : null;
  if (r.t === 'topic') return buildTopic(r.c, r.k, list);
  if (r.t === 'deals') return buildDeals(r.drops || [], list);
  if (r.t === 'premium') return buildPremium(list);
  if (r.t === 'under') return buildGroup(list, underSpec(list, r.max));
  if (r.t === 'gadgets') return buildGroup(list, gadgetSpec(list));
  if (r.t === 'legal') { const g = legalPage(SITE, r.k); if (SITE.id === 'vuty' && r.k === 'about') g.body = g.body.replace(/<article class="ip gd ssr"><section><h1>[\s\S]*?<\/section>/, m => '<article class="ip gd ssr">' + aboutVuty(SITE, list, { esc, shortName, won })); return { title: g.title, desc: g.desc, canonical: abs('/' + r.k), body: g.body, ld: [crumbs([['홈', '/'], [g.title.split(' | ')[0], '/' + r.k]])] }; }
  const top = list.slice(0, 20);
  if (r.t === 'home') {
    let body = `<section class="ssr"><h1>${esc(SITE.h1)}</h1><p>${esc(SITE.intro)}</p>${nav()}`;
    body += `<h2>실시간 BEST 랭킹</h2>${li(top.slice(0, 10))}`;
    for (const c of Object.keys(SITE.cats)) {
      const l = list.filter(p => p.category === c).slice(0, 5);
      if (l.length) body += `<h2><a href="${catUrl(c)}">${esc(c)} 인기 랭킹</a></h2>${li(l)}`;
    }
    if (r.drops && r.drops.length >= TMIN) body += `<h2><a href="/deals">가격 내림 특가</a></h2><ul>${r.drops.slice(0, 5).map(x => `<li><a href="/item/${esc(x.p.id)}">${esc(x.p.name)}</a> -${x.pct}% ${fmt(x.cur)}원${RK(x.p)}</li>`).join('')}</ul>`;
    body += `<h2><a href="/premium">고가 상품 비교</a></h2>`;
    if (gadgetItems(list).length >= TMIN) body += `<h2><a href="/gadgets">가전 디지털 인기 상품</a></h2>`;
    for (const m of UNDER) if (underItems(list, m).length >= TMIN) body += `<h2><a href="/under/${m}">${m / 10000}만원 이하 인기 상품</a></h2>`;
    { const t = topicList(list).filter(x => !/^p[0-3]$/.test(x.k)).slice(0, 24); if (t.length) body += `<h2>인기 추천 모음</h2><ul>${t.map(x => `<li><a href="${topicUrl(x.c, x.k)}">${esc(topicLabel(x.c, x.k))}</a></li>`).join('')}</ul>`; }
    { const o = Object.values(SITES).filter(x => x.id !== SITE.id && !x.draft && x.lang !== 'en'); if (o.length) body += `<h2>함께 보면 좋은 사이트</h2><ul>${o.map(x => `<li><a href="${esc(x.host)}/">${esc(x.name)}</a> ${esc(x.tagline || '')}</li>`).join('')}</ul>`; }
    if (SITE.types) body += `<h2>온수기 종류</h2><ul>${SITE.types.map(t => `<li><a href="${t.href}"><img src="${t.img}" alt="${esc(t.name)} 온수기 그림" width="160" height="110" loading="lazy"> ${esc(t.name)}</a> ${esc(t.text)}</li>`).join('')}</ul>`;
    if (SITE.studio) body += `<h2>인기템 숏폼 영상</h2><p><a href="https://${SITE.studio}.${new URL(SITE.host).hostname}/">분야별 인기 상품을 짧은 영상으로 보기</a></p>`;
    if (SITE.guides) body += `<h2>분야별 구매 가이드</h2><ul>${Object.keys(SITE.guides).map(c => `<li><a href="${guideUrl(c)}">${esc(c)} 구매 가이드</a></li>`).join('')}</ul>`;
    body += `</section>${faqHtml()}`;
    return {
      home: true, title: SITE.title, desc: SITE.desc, canonical: abs('/'), body,
      ld: [
        ld({ '@type': 'WebSite', name: SITE.name, url: abs('/'), description: SITE.desc, inLanguage: 'ko-KR' }),
        ld({ '@type': 'Organization', name: SITE.name, url: abs('/'), description: SITE.desc }),
        ld(itemList(top.slice(0, 10), `${SITE.name} 실시간 BEST 랭킹`)),
        faqLd()
      ]
    };
  }
  if (r.t === 'all') {
    return {
      title: `전체 상품 인기 랭킹 | ${SITE.name}`,
      desc: `${SITE.tagline} 전체 랭킹입니다. ${SITE.refresh} 쿠팡 판매 데이터를 기준으로 자동 갱신합니다`,
      canonical: abs('/all'),
      body: `<section class="ssr"><h1>전체 상품 인기 랭킹</h1><p>${esc(SITE.intro)}</p>${nav()}${li(list.slice(0, 40))}</section>`,
      ld: [crumbs([['홈', '/'], ['전체 상품', '/all']]), ld(itemList(top, `${SITE.name} 전체 상품 랭킹`))]
    };
  }
  const l = list.filter(p => p.category === r.c);
  const cfg = SITE.cats[r.c];
  return {
    title: `${r.c} 인기 랭킹 TOP | ${SITE.name}`, desc: cfg.intro, canonical: abs(catUrl(r.c)),
    body: `<section class="ssr"><h1>${esc(r.c)} 인기 랭킹</h1><p>${esc(cfg.intro)}</p>${nav()}${li(l.slice(0, 40))}${hasGuide(r.c) ? `<p><a href="${guideUrl(r.c)}">${esc(r.c)} 구매 가이드 보기</a></p>` : ''}${(() => { const t = topicList(list).filter(x => x.c === r.c); return t.length ? `<h2>${esc(r.c)} 추천 모음</h2><ul>${t.map(x => `<li><a href="${topicUrl(x.c, x.k)}">${esc(topicLabel(x.c, x.k))}</a> ${x.n}개</li>`).join('')}</ul>` : ''; })()}<h2>${esc(r.c)} 고를 때 확인할 점</h2><ul>${(cfg.tips || []).map(t => `<li>${esc(t)}</li>`).join('')}</ul></section>${faqHtml(catFaq(r.c))}`,
    ld: [
      crumbs([['홈', '/'], [r.c, catUrl(r.c)]]),
      ld({ '@type': 'CollectionPage', name: `${r.c} 인기 랭킹`, url: abs(catUrl(r.c)), description: cfg.intro, inLanguage: 'ko-KR' }),
      ld(itemList(l.slice(0, 20), `${SITE.name} ${r.c} 인기 랭킹`)),
      faqLd(catFaq(r.c))
    ]
  };
}

// 메인 배너 상품은 방문마다 무작위라서 서버가 미리 받게 할 수 없다.
// 데이터가 HTML에 들어 있으니 스크립트보다 먼저 같은 규칙으로 첫 배너 상품을 뽑아 이미지를 바로 받기 시작한다 (app.js가 같은 상품을 쓴다).
const HERO_JS = `(function(){try{var d=window.__p[0].products,c=window.__p[1]||{},u={},n=0,k=function(p){return 'n:'+String(p.name).toLowerCase().replace(/\\s+/g,'')};
var r=d.map(function(p,i){return{p:p,i:i}}).sort(function(a,b){return(c[b.p.id]||0)-(c[a.p.id]||0)||a.i-b.i}).map(function(x){return x.p});
var e=r.filter(function(p){return p.image});if(!e.length)return;var h=e[0];window.__h=h.id;
var s=String(h.image).replace(/^http:/,'https:').replace(/^https:\\/\\/(?:image\\d+|img\\d+[a-z]?|static)\\.coupangcdn\\.com(\\/image\\/)/,'https://image1.coupangcdn.com$1').replace(/^https:\\/\\/image1\\.coupangcdn\\.com\\/image\\//,'https://thumbnail1.coupangcdn.com/thumbnails/remote/500x500ex/image/');
var l=document.createElement('link');l.rel='preload';l.as='image';l.href=s;l.setAttribute('fetchpriority','high');l.referrerPolicy='no-referrer';document.head.appendChild(l)}catch(e){}})();`;

const adBlock = () => { const a = (ADS.adfit || {})[SITE.id] || {}, u = [a.pc && [a.pc, 728, 90, 'adpc'], a.mo && [a.mo, 320, 100, 'admo']].filter(Boolean); return u.length ? `<div class="adslot" style="margin:24px auto;text-align:center"><small style="display:block;color:#999;font-size:11px">광고</small>${u.map(([id, w, h, c]) => `<div class="${c}"><ins class="kakao_ad_area" style="display:none" data-ad-unit="${esc(id)}" data-ad-width="${w}" data-ad-height="${h}"></ins></div>`).join('')}</div>` : ''; };
function inject(html, pg, img, boot) {
  { const ab = adBlock(); if (ab && pg.body) { let n = 0; pg = { ...pg, body: pg.body.replace(/<\/section>/g, m => (++n === 2 ? m + ab : m)) + ab }; } }
  const tags = [
    SITE.plain ? '<meta name="robots" content="noindex,nofollow">' : '<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1">',
    SITE.verify && SITE.verify.naver ? `<meta name="naver-site-verification" content="${esc(SITE.verify.naver)}">` : '',
    SITE.verify && SITE.verify.google ? `<meta name="google-site-verification" content="${esc(SITE.verify.google)}">` : '',
    SITE.verify && SITE.verify.bing ? `<meta name="msvalidate.01" content="${esc(SITE.verify.bing)}">` : '',
    `<link rel="canonical" href="${pg.canonical}">`,
    pg.preload ? `<link rel="preload" as="image" href="${pg.preload}" fetchpriority="high" referrerpolicy="no-referrer">` : '',
    `<meta property="og:type" content="website"><meta property="og:locale" content="ko_KR">`,
    `<meta property="og:site_name" content="${esc(SITE.name)}">`,
    `<meta property="og:title" content="${esc(pg.title)}"><meta property="og:description" content="${esc(pg.desc)}">`,
    `<meta property="og:url" content="${pg.canonical}">`,
    img ? `<meta property="og:image" content="${esc(img)}">` : '',
    `<meta name="twitter:card" content="${img ? 'summary_large_image' : 'summary'}">`,
    `<meta name="twitter:title" content="${esc(pg.title)}"><meta name="twitter:description" content="${esc(pg.desc)}">`,
    img ? `<meta name="twitter:image" content="${esc(img)}">` : '',
    `<link rel="icon" type="image/svg+xml" href="/favicon.svg">`,
    ADS.adsense ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${esc(ADS.adsense)}" crossorigin="anonymous"></script>` : '',
    adBlock() ? `<script async src="//t1.daumcdn.net/kas/static/ba.min.js"></script><style>.admo{display:none}@media(max-width:760px){.adpc{display:none}.admo{display:block}}</style>` : '',
    `<link rel="alternate" type="text/plain" href="/llms.txt" title="LLM site summary">`,
    `<link rel="alternate" type="application/rss+xml" href="/feed.xml" title="${esc(SITE.name)}">`,
    ...pg.ld
  ].filter(Boolean).join('\n');
  const out = html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(pg.title)}</title>`)
    .replace(/<meta name="description"[^>]*>/, `<meta name="description" content="${esc(pg.desc)}">`)
    .replace(/<link rel="stylesheet" href="\/style\.css[^"]*">/, m => (boot ? `<script>window.__p=${JSON.stringify(boot).replace(/</g, '\\u003c')}</script>` + (pg.home ? `\n<script>${HERO_JS}</script>\n` : '\n') : '') + m)
    .replace('</head>', tags + '\n</head>')
    .replace(/<main id="view" class="wrap">[\s\S]*?<\/main>/, () => `<main id="view" class="wrap">${pg.body}</main>`)
    .replace('</body>', () => `<script type="application/json" id="faq-data">${JSON.stringify(SITE.faq).replace(/</g, '\\u003c')}</script>\n${faqChat(SITE, siteMail(SITE))}</body>`); // 도움말 대화창은 12개 사이트가 함께 쓴다
  return SITE.plain ? out.replace(/<p[^>]*>[^<]*쿠팡[^<]*<\/p>\s*/g, '') : out;
}

const headers = (type, ttl = 600) => ({ 'content-type': type, 'cache-control': `public,max-age=300,s-maxage=${ttl}` });

function robots() {
  if (SITE.plain) return new Response('User-agent: *\nDisallow: /\n', { headers: headers('text/plain;charset=utf-8') });
  const bots = ['*', 'Googlebot', 'Googlebot-Image', 'Bingbot', 'Yeti', 'Daumoa', 'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'anthropic-ai', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot', 'Applebot-Extended', 'Meta-ExternalAgent', 'Amazonbot', 'DuckAssistBot', 'CCBot'];
  const txt = bots.map(b => `User-agent: ${b}\nAllow: /\nDisallow: /0\nDisallow: /api/\n`).join('\n') + `\nUser-agent: Cloudflare-AI-Search\nDisallow: /\n\nSitemap: ${abs('/sitemap.xml')}\n`; // 클라우드플레어 AI Search 색인 로봇은 막는다 (읽은 양만큼 요금이 붙는다)
  return new Response(txt, { headers: headers('text/plain;charset=utf-8', 3600) });
}

async function logsOf(env) { try { return JSON.parse((await env.DATA.get('logs', { cacheTtl: 60 })) || '[]'); } catch (e) { return []; } }
async function sitemap(env) {
  const d = await load(env);
  const last = d && d.updatedAt ? String(d.updatedAt).slice(0, 10) : new Date().toISOString().slice(0, 10);
  const urls = [['/', 1.0], ['/all', 0.8], ['/premium', 0.8], ...UNDER.filter(m => d && d.products && underItems(d.products, m).length >= TMIN).map(m => ['/under/' + m, 0.7]), ...(d && d.products && gadgetItems(d.products).length >= TMIN ? [['/gadgets', 0.7]] : []), ...((SITE.blog || []).length ? [['/blog', 0.8], ...SITE.blog.map(x => [blogUrl(x.slug), 0.8])] : []), ['/log', 0.6], ...(await logsOf(env)).slice(0, 60).map(l => [logUrl(l.slug), 0.6]), ...Object.keys(SITE.cats).map(c => [catUrl(c), 0.7]), ...Object.keys(SITE.guides || {}).map(c => [guideUrl(c), 0.8]), ...(d && d.products ? topicList(d.products).slice(0, 260).map(t => [topicUrl(t.c, t.k), t.c === '시즌' ? 0.8 : 0.6]) : []), ...((await getDrops(env, (d && d.products) || [])).length >= TMIN ? [['/deals', 0.8]] : []), ['/about', 0.3], ['/privacy', 0.2], ['/terms', 0.2], ...[...new Set(rfirst((d && d.products) || []).map(x => x.id))].slice(0, 150).flatMap(id => [['/item/' + id, 0.5], ['/blog/p-' + id, 0.5]])];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(([u, p]) => `<url><loc>${esc(abs(u))}</loc>${/^\/(about|privacy|terms)/.test(u) ? '' : `<lastmod>${last}</lastmod>`}<priority>${p}</priority></url>`).join('\n')}\n</urlset>\n`;
  return new Response(xml, { headers: headers('application/xml;charset=utf-8') });
}

async function feed(env) {
  const d = await load(env);
  const ps = (d && d.products) || [];
  const now = new Date().toUTCString();
  const its = [...(await logsOf(env)).slice(0, 20).map(l => [l.title, logUrl(l.slug)]), ...topicList(ps).slice(0, 30).map(t => [t.k + ' 모음', topicUrl(t.c, t.k)]), ...[...new Map(rfirst(ps).map(x => [x.id, x])).values()].slice(0, 30).map(x => [x.name, '/item/' + x.id])];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"><channel><title>${esc(SITE.name)}</title><link>${esc(abs('/'))}</link><description>${esc(SITE.desc)}</description><language>ko</language><lastBuildDate>${now}</lastBuildDate>\n${its.map(([t, u]) => `<item><title>${esc(t)}</title><link>${esc(abs(u))}</link><guid>${esc(abs(u))}</guid><pubDate>${now}</pubDate></item>`).join('\n')}\n</channel></rss>\n`;
  return new Response(xml, { headers: headers('application/rss+xml;charset=utf-8') });
}

async function llms(env) {
  const d = await load(env);
  const list = (d && d.products) || [];
  let t = `# ${SITE.name}\n\n> ${SITE.desc}\n\n${SITE.intro}\n\n## 주요 페이지\n\n- [홈](${abs('/')}): ${SITE.tagline} 실시간 BEST 랭킹\n- [전체 상품](${abs('/all')}): 전체 랭킹\n`;
  for (const [c, cfg] of Object.entries(SITE.cats)) t += `- [${c}](${abs(catUrl(c))}): ${cfg.intro}\n`;
  if (SITE.guides) t += `\n## 구매 가이드\n\n${Object.keys(SITE.guides).map(c => `- [${c} 구매 가이드](${abs(guideUrl(c))}): ${SITE.guides[c].lead}`).join('\n')}\n`;
  if ((SITE.blog || []).length) t += `\n## 블로그\n\n${SITE.blog.map(x => `- [${x.title}](${abs(blogUrl(x.slug))}): ${x.lead}`).join('\n')}\n`;
  t += `\n## 자주 묻는 질문\n\n${SITE.faq.map(f => `### ${f.q}\n${f.a}\n`).join('\n')}`;
  if (list.length) t += `\n## 현재 인기 상품\n\n${list.slice(0, 10).map((p, i) => `${i + 1}. ${p.name} (${won(p.price)})`).join('\n')}\n`;
  t += `\n## 안내\n\n- ${DISC}\n- 상품 판매와 배송은 쿠팡에서 직접 처리하며 가격과 재고는 수시로 바뀝니다\n- 사이트맵: ${abs('/sitemap.xml')}\n`;
  return new Response(t, { headers: headers('text/plain;charset=utf-8') });
}

// 사이트 전체 내용을 한 문서로 (AI 검색이 한 번에 읽도록)
async function llmsFull(env) {
  const d = await load(env);
  const list = (d && d.products) || [];
  let t = `# ${SITE.name} 전체 안내\n\n> ${SITE.desc}\n\n${SITE.intro}\n\n`;
  for (const [c, cfg] of Object.entries(SITE.cats)) {
    t += `## ${c}\n\n${cfg.intro}\n\n주소: ${abs(catUrl(c))}\n\n고를 때 확인할 점\n${(cfg.tips || []).map(x => `- ${x}`).join('\n')}\n\n${hasGuide(c) ? `구매 가이드 (${abs(guideUrl(c))})\n${SITE.guides[c].lead}\n${SITE.guides[c].sections.map(([h, x]) => `- ${h}: ${x}`).join('\n')}\n체크리스트: ${SITE.guides[c].check.join(' / ')}\n\n` : ''}`;
    const l = list.filter(p => p.category === c).slice(0, 10);
    if (l.length) t += `현재 인기 상품\n${l.map((p, i) => `${i + 1}. ${p.name} (${won(p.price)}) ${abs('/item/' + p.id)}`).join('\n')}\n\n`;
  }
  t += `## 자주 묻는 질문\n\n${SITE.faq.map(f => `### ${f.q}\n${f.a}\n`).join('\n')}\n## 안내\n\n- ${DISC}\n- 상품 판매와 배송은 쿠팡에서 직접 처리하며 가격과 재고는 수시로 바뀝니다\n`;
  return new Response(t, { headers: headers('text/plain;charset=utf-8') });
}

const busy = new Set();
// 탭 아이콘은 사이트 로고를 그대로 쓴다
  function favicon() {
    const c = SITE.theme.light;
    const g = (SITE.logo || '').replace(/\{c1\}/g, c.p1).replace(/\{c2\}/g, c.p2);
    return new Response(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${g}</svg>`, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public,max-age=86400' } });
  }

async function seo(req, env, url, ctx, h = {}) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return null;
  try {
    const p = url.pathname;
    const isStudio = !!SITE.studio && url.hostname === `${SITE.studio}.${new URL(SITE.host).hostname}`;
    if (p === '/favicon.svg') return favicon();
    if (p === '/robots.txt') return isStudio ? new Response('User-agent: Cloudflare-AI-Search\nDisallow: /\n\nUser-agent: *\nAllow: /\n', { headers: headers('text/plain;charset=utf-8', 3600) }) : robots();
    if (p === '/ads.txt' && ADS.adsense) return new Response(`google.com, ${ADS.adsense.replace(/^ca-/, '')}, DIRECT, f08c47fec0942fa0\n`, { headers: headers('text/plain;charset=utf-8') });
    if (p === '/api/drops') { // 가격 내림 구독 메일이 가져가는 오늘의 내린 상품 (usb.kr 의 발송기가 부른다)
      const d = await load(env), list = rfirst((d && d.products) || []);
      const dall = (await getDrops(env, list)).slice(0, 5);
      const dids = new Set(dall.map(x => String(x.p.id))), dcats = [...new Set(dall.map(x => x.p.category).filter(Boolean))];
      // 메일 상단 추천 상품: 내려간 상품과 같은 분야에서 분야마다 하나씩 먼저 고르고 모자라면 인기순으로 채운다 (4개)
      const cand = list.filter(x => x.image && !dids.has(String(x.id))), pickd = [];
      for (const c of dcats) { const f = cand.find(x => x.category === c && !pickd.includes(x)); if (f && pickd.length < 4) pickd.push(f); }
      for (const x of cand) { if (pickd.length >= 4) break; if (!pickd.includes(x)) pickd.push(x); }
      const pk = pickd.map(x => ({ name: x.name.slice(0, 40), price: x.price || 0, image: x.image, url: abs('/item/' + x.id) }));
      const dr = dall.map(x => ({ name: x.p.name.slice(0, 60), old: x.old, cur: x.cur, pct: x.pct, rocket: x.p.rocket === 1, image: x.p.image || '', url: abs('/item/' + x.p.id) }));
      return new Response(JSON.stringify({ site: SITE.id, name: SITE.name, host: SITE.host, drops: dr, picks: pk, theme: { p1: SITE.theme.light.p1, p2: SITE.theme.light.p2, soft: SITE.theme.light.soft || SITE.theme.light.bg, ink: SITE.theme.light.ink, bg: SITE.theme.light.line } }), { headers: { 'content-type': 'application/json', 'cache-control': 'public,max-age=900', 'access-control-allow-origin': '*' } });
    }
    if (/^\/[A-Za-z0-9]{4}$/.test(p) && /[A-Z]/.test(p)) { // 블로그 글 짧은 주소: 사이트/<4자리 코드> (대소문자를 구분한다)
      const dd = await (h.products ? h.products(env) : load(env)); const pr = blogCodes(rfirst((dd && dd.products) || [])).byCode.get(p.slice(1));
      if (!pr) return null;
      return new Response(null, { status: 301, headers: { location: abs('/blog/p-' + pr.id), 'cache-control': 'public,max-age=3600', 'x-robots-tag': 'noindex' } }); }
    { const sm = p.match(/^\/b\/([a-z0-9]{4})$/); if (sm) { // 블로그 글 짧은 주소: 상품의 4자리 코드로 그 상품 블로그 글에 이동한다
        const dd = await (h.products ? h.products(env) : load(env)); const pr = ((dd && dd.products) || []).find(x => x.url === '/' + sm[1]);
        if (!pr) return new Response('Not found', { status: 404, headers: headers('text/plain;charset=utf-8', 60) });
        return new Response(null, { status: 301, headers: { location: abs('/blog/p-' + pr.id), 'cache-control': 'public,max-age=3600', 'x-robots-tag': 'noindex' } }); } }
    if (p === '/sitemap.xml') return await sitemap(env);
    if (p === '/feed.xml') return await feed(env);
    if (p === '/llms.txt') return await llms(env);
    if (p === '/llms-full.txt') return await llmsFull(env);
    if (/^\/[0-9a-f]{32}\.txt$/.test(p) && p === `/${await indexNowKey(SITE)}.txt`) return new Response(p.slice(1, 33), { headers: { 'content-type': 'text/plain;charset=utf-8', 'cache-control': 'public,max-age=86400' } });
    const r = isStudio ? (p === '/' ? { t: 'studio' } : null) : route(p);
    if (!r) return null;
    const cache = caches.default;
    const key = new Request(url.origin + url.pathname + '?v=199' + (r.t === 'pblog' ? 'c' : '') + '&s=' + SITE.id); // 상품 블로그 글만 따로 올려 옛 짧은 주소가 남은 저장본을 건너뛴다
    let miss = false; // 상품 목록은 읽었는데 이 상품만 없을 때
    const gone = () => new Response('<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><title>상품이 목록에서 빠졌어요</title><body style="font-family:sans-serif;padding:40px;line-height:1.7"><h1>이 상품은 더 이상 목록에 없어요</h1><p>판매가 끝났거나 인기 목록에서 빠진 상품입니다.</p><p><a href="/all">전체 상품 보기</a></p>', { status: 410, headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'public,max-age=3600', 'x-robots-tag': 'noindex' } });
    const gen = async () => {
      const t0 = Date.now();
      // 템플릿과 상품과 클릭과 가격 기록을 동시에 읽는다
      const [tpl, d, clicks, hist] = await Promise.all([
        env.ASSETS.fetch(new Request(new URL('/', url))),
        h.products ? h.products(env) : load(env),
        h.clicks ? h.clicks().catch(() => ({})) : {},
        (r.t === 'item' || r.t === 'pblog') && h.hist ? h.hist(r.id).catch(() => []) : []
      ]);
      if (!tpl.ok) return null;
      const list = rfirst((d && d.products) || []);
      const rr = { ...r };
      if (r.t === 'deals' || r.t === 'home') rr.drops = await getDrops(env, list);
      if (r.t === 'blog') { // 글의 사진과 영상. 아직 없으면 같은 분야의 숏폼 영상을 보여 준다
        try { rr.media = JSON.parse((await env.G.get('blogm:index')) || '{}')[SITE.id + '/' + r.post.slug]; if (rr.media) { const ok = x => x && !MEDIA_BLOCK.includes(String(x.id)); rr.media = { photos: rr.media.photos.filter(ok), video: ok(rr.media.video) ? rr.media.video : null }; } if (!rr.media || !rr.media.video) { const vs = JSON.parse((await env.G.get('shorts:index')) || '[]').filter(x => x.site === SITE.id && x.cat === r.post.cat); rr.short = vs[vs.length - 1]; } } catch (e) {}
      }
      if (r.t === 'studio') { try { rr.shorts = JSON.parse((await env.G.get('shorts:index')) || '[]').filter(x => x.site === SITE.id); } catch (e) { rr.shorts = []; } }
      if (r.t === 'logs' || r.t === 'log') {
        let all = []; try { all = JSON.parse((await env.DATA.get('logs', { cacheTtl: 60 })) || '[]'); } catch (e) {}
        if (r.t === 'logs') rr.logs = all.slice(0, 60); else { rr.l = all.find(x => x.slug === r.slug); if (!rr.l) return null; }
      }
      if (r.t === 'item' || r.t === 'pblog') {
        rr.p = list.find(x => x.id === r.id);
        if (!rr.p) { miss = list.length > 0; return null; }
        rr.hist = hist;
      }
      const pg = build(rr, list);
      if (!pg) return null; // 상품이 모자란 주제 페이지는 만들지 않는다
      if ((rr.t === 'item' || rr.t === 'pblog') && rr.p.image) pg.preload = rr.p.image;
      const first = list.find(x => x.image);
      // 상품 본문 페이지는 상품 목록이 필요 없어서 비워 용량을 줄인다
      const boot = d ? [(rr.t === 'item' || rr.t === 'pblog') ? { updatedAt: d.updatedAt, categories: d.categories, meta: d.meta, products: [] } : { ...d, products: list.map(({ rocket, ...x }) => x) }, clicks] : null;
      const html = inject(await tpl.text(), pg, ((rr.t === 'item' || rr.t === 'pblog') ? (rr.p.image || '') : first ? first.image : ''), boot);
      // 브라우저에는 1분 엣지에는 하루 보관하고 1시간이 지나면 보여 주면서 뒤에서 새로 만든다 (봇이 많은 페이지를 자주 다시 만들어 CPU 요금이 나가는 것을 줄인다)
      return new Response(html, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'public,max-age=60,s-maxage=86400', 'x-gen': String(Date.now()), 'server-timing': `gen;dur=${Date.now() - t0}` } });
    };
    if (req.method === 'GET') {
      const hit = await cache.match(key);
      if (hit) {
        const age = Date.now() - Number(hit.headers.get('x-gen') || 0);
        if (age > 3600000 && ctx && !busy.has(key.url)) {
          busy.add(key.url);
          ctx.waitUntil((async () => { try { const n = await gen(); if (n) await cache.put(key, n); else if (miss) await cache.delete(key); } catch (e) {} finally { busy.delete(key.url); } })());
        }
        return hit;
      }
    }
    const res = await gen();
    if (!res) return miss ? gone() : null;
    if (req.method === 'GET' && ctx) ctx.waitUntil(cache.put(key, res.clone()));
    return req.method === 'HEAD' ? new Response(null, res) : res;
  } catch (e) {
    return null;
  }
}

return { seo };
}

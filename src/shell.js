// 공통 화면 틀(public/index.html)의 빈칸을 사이트 설정으로 채운다 — 이름과 문구와 색상과 분야 목록이 여기서 들어간다
import { DISC, PROMOS, SITES } from '../sites/index.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const js = o => JSON.stringify(o).replace(/</g, '\\u003c');

// 사이트 로고 그림 (색은 사이트 색을 따른다)
export function logoSvg(site, c1, c2) {
  const g = (site.logo || '').replace(/\{c1\}/g, c1).replace(/\{c2\}/g, c2);
  return `<svg class="mk" viewBox="0 0 32 32" aria-hidden="true">${g}</svg>`;
}

export function themeCss(t) {
  const X = t.extra ? `@media(prefers-color-scheme:light){${t.extra}}` : ''; // 사이트별 추가 꾸밈 (밝은 화면에서만)
  const L = t.light, D = t.dark, T = t.tiles;
  const vars = o => Object.entries(o).filter(([, v]) => v).map(([k, v]) => `--${k}:${v}`).join(';');
  const imp = ((t.skin || '').match(/^@import url\('[^']*'\);/) || [''])[0], sk = (t.skin || '').slice(imp.length); // 글꼴 불러오기는 맨 앞에 와야 한다
  return `${imp}:root{${vars(L)};--grad:linear-gradient(135deg,var(--p1),var(--p2))}`
    + `@media(prefers-color-scheme:dark){:root{${vars(D)}}}`
    + `.t1{background:${T.t1.bg};color:${T.t1.ink}}.t2{background:${T.t2.bg};color:${T.t2.ink}}`
    + `@media(prefers-color-scheme:dark){.t1{background:${T.t1.dbg || T.t1.bg};color:${T.t1.dink || T.t1.ink}}.t2{background:${T.t2.dbg || T.t2.bg};color:${T.t2.dink || T.t2.ink}}}` + X + sk;
}

// 모든 사이트가 쓰는 썸네일 움직임 (움직임 줄이기 설정이면 꺼진다)
const MOTION = `@media(prefers-reduced-motion:no-preference){.pi::after{content:'';position:absolute;inset:-20% auto -20% -60%;width:40%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.55),transparent);transform:skewX(-18deg);pointer-events:none;opacity:0}.pc:hover .pi::after{animation:vshine .9s ease}@keyframes vshine{0%{left:-60%;opacity:1}100%{left:130%;opacity:1}}.pc:hover .pi img{transform:scale(1.09) rotate(-.8deg)}.pi img{transition:transform .6s cubic-bezier(.2,.8,.2,1)}.pc:hover{transform:translateY(-7px) rotate(-.4deg)}.rail .pc:nth-child(-n+6) .pi{animation:vfloat 4.5s ease-in-out infinite}.rail .pc:nth-child(2n) .pi{animation-delay:-1.2s}.rail .pc:nth-child(3n) .pi{animation-delay:-2.4s}@keyframes vfloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}.rkb.top{animation:vpulse 2.4s ease-in-out infinite}@keyframes vpulse{0%,100%{box-shadow:0 0 0 0 color-mix(in srgb,var(--p1) 45%,transparent)}50%{box-shadow:0 0 0 7px color-mix(in srgb,var(--p1) 0%,transparent)}}.slide.on .bg img{animation:vken 9s ease-out both}@keyframes vken{from{transform:scale(1)}to{transform:scale(1.08)}}.pi{font-size:2.4rem}.pi:not(:has(img)){animation:vfloat 3s ease-in-out infinite}}`;

// 브라우저 쪽 코드(app.js)가 쓰는 사이트 정보
export function clientSite(site) {
  return {
    id: site.id, studio: site.studio || '', name: site.name, empty: site.emptyIcon, heroEmpty: site.heroEmpty, tiles: site.tiles,
    types: site.types || [], noBanner: !!site.noBanner, plain: !!site.plain, cats: Object.keys(site.cats), guides: Object.keys(site.guides || {}), icons: Object.fromEntries(Object.entries(site.cats).map(([c, v]) => [c, v.icon]))
  };
}

// 사이트 이름에서 강조할 글자(markChars)를 따로 감싼다 (예: 존과 살을 크고 알록달록하게)
function markName(site) {
  let h = esc(site.name);
  (site.markChars || []).forEach((c, i) => { h = h.replace(c, `<b class="zp zp-${i}">${c}</b>`); });
  return h;
}

export function renderShell(site, html) {
  const hostName = new URL(site.host).hostname;
  const promos = site.noBanner ? [] : PROMOS.filter(p => p.site !== site.id).map(p => [p.id, p.text, p.url, p.site]);
  const partner = site.partner && SITES[site.partner]; // 서로 배너를 더 자주 보여 주는 짝 사이트 (쁘띠.끄와 뷰티 혼)
  const partnerHost = partner ? new URL(partner.host).hostname : '';
  const map = {
    PARTNER_SITE: partner ? partner.id : '', PARTNER_HOST: partnerHost, PARTNER_RATE: String(site.partnerRate || 0.7),
    TITLE: esc(site.title), DESC: esc(site.desc), THEME_COLOR: esc(site.theme.color),
    HOT: (site.hot || []).slice(0, 10).map(w => `<a href="/s/${encodeURIComponent(w)}">${esc(w)}</a>`).join(''),
    NAME: esc(site.name), NAME_HTML: markName(site), MARK: logoSvg(site, 'var(--p1)', 'var(--p2)'), TOPBAR: esc(site.topbar), SEARCH: esc(site.searchPlaceholder),
    DISC: site.plain ? '' : esc(DISC), DISC_TOP: site.plain ? '' : esc(DISC.replace(/^이 포스팅은 /, "").replace(/제공받습니다\.$/, "제공 받을 수도 있습니다.")), HOSTNAME: esc(hostName),
    THEME_CSS: themeCss(site.theme) + MOTION + (site.noBanner ? '#promo,.promo2{display:none!important}' : '') + (site.plain ? '.feebar,.disc{display:none!important}' : '') + '.types{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px}.types a{display:block;text-decoration:none;color:inherit;border-radius:14px;overflow:hidden;background:var(--card);border:1px solid var(--line)}.types img{width:100%;height:auto;display:block}.types b{display:block;padding:8px 10px 0}.types small{display:block;padding:0 10px 10px;color:var(--mute)}', SITE_JSON: js(clientSite(site)), PROMOS: js(promos)
  };
  if (site.plain) html = html.replace(/<p>[^<]*쿠팡[^<]*<\/p>\s*/g, '').replace(/<meta name="robots" content="index[^>]*>/, '').replace('</head>', '<meta name="robots" content="noindex,nofollow"></head>');
  return html.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in map ? map[k] : m));
}

// 정적 파일 응답이 HTML이면 사이트 설정으로 채워서 돌려준다 (그 밖의 파일은 그대로)
export async function shellResponse(site, res) {
  const type = res.headers.get('content-type') || '';
  if (!res.ok || !type.includes('text/html')) return res;
  const headers = new Headers(res.headers);
  headers.delete('content-length');
  headers.delete('etag');
  return new Response(renderShell(site, await res.text()), { status: res.status, headers });
}

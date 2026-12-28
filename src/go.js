// 쿠팡으로 넘어가기 전에 보여 주는 안내 페이지 (소개만 하는 사이트라는 안내와 수수료 문구를 보여 주고 17초 뒤 이동한다)
import { DISC } from '../sites/index.js';
import { themeCss, logoSvg } from './shell.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SECONDS = 17;

export function goPage(site, code, p, recs = [], bm = false, share = false, src = '') {
  const go = `/${code}?go=1${src === 'shorts' ? '&s=sh' : ''}`; // 숏폼에서 온 클릭 표시를 이어 준다
  const name = esc(site.name);
  const price = p && p.price ? `${Number(p.price).toLocaleString('ko-KR')}원` : '';
  const prod = p
    ? `<div class="pd">${p.image ? `<img src="${esc(p.image)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<div><b>${esc(p.name)}</b>${price ? `<span>${price}</span>` : ''}</div></div>`
    : '';
  const rc = recs.length ? `<div class="rc"><p>이런 상품도 있어요</p><div class="rg">${recs.map(r => `<a href="${/^\/[a-z0-9]{4}$/.test(r.url || '') ? esc(r.url) + '?go=1' : '/item/' + esc(r.id)}" rel="sponsored nofollow noopener">${r.image ? `<img src="${esc(r.image)}" alt="" referrerpolicy="no-referrer" loading="lazy" onerror="this.remove()">` : ''}<b>${esc(r.name)}</b>${r.price ? `<span>${Number(r.price).toLocaleString('ko-KR')}원</span>` : ''}</a>`).join('')}</div></div>` : '';
  const ogT = p && p.name ? `${p.name}${price ? ' ' + price : ''} | ${site.name}` : `${site.name} | ${site.title || ''}`, ogD = '쿠팡 인기 상품 소개 · 가격과 재고는 쿠팡에서 확인하세요';
  const ogI = p && p.image ? (/^https?:/.test(p.image) ? p.image : (site.host || '') + p.image) : '';
  const og = `<meta property="og:type" content="website"><meta property="og:site_name" content="${name}"><meta property="og:title" content="${esc(ogT)}"><meta property="og:description" content="${esc(ogD)}">${ogI ? `<meta property="og:image" content="${esc(ogI)}"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="${esc(ogI)}">` : ''}`;
  const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">${og}<title>${name} | 쿠팡으로 이동합니다</title>
${bm || share ? '' : `<noscript><meta http-equiv="refresh" content="${SECONDS};url=${go}"></noscript>`}
<style>${themeCss(site.theme)}
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;background:var(--bg);color:var(--ink);font-family:Pretendard Variable,Pretendard,-apple-system,'Noto Sans KR',system-ui,sans-serif;padding:16px}
.card{width:min(460px,100%);background:var(--card);border:1px solid var(--line);border-radius:22px;padding:26px 22px;box-shadow:var(--shadow);text-align:center}
.lg{font-weight:900;font-size:1.35rem;letter-spacing:-.03em}.lg .mk{width:1.25em;height:1.25em;vertical-align:-.26em;margin-right:.12em}.ti{margin:16px 0 4px;padding:16px 12px;border-radius:16px;background:var(--grad);color:#fff;font-weight:900;font-size:1.5rem;line-height:1.3;letter-spacing:-.04em;word-break:keep-all;text-shadow:0 2px 6px rgba(0,0,0,.18)}@keyframes dk{0%,100%{transform:scale(1)}14%{transform:scale(1.07)}28%{transform:scale(1)}42%{transform:scale(1.05)}70%{transform:scale(1)}}.ti{animation:dk 1.3s ease-in-out infinite;transform-origin:center;will-change:transform}
h1{font-size:1.12rem;margin:14px 0 6px;letter-spacing:-.02em}.sub{color:var(--mute);font-size:.86rem;line-height:1.6;margin:0 0 14px}
.pd{display:flex;gap:12px;align-items:center;text-align:left;background:var(--soft);border-radius:14px;padding:10px;margin:0 0 14px}
.pd img{width:72px;height:72px;object-fit:cover;border-radius:10px;background:#fff;flex:none}.pd b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:.86rem;line-height:1.4}.pd span{display:block;margin-top:4px;font-weight:900;color:var(--p1)}
.rc{margin:0 0 14px}.rc p{margin:0 0 8px;font-size:.82rem;font-weight:800;color:var(--mute)}.rg{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.rg a{display:block;text-decoration:none;color:var(--ink);background:var(--soft);border-radius:12px;padding:6px;text-align:center}.rg img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:8px;background:#fff;display:block}.rg b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:.72rem;line-height:1.35;margin-top:5px}.rg span{display:block;font-weight:900;color:var(--p1);font-size:.76rem;margin-top:2px}
.note{background:var(--soft);border:1.5px solid var(--p1);border-radius:14px;padding:12px 14px;font-size:.84rem;line-height:1.6;text-align:left;margin:0 0 10px}.note b{color:var(--p1)}
.fee{color:var(--mute);font-size:.78rem;line-height:1.55;margin:0 0 16px}
.bar{position:relative;height:18px;border-radius:99px;background:var(--line);overflow:hidden;margin:0 0 8px;box-shadow:inset 0 1px 3px rgba(0,0,0,.12)}.bar i{display:block;height:100%;width:0;background:var(--grad);border-radius:99px;will-change:width}.bar em{position:absolute;inset:0;display:grid;place-items:center;font-style:normal;font-size:.72rem;font-weight:900;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.55);letter-spacing:.02em}
.cd{font-size:.86rem;color:var(--mute);margin:0 0 14px}.cd b{color:var(--p1);font-size:1rem}
.btn{display:block;padding:14px;border-radius:14px;font-weight:900;text-decoration:none;font-size:1rem}.go{background:var(--grad);color:#fff}.bk{margin-top:8px;color:var(--mute);font-size:.84rem;font-weight:700}
</style></head><body><main class="card">
<div class="lg">${logoSvg(site, 'var(--p1)', 'var(--p2)')}${name}</div>
<div class="ti">${esc(site.title || site.name)}</div>
${share ? '<h1>쿠팡 상품 소개</h1>\n<p class="sub">아래 버튼을 누르면 쿠팡 상품 페이지로 이동해요</p>' : bm ? '<h1>이 상품을 북마크에 추가하세요</h1>\n<p class="sub">아래 상품을 나중에 북마크에서 열면 기다리지 않고 바로 쿠팡 상품 페이지로 연결돼요</p>' : '<h1>쿠팡으로 이동합니다</h1>\n<p class="sub">아래 상품 페이지로 연결해 드려요</p>'}
${prod}
${rc}
<div class="note"><b>안내</b> ${name}은 상품을 소개만 하는 사이트예요. 상품 판매와 배송과 교환과 환불은 쿠팡에서 직접 처리하며 ${name}은 판매 당사자가 아닙니다.</div>
<p class="fee">${esc(DISC)}</p>
${share ? '' : bm ? '<div class="note"><b>북마크 방법</b><br>키보드 <b>Ctrl + D</b> (맥은 <b>⌘ + D</b>)를 누르세요<br>폰은 브라우저 메뉴에서 북마크(즐겨찾기) 추가를 누르세요</div>' : `<div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"><i id="b"></i><em id="pc">0%</em></div>
<p class="cd"><b id="n">${SECONDS.toFixed(1)}</b>초 뒤에 자동으로 이동합니다</p>`}
<a class="btn go" id="g" href="${go}" rel="sponsored nofollow noopener">바로 쿠팡으로 가기 →</a>
<a class="btn bk" href="#" onclick="${bm ? "window.close();location.href='/';return false" : "history.length>1?history.back():location.href='/';return false"}">${bm ? '닫기' : '돌아가기'}</a>
</main>
${bm || share ? (bm ? `<script>try{history.replaceState(null,'','/${code}b')}catch(e){}</script>` : '') : `<script>(function(){var T=${SECONDS}*1000,n=document.getElementById('n'),b=document.getElementById('b'),pc=document.getElementById('pc'),g=document.getElementById('g').href,t0=performance.now(),m=0;
function f(now){var e=Math.min(now-t0,T),r=e/T;b.style.width=(r*100)+'%';pc.textContent=Math.floor(r*100)+'%';n.textContent=((T-e)/1000).toFixed(1);if(e>=T){if(!m){m=1;location.replace(g)}return}requestAnimationFrame(f)}
requestAnimationFrame(f)})();</script>`}
</body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex,nofollow' } });
}

// 진입점: 방문한 주소로 어느 사이트인지 찾아 그 사이트의 설정과 저장소로 요청을 처리한다
import { SITES, DEFAULT_SITE, siteForHost, redirectForHost, studioForHost, AUTO_PROMOS } from '../sites/index.js';
import { createCommunity } from './community.js';
import { createAnalytics } from './analytics.js';
import { createSeo } from './seo.js';
import { createGlobalSeo } from './global-seo.js';
import { providerReady } from './providers.js';
import { createSite } from './engine.js';
import { shellResponse } from './shell.js';
import { liveRoute } from './live.js';
import { bnBeacon, bnPrune } from './banner-stats.js';
import { pullRevenue } from './revenue.js';

// 사이트마다 엔진을 한 번만 만들어 둔다 (인스턴스가 살아 있는 동안 재사용)
const engines = new Map();
function engineFor(site) {
  let e = engines.get(site.id);
  if (!e) {
    const community = createCommunity(site);
    const analytics = createAnalytics(site, community);
    const seo = (site.lang === 'en' ? createGlobalSeo(site) : createSeo(site)).seo;
    e = createSite(site, { analytics, seo, community });
    engines.set(site.id, e);
  }
  return e;
}

// 사이트별 저장소: 기본 사이트는 DATA와 DB 그리고 나머지는 DATA_사이트이름과 DB_사이트이름 (wrangler.toml 참고)
function bind(env, site) {
  const sfx = site.id === DEFAULT_SITE ? '' : '_' + site.id.toUpperCase();
  const DATA = env['DATA' + sfx];
  const DB = env['DB' + sfx];
  if (!DATA) return null;
  return {
    ...env, DATA, DB, G: env.DATA, GDB: env.DB, // G는 세 사이트가 함께 쓰는 쿠팡 호출 횟수 저장소
    ADMIN_PASSWORD: env['ADMIN_PASSWORD' + sfx] || env.ADMIN_PASSWORD,
    ASSETS: { fetch: async r => shellResponse(site, await env.ASSETS.fetch(r)) } // HTML 틀은 사이트별로 채워서 준다
  };
}

// 메일 구독 띠: usb.kr 의 sub.js 한 줄을 HTML 페이지 끝에 붙인다 (usb.kr 쪽에서 허용한 도메인만 · 관리자와 이동 화면은 제외)
const SUB_SITES = new Set(['vuty', 'bodcar', 'seareal', 'zakgong', 'pemily', 'noridong', 'bebepong', 'moban', 'mogun', 'mohyo', 'mohon', 'honsu', 'trip']);
// 구독 띠 색을 사이트 대표색(theme.light.p1)에 맞춘다 (sub.js 의 기본 보라색을 덮어쓴다)
const subCss = (site) => {
  const c = (site.theme && site.theme.light && site.theme.light.p1) || '';
  return /^#[0-9a-f]{6}$/i.test(c) ? '<style>#subbar{background:' + c + '!important}#subbar button:not(.x){color:' + c + '!important}#subbar input[type=email]:focus{outline:2px solid #fff}</style>' : '';
};
async function withSub(site, url, res) {
  if (!SUB_SITES.has(site.id) || /^\/(0|go|api)(\/|$)/.test(url.pathname) || !res.ok || !(res.headers.get('content-type') || '').includes('text/html')) return res;
  const headers = new Headers(res.headers);
  headers.delete('content-length');
  headers.delete('etag');
  const html = await res.text();
  return new Response(html.includes('</body>') ? html.replace('</body>', () => subCss(site) + '<script src="https://usb.kr/sub.js" defer></script></body>') : html, { status: res.status, headers });
}

// 등록된 도메인이 아니면(workers.dev 미리보기 등) ?site=이름 또는 쿠키로 사이트를 고를 수 있다
function pick(url, req) {
  const real = siteForHost(url.hostname);
  if (real) return { site: real, set: null };
  const q = url.searchParams.get('site');
  const ck = (req.headers.get('cookie') || '').match(/(?:^|;\s*)site=([a-z]+)/);
  const id = SITES[q] ? q : ck && SITES[ck[1]] ? ck[1] : DEFAULT_SITE;
  return { site: SITES[id], set: SITES[q] ? q : null };
}

// 모든 응답에 붙이는 보안 헤더
const SEC = {
  'strict-transport-security': 'max-age=31536000',
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-frame-options': 'SAMEORIGIN',
  'permissions-policy': 'camera=(), microphone=(), geolocation=(), payment=()'
};
const secure = res => {
  if (res.status === 101) return res;
  const r = new Response(res.body, res);
  for (const [k, v] of Object.entries(SEC)) if (!r.headers.has(k)) r.headers.set(k, v);
  return r;
};

export default {
  async fetch(req, env, ctx) {
    const res = await this.handle(req, env, ctx);
    const st = siteForHost(new URL(req.url).hostname);
    if (st && st.plain && res.status !== 101) { const r = new Response(res.body, res); r.headers.set('x-robots-tag', 'noindex, nofollow'); return r; } // 임시 테스트 사이트는 검색엔진에 숨긴다
    return res;
  },
  async handle(req, env, ctx) {
    const url = new URL(req.url);
    const sd = studioForHost(url.hostname); // 하위 주소의 제작 안내 페이지: 첫 화면과 로봇 파일만 열고 나머지는 대표 주소로 보낸다
    if (sd) {
      if (url.pathname.startsWith('/shorts/')) { const lr = await liveRoute(url, env, req); if (lr) return secure(lr); }
      if (!['/', '/robots.txt', '/favicon.svg'].includes(url.pathname)) return secure(Response.redirect(sd.host + url.pathname + url.search, 301));
      const e = bind(env, sd);
      if (!e) return new Response('이 사이트의 저장소가 연결되지 않았습니다', { status: 503 });
      return secure(await engineFor(sd).fetch(req, e, ctx));
    }
    const to = redirectForHost(url.hostname); // 다른 주소로 들어오면 경로와 검색어를 그대로 두고 대표 주소로 영구 이동
    if (to) return secure(Response.redirect(to + url.pathname + url.search, 301));
    const real = siteForHost(url.hostname);
    if (real && url.hostname !== new URL(real.host).hostname) return secure(Response.redirect(real.host + url.pathname + url.search, 301)); // www 주소는 대표 주소로 영구 이동
    if (real && (url.pathname === '/sub/confirm' || url.pathname === '/sub/unsub')) { // 구독 확인과 거부 링크를 각 사이트 주소로 받아 메일 서버(usb.kr)가 처리한다
      const r = await fetch('https://usb.kr' + url.pathname + url.search);
      return new Response(r.body, { status: r.status, headers: { 'content-type': r.headers.get('content-type') || 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
    }
    if (url.pathname === '/api/promos') { // 매일 새로 만드는 배너 목록 (usb.kr이 가져다 쓴다)
      const items = AUTO_PROMOS.map(b => ({ id: b.id, text: b.text, url: b.url, host: SITES[b.site] ? SITES[b.site].host : '' }));
      return secure(new Response(JSON.stringify(items), { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'public,max-age=3600' } }));
    }
    if (url.pathname === '/api/mail-domains') { // 메일 발송 화면(mail.usb.kr)이 가져다 쓰는 도메인 목록 — 사이트를 추가하면 여기에 자동으로 들어온다
      const set = new Set(); // 사이트마다 최종 주소 하나만 낸다: .com 이 있으면 .com 없으면 .kr 이 최종이고 나머지(co.kr 등)는 목록에서 뺀다
      for (const s of Object.values(SITES)) {
        const ds = [...new Set([new URL(s.host).hostname, ...(s.domains || []), ...(s.redirects || [])].map(d => String(d).replace(/^(?:www|finds)\./, '')))].filter(d => !d.endsWith('.zakgong.com') && !d.endsWith('.usb.kr')); // 임시 하위 주소는 메일 발송 도메인이 아니다
        const pick = ds.find(d => d.endsWith('.com')) || ds.find(d => /\.kr$/.test(d) && !d.endsWith('.co.kr')) || ds[0];
        if (pick) set.add(pick);
      }
      return secure(new Response(JSON.stringify([...set].sort()), { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'public,max-age=600' } }));
    }
    if (url.pathname === '/api/today-visitors') { // 도메인 목록 화면(usb.kr/0/domains)이 쓰는 사이트별 오늘 방문자 수 (한국시간 0시부터 24시)
      const DAY = 86400e3, t0 = Math.floor((Date.now() + 9 * 3600e3) / DAY) * DAY - 9 * 3600e3;
      const rows = await Promise.all(Object.values(SITES).map(async s => {
        const e = bind(env, s);
        let u = null;
        try { const r = e && e.DB && await e.DB.prepare("SELECT COUNT(DISTINCT CASE WHEN type='view' THEN vid END) u FROM hits WHERE bot=0 AND ts>=? AND ts<?").bind(t0, t0 + DAY).first(); u = r ? r.u || 0 : null; } catch (x) {}
        const names = [new URL(s.host).hostname, ...(s.domains || []), ...(s.redirects || [])].map(d => String(d).replace(/^(?:www|finds)\./, ''));
        return { id: s.id, host: new URL(s.host).hostname, domains: [...new Set(names)], u };
      }));
      return secure(new Response(JSON.stringify(rows), { headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'cache-control': 'public,max-age=60' } }));
    }
    if (url.pathname === '/05c664617a377916dd44e02024763a73.txt') return new Response('05c664617a377916dd44e02024763a73', { headers: { 'content-type': 'text/plain' } }); // IndexNow 소유 확인 파일
    { const nf = real && real.verify && real.verify.naverFile; if (nf && url.pathname === '/' + nf + '.html') return new Response('naver-site-verification: ' + nf + '.html', { headers: { 'content-type': 'text/html' } }); } // 네이버 소유확인 파일
    if (url.pathname === '/api/bn') return bnBeacon(req, env, ctx); // 배너 노출과 클릭 신호
    const lr = await liveRoute(url, env, req); // 실시간 배너 그림과 목록
    if (lr) return secure(lr);
    const { site, set } = pick(url, req);
    const senv = bind(env, site);
    if (!senv) return new Response('이 사이트의 저장소가 연결되지 않았습니다', { status: 503 });
    let res = secure(await engineFor(site).fetch(req, senv, ctx));
    res = await withSub(site, url, res);
    if (!set) return res;
    res.headers.append('set-cookie', `site=${set}; Path=/; Max-Age=3600`);
    return res;
  },

  // 매시간 모자란 사이트 두 곳만 차례로 갱신한다 (쿠팡 검색은 시간당 10번이라 두 곳이 4번씩 나눠 쓴다)
  // 모자람 = 상품이 없는 분야(분야마다 가중) + 상품 40개에 못 미친 수. 모자란 곳이 두 곳보다 적으면 가장 오래 갱신 안 한 곳으로 채운다
  async scheduled(_evt, env, ctx) {
    const ids = (env.CRON_SITES || Object.keys(SITES).join(',')).split(',').map(s => s.trim()).filter(id => SITES[id]);
    const hour = new Date().getUTCHours();
    if (ids.length) {
      const need = [], stat = [];
      for (const id of ids) {
        const e = bind(env, SITES[id]);
        if (!e || !providerReady(SITES[id], env)) continue; // 공급처 키가 아직 없는 사이트는 건너뛴다
        let n = 0, empty = 0, thin = 0, oldest = 0, upd = 0;
        try {
          const pj = JSON.parse((await e.DATA.get('products')) || 'null') || {}, list = pj.products || [];
          upd = pj.updatedAt ? Date.parse(pj.updatedAt) || 0 : 0;
          n = list.length;
          const cnt = {};
          for (const p of list) cnt[p.category] = (cnt[p.category] || 0) + 1;
          const cs = Object.keys(SITES[id].cats);
          empty = cs.filter(c => !cnt[c]).length;
          thin = cs.filter(c => cnt[c] && cnt[c] < 5).length; // 상품이 다섯 개 미만인 분야도 모자란 것으로 본다
          const pool = JSON.parse((await e.DATA.get('pool')) || '{}');
          const ts = Object.entries(pool).filter(([k]) => !k.startsWith('__best')).map(([, v]) => (v && v.t) || 0);
          oldest = ts.length ? Math.min(...ts) : 0;
        } catch (x) {}
        stat.push({ id, n, empty, thin, oldest: upd || oldest });
      }
      // 다른 사이트 평균 상품 수에 못 미치는 사이트는 그만큼 모자란 것으로 본다 (새 사이트가 평균까지 빨리 차오르게)
      const avg = stat.length > 1 ? stat.reduce((a, x) => a + x.n, 0) / stat.length : 0, goal = Math.max(40, Math.round(avg)); // 새 사이트는 평균 100% 까지 우선으로 채운다
      for (const x of stat) need.push({ id: x.id, lack: x.empty * 100 + x.thin * 40 + Math.max(0, goal - x.n), oldest: x.oldest, rot: (ids.indexOf(x.id) - (hour % ids.length) + ids.length) % ids.length });
      const OLD = Date.now() - 7 * 3600e3; // 7시간 넘게 갱신 안 된 사이트를 가장 먼저 (모자란 새 사이트가 자리를 독차지해 기존 사이트가 밀리는 것을 막는다)
      need.sort((a, b) => (b.oldest < OLD) - (a.oldest < OLD) || (b.oldest < OLD && a.oldest < OLD ? a.oldest - b.oldest : 0) || (b.lack > 0) - (a.lack > 0) || b.lack - a.lack || a.oldest - b.oldest || a.rot - b.rot);
      const picks = need.slice(0, 2);
      ctx.waitUntil((async () => {
        for (const p of picks) {
          const site = SITES[p.id], senv = bind(env, site);
          if (senv) await engineFor(site).refresh(senv, { perRun: p.lack > goal / 2 ? 6 : picks.length > 1 ? 4 : 7 }).catch(e => console.error('refresh', p.id, e.message));
        }
      })());
    }
    ctx.waitUntil(pullRevenue(env).then(r => console.log('rev', JSON.stringify(r))).catch(e => console.error('rev', e.message))); // 하루 한 번 쿠팡 수익 보고서 (20시간 안에 받았으면 건너뛴다)
    ctx.waitUntil(kickGithub(env, hour).catch(e => console.error('kick', e.message))); // GitHub 예약 실행이 늦거나 안 돌 때를 대비해 Cloudflare 예약이 직접 깨운다
    if (hour === 20) { // 하루에 한 번 오래된 접속 기록을 정리한다
      ctx.waitUntil(bnPrune(env));
      for (const site of Object.values(SITES)) {
        const senv = bind(env, site);
        if (senv) ctx.waitUntil(engineFor(site).analytics.pruneOld(senv));
      }
    }
  }
};

// 작업: 2026-12-29 05:36 (KST) · uptime 과 maintenance 만 깨운다 (배너와 숏폼은 Oracle VM 의 cron 이 만든다)
// GitHub 의 예약 실행은 몇 시간씩 늦거나 건너뛰는 일이 있어서 Cloudflare 예약(정각마다)이 대신 작업을 깨운다. 시크릿 GITHUB_DISPATCH_TOKEN(저장소 Actions 쓰기 권한)이 있을 때만 동작한다
async function kickGithub(env, hour) {
  const tok = env.GITHUB_DISPATCH_TOKEN;
  if (!tok) return;
  const gh = (wf, inputs) => fetch(`https://api.github.com/repos/my0z/vutykr/actions/workflows/${wf}/dispatches`, {
    method: 'POST',
    headers: { authorization: `Bearer ${tok}`, accept: 'application/vnd.github+json', 'user-agent': 'vutykr-cron', 'x-github-api-version': '2022-11-28', 'content-type': 'application/json' },
    body: JSON.stringify({ ref: 'main', inputs: inputs || {} }),
  });
  if (hour % 3 === 0) { const r = await gh('uptime.yml'); if (!r.ok) console.error('uptime dispatch', r.status); } // 3시간마다 사이트가 살아 있는지 확인한다 (이상이 있을 때만 실패 메일)
  if (hour === 21) { const r = await gh('maintenance.yml'); if (!r.ok) console.error('maintenance dispatch', r.status); } // 한국 시간 오전 6시: 백업과 점검
}

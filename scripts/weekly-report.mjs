// 주간 리포트: 7일 동안의 사람 방문과 클릭과 검색 유입과 상품 수를 모아 마크다운으로 만든다 (GitHub 이슈로 올려 메일로 받는다)
const { CLOUDFLARE_API_TOKEN: T, CLOUDFLARE_ACCOUNT_ID: A } = process.env;
const api = (p, o = {}) => fetch(`https://api.cloudflare.com/client/v4/accounts/${A}${p}`, { ...o, headers: { authorization: `Bearer ${T}`, 'content-type': 'application/json' } }).then(r => r.json());
const SITES = [['쁘띠.끄', 'vuty.kr', 'vutykr-db'], ['bodcar', 'bodcar.com', 'bodcar-db'], ['seareal', 'seareal.kr', 'seareal-db'], ['zakgong', 'zakgong.com', 'vutykr-db-zakgong'], ['pemily', 'pemily.kr', 'vutykr-db-pemily'], ['bbping', 'bbping.kr', 'vutykr-db-bebepong'], ['노리동', 'noridong.com', 'vutykr-db-noridong'], ['모두의 반찬', 'moban.kr', 'vutykr-db-moban'], ['모두의 건강', 'mogun.kr', 'vutykr-db-mogun'], ['모두의 효도', 'mohh.kr', 'vutykr-db-mohyo'], ['존이 추천하는 살림템', 'zonsal.com', 'vutykr-db-mohon'], ['뷰티 혼', 'vutyhon.com', 'vutykr-db-honsu']];
const now = Date.now(), since = now - 7 * 864e5, since2 = now - 14 * 864e5;
const dbs = Object.fromEntries(((await api('/d1/database?per_page=50')).result || []).map(d => [d.name, d.uuid]));
const q = async (name, sql) => { try { const r = await api(`/d1/database/${dbs[name]}/query`, { method: 'POST', body: JSON.stringify({ sql }) }); return (r.result && r.result[0] && r.result[0].results) || []; } catch (e) { return []; } };
const SRC = "CASE WHEN ref='' THEN '직접' WHEN ref LIKE '%google.%' THEN '구글' WHEN ref LIKE '%naver.%' THEN '네이버' WHEN ref LIKE '%daum.%' OR ref LIKE '%kakao.%' THEN '다음' WHEN ref LIKE '%bing.%' THEN '빙' WHEN ref LIKE '%threads.%' OR ref LIKE '%instagram.%' OR ref LIKE '%facebook.%' THEN 'SNS' ELSE '기타' END";
const get = async u => { try { return await (await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 Chrome/120' } })).json(); } catch (e) { return null; } };
const txt = async u => { try { return await (await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 Chrome/120' } })).text(); } catch (e) { return ''; } };
const rows = [], tops = [];
for (const [label, host, db] of SITES) {
  const [cur] = await q(db, `SELECT SUM(type='view') v, COUNT(DISTINCT CASE WHEN type='view' THEN iph END) u, SUM(type='click') c, SUM(type='click' AND country='KR') kc FROM hits WHERE bot=0 AND ts>=${since}`);
  const [prev] = await q(db, `SELECT SUM(type='view') v, SUM(type='click') c FROM hits WHERE bot=0 AND ts>=${since2} AND ts<${since}`);
  const src = await q(db, `SELECT ${SRC} k, COUNT(*) n FROM hits WHERE bot=0 AND type='view' AND ts>=${since} GROUP BY k ORDER BY n DESC`);
  const kr = await q(db, `SELECT SUM(country='KR') k, COUNT(*) n FROM hits WHERE bot=0 AND type='view' AND ts>=${since}`);
  const land = await q(db, `SELECT name k, COUNT(*) n FROM hits WHERE bot=0 AND type='view' AND code='page' AND ts>=${since} GROUP BY name ORDER BY n DESC LIMIT 3`);
  const clk = await q(db, `SELECT name k, COUNT(*) n FROM hits WHERE bot=0 AND type='click' AND ts>=${since} GROUP BY name ORDER BY n DESC LIMIT 3`);
  const [sh] = await q(db, `SELECT SUM(type='view') v, SUM(type='click') c FROM hits WHERE bot=0 AND src='shorts' AND ts>=${since}`); // 숏폼에서 온 방문과 클릭
  const bots = await q(db, `SELECT COUNT(*) n FROM hits WHERE bot=1 AND ts>=${since}`);
  const p = await get(`https://${host}/api/products`);
  const sm = await txt(`https://${host}/sitemap.xml`);
  const eng = src.filter(r => ['구글', '네이버', '다음', '빙'].includes(r.k)).reduce((a, r) => a + r.n, 0);
  const v = (cur && cur.v) || 0, c = (cur && cur.c) || 0, pv = (prev && prev.v) || 0, pc = (prev && prev.c) || 0;
  const d = (a, b) => (a === b ? '→' : a > b ? `▲${a - b}` : `▼${b - a}`);
  rows.push(`| ${label} | ${v} (${d(v, pv)}) | ${(cur && cur.u) || 0} | ${c} (${d(c, pc)}) | ${(cur && cur.kc) || 0} | ${eng} | ${kr[0] && kr[0].n ? Math.round(kr[0].k / kr[0].n * 100) : 0}% | ${p ? p.products.length : '?'} | ${(sm.match(/\/t\//g) || []).length} | ${(bots[0] && bots[0].n) || 0} |`);
  const t1 = land.map(r => `${r.k} ${r.n}`).join(' / '), t2 = clk.map(r => `${String(r.k).slice(0, 24)} ${r.n}`).join(' / ');
  if (t1 || t2 || src.length) tops.push(`- **${label}** 유입: ${src.map(r => `${r.k} ${r.n}`).join(' · ') || '없음'}${t1 ? `\n  - 들어온 페이지: ${t1}` : ''}${t2 ? `\n  - 많이 누른 상품: ${t2}` : ''}${sh && (sh.v || sh.c) ? `\n  - 숏폼: 방문 ${sh.v || 0} · 쿠팡 클릭 ${sh.c || 0}` : ''}`);
}
const live = await get('https://vuty.kr/api/live');
const items = Array.isArray(live) ? live : (live && live.items) || [];
const usbV = (await q('new-usb-db', `SELECT SUM(n) s FROM visits WHERE day>='${new Date(since).toISOString().slice(0, 10)}'`))[0];
const usbSrc = await q('new-usb-db', `SELECT v k, SUM(n) n FROM v_stats WHERE k='src' AND day>='${new Date(since).toISOString().slice(0, 10)}' GROUP BY v ORDER BY n DESC`);

// 서치콘솔 노출과 클릭 (GSC_SA_JSON 시크릿이 있을 때만: 서비스 계정을 서치콘솔 사용자로 추가해야 한다)
import { createSign } from 'node:crypto';
let gsc = '';
if (process.env.GSC_SA_JSON) {
  try {
    const sa = JSON.parse(process.env.GSC_SA_JSON), b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url'), t0 = Math.floor(Date.now() / 1000);
    const un = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/webmasters.readonly', aud: 'https://oauth2.googleapis.com/token', iat: t0, exp: t0 + 3000 });
    const jwt = un + '.' + createSign('RSA-SHA256').update(un).sign(sa.private_key, 'base64url');
    const tk = (await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + jwt })).json()).access_token;
    const day = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
    const lines = [];
    for (const [label, host] of SITES) {
      let got = null;
      for (const site of ['sc-domain:' + host.replace(/^[^.]+\.(zakgong\.com)$/, '$1'), 'https://' + host + '/']) {
        const r = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`, { method: 'POST', headers: { authorization: 'Bearer ' + tk, 'content-type': 'application/json' }, body: JSON.stringify({ startDate: day(9), endDate: day(2), dimensions: ['query'], rowLimit: 5 }) });
        if (r.ok) { got = await r.json(); got.site = site; break; }
      }
      if (!got) { lines.push(`- **${label}** 조회 안 됨 (서비스 계정이 서치콘솔 사용자로 추가됐는지 확인)`); continue; }
      const rs = got.rows || [], tot = rs.reduce((a, x) => [a[0] + x.clicks, a[1] + x.impressions], [0, 0]);
      lines.push(`- **${label}** 상위 검색어 합계 노출 ${tot[1]} 클릭 ${tot[0]}${rs.length ? ' · ' + rs.map(x => `${x.keys[0]}(${x.impressions}/${x.clicks})`).join(' ') : ' · 아직 노출 없음'}`);
    }
    gsc = '\n### 구글 검색 (노출/클릭, 최근 7일)\n' + lines.join('\n') + '\n';
  } catch (e) { gsc = '\n### 구글 검색\n- 조회 실패: ' + e.message + '\n'; }
} else gsc = '\n### 구글 검색\n- 아직 연결 전입니다 (GitHub 시크릿 GSC_SA_JSON 필요)\n';

// 쿠팡 파트너스 수익 (워커가 하루 한 번 받아 D1 vutykr-db 의 rev 표에 쌓는다 · 키를 따로 넣을 필요 없음)
let cp = '';
{
  const d7 = new Date(Date.now() + 9 * 36e5 - 7 * 864e5).toISOString().slice(0, 10).replace(/-/g, '');
  const S = f => `SUM(json_extract(raw,'$.${f}'))`;
  const [m] = await q('vutykr-db', `SELECT ${S('click')} click, ${S('order')} ord, ${S('cancel')} cancel, ${S('gmv')} gmv, ${S('commission')} comm FROM rev WHERE kind='commission' AND day>='${d7}' AND day NOT IN ('', '_last')`);
  const [m30] = await q('vutykr-db', `SELECT ${S('order')} ord, ${S('commission')} comm FROM rev WHERE kind='commission' AND day NOT IN ('', '_last')`);
  const bySub = await q('vutykr-db', `SELECT json_extract(raw,'$.subId') s, ${S('click')} click, ${S('order')} ord, ${S('commission')} comm FROM rev WHERE kind='commission' AND day>='${d7}' AND day NOT IN ('', '_last') GROUP BY s ORDER BY comm DESC`);
  const ords = await q('vutykr-db', `SELECT json_extract(raw,'$.productName') n, json_extract(raw,'$.commission') c FROM rev WHERE kind='orders' AND day>='${d7}' AND day NOT IN ('', '_last') ORDER BY c DESC LIMIT 5`);
  const run = (await q('vutykr-db', "SELECT raw, at FROM rev WHERE kind='_run'"))[0];
  const v = (o, k) => Math.round((o && o[k]) || 0);
  cp = run ? `\n### 쿠팡 파트너스 (쿠팡 집계 · 최근 7일)\n- 클릭 ${v(m, 'click')} · 주문 ${v(m, 'ord')} · 취소 ${v(m, 'cancel')} · 판매액 ${v(m, 'gmv')}원 · 수수료 ${v(m, 'comm')}원\n- 최근 30일 주문 ${v(m30, 'ord')} · 수수료 ${v(m30, 'comm')}원\n- 사이트별: ${bySub.map(x => `${x.s || '꼬리표 없음'} 클릭 ${v(x, 'click')} 주문 ${v(x, 'ord')} ${v(x, 'comm')}원`).join(' · ') || '없음'}\n${ords.map(o => `  - ${String(o.n).slice(0, 40)} ${o.c}원`).join('\n')}${ords.length ? '\n' : ''}- 마지막 수집 ${new Date(run.at + 9 * 36e5).toISOString().slice(0, 16).replace('T', ' ')} · 응답 ${run.raw}\n` : '\n### 쿠팡 파트너스\n- 수집 대기 중 (워커가 매시 정각에 시도합니다)\n';
}
const md = `## 주간 리포트 (${new Date(now + 9 * 36e5).toISOString().slice(0, 10)} 기준 최근 7일)

사람 방문과 클릭만 센 값입니다. 괄호는 지난주와 비교입니다.

| 사이트 | 방문 | 방문자 | 쿠팡 클릭 | 한국 클릭 | 검색엔진 유입 | 한국 비율 | 상품 | 주제 페이지 | 걸러진 로봇 |
|---|---|---|---|---|---|---|---|---|---|
${rows.join('\n')}

### 유입과 많이 본 페이지
${tops.join('\n') || '데이터 없음'}

${gsc}${cp}
### usb.kr
- 7일 방문 ${(usbV && usbV.s) || 0}회 · 유입: ${usbSrc.map(r => `${r.k} ${r.n}`).join(' · ') || '쌓이는 중'}

### 배너
- 실시간 배너 ${items.length}개 · 영상 ${items.filter(x => x.video).length}개

> 방문 수는 검색에서 들어온 상품과 가이드 페이지도 세기 시작한 날(11월 29일)부터 정확해집니다.`;
console.log(md);

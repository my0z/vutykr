(() => {
  const $ = id => document.getElementById(id);
  const view = $('view');
  // 사이트 이름과 분야와 아이콘과 문구는 서버가 HTML에 넣어 준 사이트 설정(sites/*.js)에서 읽는다
  const SITE = window.__site || { cats: [], icons: {}, empty: '🛍', tiles: [], heroEmpty: { small: '', text: '인기템을 준비하고 있어요' } };
  const CATS = SITE.cats;
  let clicks = {};
  const NAME = { notice: '공지', review: '후기', qna: '질문', tip: '꿀팁', free: '자유' };
  let products = { products: [], categories: ['전체'] };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nf = new Intl.NumberFormat('ko-KR');
  const won = n => n ? nf.format(Number(n)) + '원' : '가격 확인';
  // 쿠팡 이미지 서버는 image3 img4a static 등 호스트가 20개 넘게 나뉘어 있어 호스트마다 연결을 새로 맺는다.
  // 같은 경로를 image1 하나로 받으면 연결 하나를 재사용한다. 실패하면 원래 주소로 한 번 더 시도한다.
  const SHARD = /^https:\/\/(?:image\d+|img\d+[a-z]?|static)\.coupangcdn\.com(\/image\/)/;
  const img = (p, eager, cls, later) => {
    if (!p.image) return cls ? '' : SITE.empty;
    const o = String(p.image).replace(/^http:/, 'https:');
    const f = o.replace(SHARD, 'https://image1.coupangcdn.com$1');
    const u = esc(f);
    const c = cls ? ` class="${cls}"` : '';
    const a = `data-u="${u}"${f !== o ? ` data-o="${esc(o)}"` : ''} data-b="${cls ? 1 : ''}" decoding="async" referrerpolicy="no-referrer" alt="" onerror="__ie(this)"`;
    if (eager) { // 첫 화면 큰 이미지만 쿠팡이 쓰는 작은 크기 주소로 받는다 (실패하면 원본으로 바로 바꾼다)
      const t = f.replace(/^https:\/\/image1\.coupangcdn\.com\/image\//, 'https://thumbnail1.coupangcdn.com/thumbnails/remote/500x500ex/image/');
      if (t !== f) return `<img${c} src="${esc(t)}" fetchpriority="high" data-u="${esc(t)}" data-o="${u}" data-b="${cls ? 1 : ''}" decoding="async" referrerpolicy="no-referrer" alt="" onerror="__ie(this)">`;
      return `<img${c} src="${u}" fetchpriority="high" ${a}>`;
    }
    // 목록 카드 이미지도 작은 크기 주소로 받는다 (원본이 화면보다 훨씬 커서 첫 화면 이미지와 대역폭을 다툰다 · 실패하면 원본)
    const t = f.replace(/^https:\/\/image1\.coupangcdn\.com\/image\//, 'https://thumbnail1.coupangcdn.com/thumbnails/remote/320x320ex/image/');
    if (t !== f) { const b = `data-u="${esc(t)}" data-o="${u}" data-b="${cls ? 1 : ''}" decoding="async" referrerpolicy="no-referrer" alt="" onerror="__ie(this)"`; return later ? `<img${c} data-later="${esc(t)}" ${b}>` : `<img${c} data-src="${esc(t)}" ${b}>`; }
    return later ? `<img${c} data-later="${u}" ${a}>` : `<img${c} data-src="${u}" ${a}>`;
  };
  // 이미지 로딩에 실패하면 두 번까지 다시 시도하고 그래도 안 되면 대체 표시
  window.__ie = el => {
    if (el.dataset.o && !el.dataset.f) { el.dataset.f = 1; el.dataset.u = el.dataset.o; el.src = el.dataset.o; return; } // 다른 서버 주소로 즉시 한 번 더
    const n = +el.dataset.t || 0;
    if (n < 2) { el.dataset.t = n + 1; setTimeout(() => { el.removeAttribute('src'); el.src = el.dataset.u; }, 1000 * (n + 1)); }
    else if (el.dataset.b) el.parentNode.classList.add('noimg');
    else el.replaceWith(SITE.empty);
  };
  // 썸네일은 화면에 들어오기 직전에만 불러온다
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target;
    io.unobserve(el);
    el.src = el.dataset.src;
  }), { rootMargin: '600px 0px' }) : null;
  const watch = root => root.querySelectorAll && root.querySelectorAll('img[data-src]').forEach(el => { if (io) io.observe(el); else el.src = el.dataset.src; });
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) watch(n); }))).observe(document.body, { childList: true, subtree: true });
  const api = async (u, opt) => { const r = await fetch(u, opt); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || '오류가 발생했어요'); return j; };
  const post = (u, b) => api(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  const ago = ts => { const s = (Date.now() - ts) / 1000; if (s < 60) return '방금 전'; if (s < 3600) return Math.floor(s / 60) + '분 전'; if (s < 86400) return Math.floor(s / 3600) + '시간 전'; if (s < 604800) return Math.floor(s / 86400) + '일 전'; const d = new Date(ts); return `${d.getMonth() + 1}/${d.getDate()}`; };
  const ls = { get: k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };
  // 즐겨찾기: 아이디를 정하면 서버에 최대 10개를 6일 동안 저장하고 오래된 것부터 지운다 (아이디로 링크를 공유할 수 있다)
  const FDAY = 864e5, FTTL = 6 * FDAY, FMAX = 10;
  const favPrune = items => items.filter(x => x && Date.now() - x.at < FTTL).sort((a, b) => b.at - a.at).slice(0, FMAX);
  const favState = () => {
    try { const v = JSON.parse(ls.get('fav2') || 'null'); if (v && Array.isArray(v.items)) return { id: v.id || '', token: v.token || '', items: favPrune(v.items) }; } catch (e) {}
    let old = []; try { old = JSON.parse(ls.get('fav') || '[]'); } catch (e) {}
    return { id: '', token: '', items: (Array.isArray(old) ? old : []).slice(0, FMAX).map(i => ({ id: String(i), at: Date.now() })) };
  };
  const favSave = st => ls.set('fav2', JSON.stringify(st));
  const favs = () => favState().items.map(x => String(x.id));
  const isFav = id => favs().includes(String(id));
  const favApi = (id, st) => fetch('/api/fav/' + encodeURIComponent(id), st ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ token: st.token, items: st.items }) } : {}).then(async r => ({ ok: r.ok, status: r.status, ...(await r.json().catch(() => ({}))) })).catch(() => ({ ok: false, status: 0 }));
  const favPull = async () => { const st = favState(); if (!st.id) return; const r = await favApi(st.id); if (r.ok && Array.isArray(r.items)) { st.items = r.items; favSave(st); } };
  const askId = () => { let v = prompt('즐겨찾기 아이디를 정해 주세요\n(한글 영문 숫자 2~16자 · 최대 10개 · 6일 동안 저장돼요)', ls.get('favid') || ''); if (v === null) return ''; v = v.trim().toLowerCase(); if (!/^[a-z0-9가-힣_-]{2,16}$/.test(v)) { alert('아이디는 한글 영문 숫자 - _ 만 2~16자로 써 주세요'); return ''; } return v; };
  const toast = m => { let t = document.getElementById('favtoast'); if (!t) { t = document.createElement('div'); t.id = 'favtoast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } t.textContent = m; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), 3200); };
  let favLock = false;
  const pOf = id => products.products.find(p => String(p.id) === String(id));
  const nfm = n => Number(n || 0).toLocaleString('ko-KR');
  const rvGet = () => { try { const v = JSON.parse(ls.get('rv') || '[]'); return Array.isArray(v) ? v.map(String) : []; } catch (e) { return []; } };
  const rvAdd = id => { id = String(id || ''); if (!/^\d+$/.test(id)) return; ls.set('rv', JSON.stringify([id, ...rvGet().filter(x => x !== id)].slice(0, 12))); }; // 최근 본 상품 12개
  const favChg = x => { const p = pOf(x.id); if (!p || !x.pr || !p.price || p.price === x.pr) return null; const d = x.pr - p.price; return d > 0 ? { c: 'dn', t: '담은 뒤 ' + nfm(d) + '원 ↓' } : { c: 'up', t: '담은 뒤 ' + nfm(-d) + '원 ↑' }; };
  const feedLog = (ty, p, u) => { try { fetch('/api/feed', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t: ty, p: p ? String(p) : '', u: u || favState().id || '' }), keepalive: true }).catch(() => {}); } catch (er) {} };
  const shareRow = (u, t) => `<div class="ip-sh" role="group" aria-label="공유하기"><button type="button" class="kk" data-sh="kakao" data-u="${esc(u)}" data-t="${esc(t)}">💬 카카오톡 공유</button><button type="button" data-sh="copy" data-u="${esc(u)}">🔗 링크 복사</button><a class="bd2" data-sh="band" href="https://band.us/plugin/share?body=${encodeURIComponent(t + '\n' + u)}&route=${encodeURIComponent(u)}" target="_blank" rel="noopener nofollow">밴드 공유</a></div>`;


  const ICONS = SITE.icons;
  const GUIDES = new Set(SITE.guides || []);
  const FAQ = (() => { try { return JSON.parse($('faq-data').textContent); } catch (e) { return []; } })();
  const faqHtml = () => FAQ.length ? `<section class="faq"><h2>자주 묻는 질문</h2>${FAQ.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</section>` : '';
  const SN = document.body.dataset.name || '', HT = document.body.dataset.home || document.title;
  const setTitle = t => { document.title = t; };
  let timer;
  const narrow = on => view.classList.toggle('narrow', on);
  const ilink = p => link(p); // 상품을 누르면 본문 페이지를 거치지 않고 바로 쿠팡으로 간다
  const link = (p, extra) => SITE.plain ? `role="img" style="cursor:default"${extra || ''}` : `href="${esc(p.url)}" target="_blank" rel="sponsored noopener nofollow"${extra || ''}`;

  function nav(cur) {
    const items = [['home', '홈', '/'], ['all', '🛍 전체상품', '/all'], ...CATS.map(c => [c, c, '/c/' + encodeURIComponent(c)]), ['fav', '♥ 즐겨찾기' + (favs().length ? ` <b class="fn">${favs().length}</b>` : ''), '#/fav'], ['talk', '💬 수다방', '#/talk']];
    $('boards').innerHTML = items.map(([k, v, h]) => `<a href="${h}" class="${k === cur ? 'on' : ''}">${v}</a>`).join('');
    $('drop').innerHTML = `<div class="in">${items.slice(1).map(([k, v, h]) => `<a href="${h}">${v}</a>`).join('')}</div>`;
    $('drop').classList.remove('open');
  }

  const ranked = () => products.products.map((p, i) => ({ ...p, rank: i + 1 })).sort((a, b) => (clicks[b.id] || 0) - (clicks[a.id] || 0) || a.rank - b.rank);
  const card = (p, i, o = {}) => `<a class="pc${i < 8 ? ' a' : ''}" ${ilink(p)}${i < 8 ? ` style="animation-delay:${i * 30}ms"` : ''}>
    <div class="pi">${img(p)}${o.left ? `<span class="fd">${o.left}</span>` : ''}${o.chg ? `<span class="pchg ${o.chg.c}">${o.chg.t}</span>` : ''}${o.rank ? `<span class="rkb ${i + (o.off || 0) < 3 ? 'top' : ''}">${i + 1 + (o.off || 0)}</span>` : ''}</div>
    <div class="cn">${esc(p.category)}</div><h3>${esc(p.name)}</h3><div class="sr"><button type="button" class="fv${isFav(p.id) ? ' on' : ''}" data-fv="${esc(p.id)}" aria-pressed="${isFav(p.id)}" aria-label="즐겨찾기">${isFav(p.id) ? '♥' : '♡'}</button>${SITE.plain ? '' : '<button type="button" class="sv" data-sv="1" aria-label="공유"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 10.5l6.8-4M8.6 13.5l6.8 4"/></svg><span>공유</span></button>'}</div><div class="pp">${won(p.price)}</div></a>`;

  const PROMO2 = SITE.noBanner ? '' : '<div class="promo2" id="promo2" role="complementary" aria-label="제휴 사이트 소개"></div>';
  async function feedTicker() { // 메인 맨 위 한 줄 알림: 최근 즐겨찾기와 공유를 돌아가며 보여준다
    let r; try { r = await (await fetch('/api/feed')).json(); } catch (er) { return; }
    const L = (r && r.items || []).map(x => { const w = x.u ? '<b>' + esc(x.u) + '</b>님이' : '누군가'; const n = esc(x.name || ''); return x.t === 'f' ? `♥ ${w} <em>${n}</em> 즐겨찾기에 담았어요` : x.t === 's' ? `🔗 ${w} <em>${n}</em> 공유했어요` : `🔗 ${w} 즐겨찾기 목록을 공유했어요`; });
    if (!L.length || document.getElementById('feedbar')) return;
    const d = document.createElement('div'); d.id = 'feedbar'; d.setAttribute('role', 'status'); document.body.appendChild(d);
    let i = 0; const N = Math.min(L.length, 3); // 최근 3건을 차례로 띄우고 사라진다
    const next = () => { if (i >= N || !location.hash.match(/^(#\/?)?$/)) { d.remove(); return; } d.innerHTML = '<span>' + L[i++] + '</span>'; d.classList.add('on'); setTimeout(() => { d.classList.remove('on'); setTimeout(next, 700); }, 4200); };
    setTimeout(next, 1200);
  }
  function home() {
    setTitle(HT);
    narrow(false);
    nav('home');
    const r = ranked();
    // 한 화면에서 같은 상품(번호와 이름 기준)이 두 번 나오지 않게 구역마다 이미 쓴 상품을 제외
    const used = new Set();
    const nk = p => 'n:' + String(p.name).toLowerCase().replace(/\s+/g, '');
    const take = (list, n) => {
      const out = [];
      for (const p of list) {
        if (out.length >= n) break;
        if (used.has(p.id) || used.has(nk(p))) continue;
        used.add(p.id); used.add(nk(p));
        out.push(p);
      }
      return out;
    };
    // 실시간 BEST 랭킹은 순위대로 먼저 뽑는다 — 작업: 2026-11-17 18:09
    const railP = take(r, 12);
    // 메인 배너는 홈을 불러올 때마다 이미지가 있는 상품 중 4개를 무작위로 뽑는다 (BEST 랭킹에 나온 상품은 제외) — 작업: 2026-11-17 18:09
    const pool = r.filter(p => p.image);
    if (window.__h) { // HTML이 미리 이미지를 받기 시작한 상품을 첫 슬라이드로 쓴다
      const k = pool.findIndex(p => p.id === window.__h);
      if (k > 0) pool.unshift(pool.splice(k, 1)[0]);
      window.__h = null;
    }
    const hs = new Set(); let top3 = pool.filter(p => { const k = nk(p); if (hs.has(k)) return false; hs.add(k); return true; }).slice(0, 4); // 히어로는 인기순 상위 4개로 고정 (BEST 랭킹과 같은 순위)
    if (!top3.length) top3 = take(r, 1);
    const slides = top3.map((p, i) => `<a class="slide s${i % 4}" ${ilink(p)}><div class="bg">${img(p, i === 0, 'main', i > 0)}</div><div class="tx"><small>${SITE.empty} 오늘의 추천</small><h2>${esc(p.name)}</h2><div class="pr">${won(p.price)}</div></div></a>`).join('');
    const cats = CATS.map(c => ({ c, l: take(r.filter(p => p.category === c), 5) })).filter(x => x.l.length);
    view.innerHTML = `
      <section class="hero"><div class="car" id="car">${slides || `<div class="slide s0 on"><div class="tx"><small>${esc(SITE.heroEmpty.small)}</small><h2>${esc(SITE.heroEmpty.text)}</h2></div></div>`}<button class="cb l" aria-label="이전">‹</button><button class="cb r" aria-label="다음">›</button><div class="dots" id="dots"></div></div><div class="tiles">${SITE.tiles.map(t => `<a class="tile ${t.cls}" href="${esc(encodeURI(t.href))}"><b>${esc(t.title)}</b><span>${esc(t.sub)}</span></a>`).join('')}</div><div class="sec vsh" id="vsh" hidden></div></section>`;
    const restHtml = `
      <section class="sec"><div class="sh"><h2>🔥 실시간 <em>BEST 랭킹</em></h2><a href="/all">전체보기 ›</a></div><div class="railw"><button class="rb l" aria-label="이전">‹</button><div class="rail" id="rail">${railP.map((p, i) => card(p, i, { rank: 1 })).join('') || '<p class="empty">상품을 준비 중이에요</p>'}</div><button class="rb r" aria-label="다음">›</button></div></section>
      ${(() => { const h = r.filter(p => p.price >= 100000).slice(0, 8); return h.length >= 4 ? `<section class="sec"><div class="sh"><h2>💎 10만원 이상 <em>프리미엄 인기템</em></h2><a href="/premium">고가 비교 ›</a></div><div class="pg">${h.map((p, i) => card(p, i)).join('')}</div></section>` : ''; })()}
      <section class="icons">${[['전체', '🛍', '/all'], ...CATS.map(c => [c, ICONS[c], '/c/' + encodeURIComponent(c)]), ['수다방', '💬', '#/talk']].map(([n, e, h]) => `<a href="${h}"><i>${e}</i>${n}</a>`).join('')}</section>
      ${(() => { const l = rvGet().map(pOf).filter(Boolean).slice(0, 6); return l.length >= 2 ? `<section class="sec rvs"><div class="sh"><h2>👀 최근 본 <em>상품</em></h2><button type="button" class="rvx" data-rvx="1">지우기</button></div><div class="pg">${l.map((p, i) => card(p, i)).join('')}</div></section>` : ''; })()}
      ${(SITE.types || []).length ? `<section class="sec"><div class="sh"><h2>♨️ 온수기 <em>종류</em></h2></div><div class="types">${SITE.types.map(t => `<a href="${t.href}"><img src="${t.img}" alt="${esc(t.name)} 온수기 그림" loading="lazy" width="320" height="220"><b>${esc(t.name)}</b><small>${esc(t.text)}</small></a>`).join('')}</div><p class="hint">직접 그린 그림입니다</p></section>` : ''}
      ${cats.map((x, ci) => `${ci === Math.ceil(cats.length / 2) ? PROMO2 : ''}<section class="sec"><div class="sh"><h2>${ICONS[x.c]} ${esc(x.c)} <em>BEST</em></h2><a href="/c/${encodeURIComponent(x.c)}">더보기 ›</a></div><div class="pg">${x.l.map((p, i) => card(p, i)).join('')}</div></section>`).join('')}${cats.length < 2 ? PROMO2 : ''}
      <section class="band poll" id="poll" hidden></section>
      <section class="band"><div class="sh"><h2>💬 수다방 <em>새 글</em></h2><a href="#/talk">더보기 ›</a></div><div class="posts" id="posts"><p class="hint">불러오는 중</p></div><a class="btn main" style="margin-top:14px" href="#/write">✏️ 글쓰기</a></section>${faqHtml()}`;
    // 캐러셀
    const car = $('car'), sl = [...car.querySelectorAll('.slide')];
    let cur = 0;
    $('dots').innerHTML = sl.map((_, i) => `<i data-i="${i}"></i>`).join('');
    const warm = k => { const im = sl[(k + sl.length) % sl.length].querySelector('img[data-later]'); if (im) { im.src = im.dataset.later; im.removeAttribute('data-later'); } };
    const go = i => { cur = (i + sl.length) % sl.length; warm(cur); warm(cur + 1); sl.forEach((s, k) => s.classList.toggle('on', k === cur)); $('dots').querySelectorAll('i').forEach((d, k) => d.classList.toggle('on', k === cur)); };
    go(0);
    setTimeout(() => warm(1), 2500);
    // 숏폼 영상: 이 사이트의 최신 영상을 히어로 바로 아래에 가로로 보여 준다
    fetch('/api/shorts').then(x => x.json()).then(all => {
      const box = $('vsh'); if (!box) return;
      const v = all.filter(b => b.site === SITE.id && b.cat !== '속옷').sort((a, b) => b.ts - a.ts).slice(0, 14); if (v.length < 3) return;
      const more = SITE.studio ? `<a href="https://${SITE.studio}.${location.hostname.replace(/^www\./, '')}/">전체 영상 ›</a>` : '';
      box.innerHTML = `<div class="vh"><h3>🎬 지금 인기템 <em>숏폼</em></h3>${more}</div><div class="vrail">${v.map(b => `<a class="vcard" href="/c/${encodeURIComponent(b.cat)}?s=sh"><video src="/shorts/${b.id}.mp4" muted loop playsinline preload="none" aria-label="${esc(b.cat)} 인기템 영상"></video></a>`).join('')}</div>`;
      box.hidden = false;
      const vs = [...box.querySelectorAll('video')];
      if (!('IntersectionObserver' in window)) return;
      const io = new IntersectionObserver(es => es.forEach(e => { const m = e.target; if (e.isIntersecting) { m.preload = 'auto'; const pr = m.play(); if (pr && pr.catch) pr.catch(() => {}); } else m.pause(); }), { threshold: 0.6 });
      vs.forEach(m => io.observe(m));
    }).catch(() => {});
    car.querySelector('.cb.l').onclick = () => go(cur - 1);
    car.querySelector('.cb.r').onclick = () => go(cur + 1);
    $('dots').onclick = e => { if (e.target.dataset.i) go(Number(e.target.dataset.i)); };
    // 좌우로 밀어서 넘기기 (터치와 마우스 모두) — 밀고 난 뒤에는 링크가 눌리지 않게 한다
    let cx = 0, cy = 0, cd = false, cm = false;
    car.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; cd = true; cm = false; cx = e.clientX; cy = e.clientY; });
    const cend = e => { if (!cd) return; cd = false; const dx = e.clientX - cx, dy = e.clientY - cy; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) { cm = true; go(cur + (dx < 0 ? 1 : -1)); } };
    car.addEventListener('pointerup', cend); car.addEventListener('pointercancel', () => { cd = false; });
    car.addEventListener('click', e => { if (cm) { e.preventDefault(); e.stopPropagation(); cm = false; } }, true);
    car.addEventListener('dragstart', e => e.preventDefault());
    // 메인 배너는 5초마다 자동으로 넘어간다 (모션 줄이기 설정이어도 멈추지 않는다 — 1번 상품에서 멈춰 보이던 문제 수정) — 작업: 2026-11-17 18:16
    if (sl.length > 1) timer = setInterval(() => go(cur + 1), 5000);
    // 히어로를 먼저 그린 뒤 나머지 구역을 다음 틱에 붙인다 (LCP 렌더 지연 단축)
    const rest = () => {
    if (!car.isConnected) return;
    view.insertAdjacentHTML('beforeend', restHtml);
    feedTicker();
    if (window.promoShow) window.promoShow($('promo2')); // 페이지 중앙 배너
    // 화면 밖 구역은 그리기를 건너뛰지만 화면 가까이(1200px) 오면 미리 그려서 이미지가 늦게 뜨지 않게 한다
    if (io) {
      const so = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.style.contentVisibility = 'visible'; so.unobserve(e.target); } }), { rootMargin: '1200px 0px' });
      view.querySelectorAll('.sec,.band').forEach(x => so.observe(x));
    }
    const rail = $('rail');
    view.querySelector('.rb.l').onclick = () => rail.scrollBy({ left: -rail.clientWidth * .8, behavior: 'smooth' });
    view.querySelector('.rb.r').onclick = () => rail.scrollBy({ left: rail.clientWidth * .8, behavior: 'smooth' });
    // 마우스로 끌어서 넘기기 (터치는 기본 스크롤이 이미 된다)
    let dx = 0, sx = 0, s0 = 0, drag = false, moved = false;
    rail.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; drag = true; moved = false; sx = e.clientX; s0 = rail.scrollLeft; });
    window.addEventListener('pointermove', e => { if (!drag) return; dx = e.clientX - sx; if (!moved && Math.abs(dx) > 5) { moved = true; rail.style.scrollSnapType = 'none'; rail.style.cursor = 'grabbing'; } if (moved) rail.scrollLeft = s0 - dx; });
    window.addEventListener('pointerup', () => { if (!drag) return; drag = false; rail.style.scrollSnapType = ''; rail.style.cursor = ''; });
    rail.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    rail.addEventListener('dragstart', e => e.preventDefault());
    const loadPoll = async () => { // 오늘의 투표: 고르면 바로 결과가 보인다 (질문이 없는 사이트는 그대로 숨김)
      const box = $('poll'); if (!box) return;
      const draw = d => {
        if (!d || !d.q) return; const tot = d.n.reduce((a, b) => a + b, 0), done = d.mine >= 0;
        box.hidden = false;
        box.innerHTML = `<div class="sh"><h2>🗳 오늘의 투표</h2><span class="hint">${done ? '참여 ' + tot + '명' : '하나만 골라 보세요'}</span></div><p class="pq">${esc(d.q)}</p><div class="po">${d.o.map((t, i) => done ? `<div class="pr${i === d.mine ? ' me' : ''}"><i style="width:${tot ? Math.round(d.n[i] / tot * 100) : 0}%"></i><span>${esc(t)}</span><b>${tot ? Math.round(d.n[i] / tot * 100) : 0}%</b></div>` : `<button type="button" class="pb" data-o="${i}">${esc(t)}</button>`).join('')}</div>`;
        if (!done) box.querySelectorAll('.pb').forEach(b => b.onclick = () => api('/api/poll', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ o: +b.dataset.o }) }).then(draw).catch(e => toast(e.message)));
      };
      try { draw(await api('/api/poll')); } catch (e) {}
    };
    loadPoll();
    const loadPosts = () => api('/api/posts?sort=new').then(d => { $('posts').innerHTML = d.posts.slice(0, 3).map(p => `<a class="pt" href="#/p/${p.id}"><span class="bd ${p.board}">${NAME[p.board] || ''}</span><h4>${esc(p.title)}</h4><p>${esc(p.ex)}</p></a>`).join('') || '<p class="hint">아직 글이 없어요</p>'; }).catch(() => {});
    if (io) { const po = new IntersectionObserver(es => { if (es[0].isIntersecting) { po.disconnect(); loadPosts(); } }, { rootMargin: '300px' }); po.observe($('posts')); } else loadPosts();
    };
    setTimeout(rest, 0);
  }

  // 카테고리 / 전체 / 검색 결과 목록 (클릭 수는 실제 집계)
  function catalog(cat, kw) {
    narrow(false);
    nav(kw ? '' : cat || 'all');
    setTitle((kw ? kw + ' 검색' : (cat ? cat + ' 인기 랭킹 TOP' : '전체 상품 인기 랭킹')) + ' | ' + SN);
    let sort = 'rank', shown = 20;
    const title = kw ? `"${esc(kw)}" 검색 결과` : (cat ? esc(cat) : '전체 상품');
    view.innerHTML = `<div class="ph"><h1>${title}</h1><span class="hint" id="cnt"></span></div>${kw ? `<a class="cpq" href="/s/${encodeURIComponent(kw)}" target="_blank" rel="sponsored nofollow noopener">🛒 쿠팡에서 "${esc(kw)}" 검색 결과 바로 보기 <b>→</b></a>` : ''}${!kw && cat && GUIDES.has(cat) ? `<a class="gl" href="/guide/${encodeURIComponent(cat)}">📖 ${esc(cat)} 구매 가이드 보기</a>` : ''}<div class="tools"><button class="chip on" data-s="rank">인기순</button><button class="chip" data-s="low">낮은 가격순</button><button class="chip" data-s="high">높은 가격순</button></div><div class="pg" id="pg"></div><div id="pmore"></div>`;
    function draw() {
      const k = (kw || '').toLowerCase();
      let l = ranked().filter(p => (!cat || p.category === cat) && (!k || p.name.toLowerCase().includes(k)));
      if (sort === 'low') l.sort((a, b) => (a.price || 0) - (b.price || 0));
      else if (sort === 'high') l.sort((a, b) => (b.price || 0) - (a.price || 0));
      $('cnt').textContent = `${l.length}개 상품`;
      $('pg').innerHTML = l.slice(0, shown).map((p, i) => card(p, i, { rank: sort === 'rank' })).join('') || '<p class="empty">상품이 없어요</p>';
      $('pmore').innerHTML = l.length > shown ? '<button class="more">더 보기</button>' : '';
    }
    view.querySelector('.tools').onclick = e => { const b = e.target.closest('[data-s]'); if (!b) return; sort = b.dataset.s; view.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x === b)); draw(); };
    $('pmore').onclick = () => { shown += 20; draw(); };
    draw();
  }

  const adCard = p => `<a class="ad" ${link(p)}><div class="th">${img(p)}</div><div class="tx"><small>추천 상품</small><h4>${esc(p.name)}</h4><b>${won(p.price)}</b></div></a>`;
  const item = (p, i) => `<a class="item ${p.pinned ? 'pin' : ''}" href="#/p/${p.id}" style="animation-delay:${Math.min(i, 10) * 35}ms">
    <span class="bd ${p.board}">${NAME[p.board] || ''}</span>${p.pinned ? '📌' : ''}<h2>${esc(p.title)}</h2><p class="ex">${esc(p.ex)}</p>
    <div class="meta"><b>${esc(p.nick)}</b><span>${ago(p.ts)}</span><span>👁 ${p.views}</span><span>❤ ${p.likes}</span><span>💬 ${p.ccount}</span></div></a>`;

  async function feed(board) {
    nav('talk');
    let sort = 'new', page = 1, q = $('q').value.trim();
    const title = board ? NAME[board] : '전체 글';
    view.innerHTML = `<div class="tools"><button class="chip on" data-s="new">최신</button><button class="chip" data-s="hot">🔥 인기</button><span class="hint" style="margin-left:auto">${esc(title)}${q ? ' · "' + esc(q) + '" 검색' : ''}</span></div><div id="list"></div><div id="more"></div>`;
    const list = $('list'), more = $('more');
    async function load(reset) {
      if (reset) { page = 1; list.innerHTML = ''; }
      const d = await api(`/api/posts?board=${board || ''}&sort=${sort}&page=${page}&q=${encodeURIComponent(q)}`).catch(() => ({ posts: [] }));
      const base = list.children.length;
      list.insertAdjacentHTML('beforeend', d.posts.map((p, i) => {
        const n = base + i + 1;
        const ad = n % 5 === 0 && products.products.length ? adCard(products.products[(n / 5 - 1) % products.products.length]) : '';
        return item(p, i) + ad;
      }).join(''));
      if (!list.children.length) list.innerHTML = '<p class="empty">아직 글이 없어요<br>첫 글의 주인공이 되어보세요 ✏️</p>';
      more.innerHTML = d.hasMore ? '<button class="more">더 보기</button>' : '';
    }
    view.querySelector('.tools').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; sort = b.dataset.s; view.querySelectorAll('[data-s]').forEach(x => x.classList.toggle('on', x === b)); load(true); });
    more.addEventListener('click', () => { page++; load(false); });
    load(true);
  }

  async function show(id) {
    nav('talk');
    view.innerHTML = '<p class="empty">불러오는 중</p>';
    let d;
    try { d = await api('/api/posts/' + id); } catch (e) { view.innerHTML = `<p class="empty">${esc(e.message)}</p>`; return; }
    const p = d.post;
    view.innerHTML = `<article class="box post"><span class="bd ${p.board}">${NAME[p.board]}</span><h1>${esc(p.title)}</h1>
      <div class="meta"><b>${esc(p.nick)}</b><span>${ago(p.ts)}</span><span>👁 ${p.views + 1}</span></div>
      <div class="body">${esc(p.body).replace(/\n/g, '<br>')}</div>
      <div class="acts"><button class="btn like ${d.liked ? 'on' : ''}" id="lk">❤ <span>${p.likes}</span></button>
      <a class="btn" href="#/b/${p.board}">목록</a>${p.nick === '운영자' ? '' : '<button class="btn" id="del">삭제</button>'}</div></article>
      <section class="box"><h3>댓글 ${d.comments.length}</h3><div id="cms">${d.comments.map(c => `<div class="cm"><div class="who"><span><b>${esc(c.nick)}</b> · ${ago(c.ts)}</span><button data-c="${c.id}">삭제</button></div><p>${esc(c.body).replace(/\n/g, '<br>')}</p></div>`).join('') || '<p class="hint">첫 댓글을 남겨보세요</p>'}</div>
      <form class="f" id="cf" style="margin-top:12px"><div class="two"><input name="nick" placeholder="닉네임" maxlength="12" value="${esc(ls.get('nick'))}" required><input name="pw" type="password" placeholder="비밀번호 (삭제용)" maxlength="30" value="${esc(ls.get('pw'))}" required></div>
      <input class="hp" name="website" tabindex="-1" autocomplete="off"><textarea name="body" rows="3" placeholder="댓글을 입력하세요 (링크는 쓸 수 없어요)" maxlength="300" required></textarea><div class="err" id="ce"></div><button class="btn main">댓글 등록</button></form></section>`;
    $('lk').onclick = async () => { try { const r = await post(`/api/posts/${id}/like`, {}); $('lk').classList.toggle('on', r.liked); $('lk').lastElementChild.textContent = r.likes; } catch (e) { alert(e.message); } };
    const del = $('del');
    if (del) del.onclick = async () => { const pw = prompt('글을 쓸 때 정한 비밀번호'); if (!pw) return; try { await post(`/api/posts/${id}/delete`, { pw }); location.hash = '#/'; } catch (e) { alert(e.message); } };
    view.querySelectorAll('[data-c]').forEach(b => b.onclick = async () => { const pw = prompt('댓글 비밀번호'); if (!pw) return; try { await post(`/api/comments/${b.dataset.c}/delete`, { pw }); show(id); } catch (e) { alert(e.message); } });
    $('cf').onsubmit = async e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      try { await post(`/api/posts/${id}/comments`, f); ls.set('nick', f.nick); ls.set('pw', f.pw); show(id); } catch (er) { $('ce').textContent = er.message; }
    };
  }

  function write() {
    nav('talk');
    view.innerHTML = `<section class="box"><h3>수다방 글쓰기</h3><form class="f" id="wf">
      <select name="board" required><option value="">게시판 선택</option><option value="review">후기</option><option value="qna">질문</option><option value="tip">꿀팁</option><option value="free">자유</option></select>
      <input name="title" placeholder="제목" maxlength="60" required>
      <textarea name="body" rows="9" placeholder="내용을 입력하세요 (링크와 광고는 쓸 수 없어요)" maxlength="2000" required></textarea>
      <div class="two"><input name="nick" placeholder="닉네임" maxlength="12" value="${esc(ls.get('nick'))}" required><input name="pw" type="password" placeholder="비밀번호 (삭제용 4자 이상)" maxlength="30" value="${esc(ls.get('pw'))}" required></div>
      <input class="hp" name="website" tabindex="-1" autocomplete="off"><div class="err" id="we"></div>
      <div class="acts"><button class="btn main">등록</button><a class="btn" href="#/">취소</a></div></form></section>`;
    $('wf').onsubmit = async e => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      try { const r = await post('/api/posts', f); ls.set('nick', f.nick); ls.set('pw', f.pw); location.hash = '#/p/' + r.id; } catch (er) { $('we').textContent = er.message; }
    };
  }

  function favFab() {
    const n = favs().length;
    let f = document.getElementById('favfab');
    if (!f) { f = document.createElement('a'); f.id = 'favfab'; f.href = '#/fav'; document.body.appendChild(f); }
    f.hidden = !n || location.hash.startsWith('#/fav');
    f.innerHTML = `♥ 즐겨찾기 <b>${n}</b>`;
    const lift = () => { const sb = document.getElementById('subbar'); f.style.bottom = ((sb && sb.offsetHeight ? sb.offsetHeight : 0) + 16) + 'px'; }; // 하단 메일 구독 띠 위로 올린다
    lift(); if (!f.dataset.lift) { f.dataset.lift = 1; let c = 0; const t = setInterval(() => { lift(); if (++c > 20) clearInterval(t); }, 500); addEventListener('resize', lift); }
    const a = document.querySelector('#boards a[href="#/fav"]');
    if (a) a.innerHTML = '♥ 즐겨찾기' + (n ? ` <b class="fn">${n}</b>` : '');
  }
  document.addEventListener('click', async e => {
    const b = e.target.closest && e.target.closest('[data-sh]');
    if (!b) return;
    const pc = b.closest('[data-p]'), pid = b.dataset.p || (pc ? pc.dataset.p : '') || '';
    if (b.dataset.sh === 'band') { if (pid) feedLog('s', pid); else if (b.dataset.l) feedLog('l', '', b.dataset.l); return; }
    e.preventDefault();
    if (pid) feedLog('s', pid); else if (b.dataset.l) feedLog('l', '', b.dataset.l);
    const u = b.dataset.u, tx = b.dataset.t || document.title, old = b.textContent;
    const done = m => { b.textContent = m; setTimeout(() => { b.textContent = old; }, 2200); };
    const copy = async () => { try { await navigator.clipboard.writeText(u); return true; } catch (er) { const i = document.createElement('input'); i.value = u; document.body.appendChild(i); i.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) {} i.remove(); return ok; } };
    if (b.dataset.sh === 'kakao' && navigator.share) { try { await navigator.share({ title: tx, text: tx, url: u }); } catch (er) {} return; } // 폰에서는 공유창에 카카오톡이 뜬다
    done((await copy()) ? (b.dataset.sh === 'kakao' ? '복사됨 카카오톡에 붙여넣기' : '✓ 복사했어요') : '길게 눌러 복사하세요');
  });
  async function favView(other) {
    narrow(false);
    nav('fav');
    const st = favState(), mine = !other || other === st.id;
    setTitle((mine ? '내 즐겨찾기' : other + '님의 즐겨찾기') + ' | ' + SN);
    let items = st.items, id = st.id;
    const byId = new Map(products.products.map((p, i) => [String(p.id), { ...p, rank: i + 1 }]));
    const draw = () => {
      const l = items.map(x => ({ p: byId.get(String(x.id)), x })).filter(o => o.p);
      const left = x => Math.max(1, Math.ceil((FTTL - (Date.now() - x.at)) / FDAY)) + '일 남음';
      const su = id ? location.origin + '/f/' + encodeURIComponent(id) : '';
      const head = mine
        ? `<div class="ph"><h1>♥ 내 즐겨찾기</h1><span class="hint">${id ? '아이디 <b>' + esc(id) + '</b> · ' : ''}${l.length}/${FMAX}개 · 6일 지나면 오래된 것부터 지워져요</span></div>${id ? `<p class="fnote">아래 버튼으로 이 목록을 공유할 수 있어요</p>${shareRow(su, id + '님의 즐겨찾기 ' + l.length + '개').replace(/data-sh="(kakao|copy|band)"/g, 'data-sh="$1" data-l="' + esc(id) + '"')}` : '<p class="fnote">상품의 ♡ 를 처음 누를 때 아이디를 정해요</p>' + (l.length ? '<button type="button" class="btn main" data-fid="1" style="margin-top:8px">아이디 정하고 저장하기</button>' : '')}`
        : `<div class="ph"><h1>♥ ${esc(other)}님의 즐겨찾기</h1><span class="hint">${l.length}개 상품</span></div><a class="btn" href="#/fav" style="margin-top:8px;display:inline-block">내 즐겨찾기 보기</a>`;
      view.innerHTML = `${head}<div class="pg" id="pg" style="margin-top:14px">${l.map((o, i) => card(o.p, i, { left: left(o.x), chg: favChg(o.x) })).join('') || '<p class="empty">저장된 상품이 없어요</p>'}</div>`;
    };
    if (!mine) { view.innerHTML = '<p class="hint">불러오는 중</p>'; const r = await favApi(other); items = r.ok ? favPrune(r.items || []) : []; id = other; }
    draw();
  }
  document.addEventListener('click', e => { // 상품 카드를 누르면 최근 본 상품에 넣는다 · 지우기 버튼
    if (e.target.closest && e.target.closest('[data-rvx]')) { e.preventDefault(); ls.set('rv', '[]'); const s = e.target.closest('.rvs'); if (s) s.remove(); return; }
    const a = e.target.closest && e.target.closest('a.pc');
    if (!a || e.target.closest('[data-fv],[data-sv]')) return;
    const f = a.querySelector('[data-fv]'); if (f) rvAdd(f.dataset.fv);
  }, true);
  document.addEventListener('click', e => { // 상품 카드의 공유 버튼: 단축 주소(끝에 s)로 공유창을 연다
    const sv = e.target.closest && e.target.closest('[data-sv]');
    if (!sv) return;
    e.preventDefault(); e.stopPropagation();
    const a = sv.closest('a'), h = a && a.getAttribute('href');
    if (!h || !/^\/[a-z0-9]{4}$/.test(h)) return;
    const u = location.origin + h + 's', n = a.querySelector('h3'), pr = a.querySelector('.pp'), t = ((n ? n.textContent : '') + (pr ? ' ' + pr.textContent : '')).trim().slice(0, 100);
    let sh = document.getElementById('shsheet');
    if (!sh) { sh = document.createElement('div'); sh.id = 'shsheet'; document.body.appendChild(sh); sh.addEventListener('click', ev => { if (ev.target === sh || ev.target.closest('[data-x]')) sh.hidden = true; }); }
    sh.innerHTML = `<div class="shc" data-p="${esc(((a.querySelector('[data-fv]') || {dataset:{}}).dataset.fv) || '')}" role="dialog" aria-label="공유하기"><b>${esc(t)}</b>${shareRow(u, t)}<button type="button" class="shx" data-x="1">닫기</button></div>`;
    sh.hidden = false;
  }, true);
  document.addEventListener('click', async e => {
    const fid = e.target.closest && e.target.closest('[data-fid]');
    if (fid) { // 아이디 없이 담아 둔 목록에 아이디를 붙여 저장한다
      e.preventDefault();
      const st = favState(), nid = askId(); if (!nid) return;
      st.id = nid; st.token = Math.random().toString(36).slice(2) + Date.now().toString(36);
      const r = await favApi(nid, st);
      if (!r.ok) { toast(r.error || '저장하지 못했어요'); return; }
      ls.set('favid', nid); favSave(st); toast('아이디 ' + nid + ' 로 저장했어요'); route(); return;
    }
    const b = e.target.closest && e.target.closest('[data-fv]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    if (favLock) return; // 저장하는 중에 연달아 눌러도 섞이지 않게 한다
    const id = String(b.dataset.fv), st = favState(), k = st.items.findIndex(x => String(x.id) === id), on = k < 0;
    let w = null;
    if (on) {
      if (!st.id) { const nid = askId(); if (!nid) return; st.id = nid; st.token = Math.random().toString(36).slice(2) + Date.now().toString(36); st.fresh = 1; }
      const a = b.closest('a'), h = a && a.getAttribute('href');
      if (h && /^\/[a-z0-9]{4}$/.test(h)) { try { w = window.open('', '_blank'); if (w) w.location = h + '?bm=1'; } catch (er) {} } // 쿠팡 이동 안내 페이지를 북마크용으로 새 창에 띄운다
      st.items.unshift({ id, at: Date.now(), pr: (pOf(id) || {}).price || 0 });
      if (st.items.length > FMAX) { st.items = st.items.slice(0, FMAX); toast('최대 ' + FMAX + '개예요 가장 오래된 상품이 빠졌어요'); }
    } else st.items.splice(k, 1);
    favLock = true;
    const r = st.id ? await favApi(st.id, st) : { ok: true };
    favLock = false;
    if (!r.ok) { if (w) w.close(); toast(r.status === 403 ? (st.fresh ? '이미 쓰는 아이디예요 다른 아이디로 해 주세요' : '이 아이디는 다른 기기에서 정한 거예요') : (r.error || '저장하지 못했어요 잠시 뒤 다시 눌러 주세요')); return; }
    delete st.fresh; ls.set('favid', st.id); favSave(st);
    if (on) feedLog('f', id, st.id);
    document.querySelectorAll('[data-fv]').forEach(x => { if (x.dataset.fv === id) { x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); x.textContent = on ? '♥' : '♡'; } });
    if (location.hash.startsWith('#/fav')) route();
    favFab();
  }, true);

  function route() {
    clearInterval(timer);
    let h = location.hash.replace(/^#/, '');
    if (!h && document.querySelector('[data-studio]')) { narrow(false); nav(''); favFab(); return; }
    if (!h && /^\/(item\/\d+|guide\/[^/]+|about|privacy|terms|premium|gadgets|under\/\d+|deals|log|log\/[^/]+|blog|blog\/[^/]+|t\/[^/]+\/[^/]+)$/.test(location.pathname)) {
      narrow(false);
      const el = document.querySelector('[data-cat]');
      nav(el ? el.dataset.cat : '');
      favFab();
      return;
    }
    if (!h) { const pp = decodeURIComponent(location.pathname); h = /^\/(c\/.+|all)$/.test(pp) ? pp : '/'; }
    let m;
    scrollTo(0, 0);
    if ((m = h.match(/^\/p\/(\d+)/))) { narrow(true); show(m[1]); }
    else if ((m = h.match(/^\/b\/(\w+)/))) { narrow(true); feed(m[1]); }
    else if (h === '/write') { narrow(true); write(); }
    else if ((m = h.match(/^\/fav\/(.+)/))) favView(decodeURIComponent(m[1]).trim().toLowerCase());
    else if (h === '/fav') favView();
    else if (h === '/talk') { narrow(true); feed(''); }
    else if ((m = h.match(/^\/c\/(.+)/))) catalog(decodeURIComponent(m[1]));
    else if ((m = h.match(/^\/s\/(.+)/))) catalog('', decodeURIComponent(m[1]));
    else if (h === '/all') catalog('');
    else home();
    favFab();
  }

  { const box = document.querySelector(".hot"), as = box ? [...box.querySelectorAll("a")] : []; if (as.length) { as.sort(() => Math.random() - .5); const n = matchMedia("(max-width:760px)").matches ? 3 : 5; const q = $("q"); const r = (as[n] || as[0]).textContent; q.dataset.sug = r; q.placeholder = r + " 검색해보세요"; as.slice(n).forEach(a => a.remove()); as.slice(0, n).forEach(a => box.appendChild(a)); } } // 추천어 10개 중 칩 3개와 검색창 문구를 랜덤
  $('sf').addEventListener('submit', e => { e.preventDefault(); const v = $('q').value.trim() || $('q').dataset.sug || ''; if (v) location.href = '/s/' + encodeURIComponent(v); else location.hash = '/all'; }); // 검색하면 안내 페이지를 거쳐 쿠팡 검색 결과로 바로 간다
  $('allcat').addEventListener('click', () => { const d = $('drop'); const o = d.classList.toggle('open'); $('allcat').setAttribute('aria-expanded', o); });
  document.addEventListener('click', e => { if (!e.target.closest('.cat')) $('drop').classList.remove('open'); });
  const top = $('top');
  top.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
  addEventListener('scroll', () => top.classList.toggle('show', scrollY > 500), { passive: true });
  addEventListener('hashchange', route);
  addEventListener('popstate', route);
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href^="/"]');
    if (!a || a.target === '_blank' || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    const u = new URL(a.href);
    if (u.origin !== location.origin || !/^\/(c\/.+|all)?$/.test(u.pathname)) return;
    e.preventDefault();
    history.pushState(null, '', u.pathname + u.search); // 숏폼 표시(s=sh)를 지키려고 물음표 뒤도 남긴다
    route();
  });
  (async () => {
    try {
      const [p, c] = await (window.__d || Promise.all([fetch('/api/products').then(r => r.json()), fetch('/api/clicks').then(r => r.json())]));
      if (p) products = p;
      if (c) clicks = c;
    } catch (e) {}
    route();
    { const m = location.pathname.match(/^\/item\/(\d+)/); if (m) rvAdd(m[1]); }
    favPull().then(() => {
      try { const st = favState(), dn = st.items.filter(x => { const c = favChg(x); return c && c.c === 'dn'; }), dk = new Date().toISOString().slice(0, 10); if (dn.length && ls.get('fdrop') !== dk) { ls.set('fdrop', dk); setTimeout(() => toast('♥ 즐겨찾기한 상품 ' + dn.length + '개 가격이 내렸어요 · 즐겨찾기에서 확인하세요'), 2500); } } catch (er) {}
 favFab(); document.querySelectorAll('[data-fv]').forEach(x => { const on = isFav(x.dataset.fv); x.classList.toggle('on', on); x.textContent = on ? '♥' : '♡'; }); if (location.hash === '#/fav') route(); }).catch(() => {});
  })();
})();

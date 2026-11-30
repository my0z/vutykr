// 영어 사이트 화면: 서버에서 완성된 HTML 로 내보낸다 (SPA 없이 · 검색에 잘 잡히게). 상품이 모자라면 준비 중 화면을 내고 색인을 막는다.
const READY_MIN = 40; // 이만큼 상품이 쌓이기 전에는 열지 않는다

export function createGlobalSeo(SITE) {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const abs = p => (/^https?:/.test(p) ? p : SITE.host + p);
  const money = p => (p.price ? `${!p.cur || p.cur === 'USD' ? '$' : p.cur + ' '}${Number(p.price).toFixed(2)}` : 'See price');
  const catUrl = c => '/c/' + encodeURIComponent(c);
  const cats = Object.keys(SITE.cats);
  const th = SITE.theme;
  const ld = o => `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...o }).replace(/</g, '\\u003c')}</script>`;
  const DISC = 'As an eBay Partner Network affiliate we may earn a commission when you buy through links on this site at no extra cost to you. FINDS is not the seller and prices and availability can change.';

  const css = `:root{--bg:${th.light.bg};--card:${th.light.card};--ink:${th.light.ink};--mute:${th.light.mute};--line:${th.light.line};--p1:${th.light.p1};--p2:${th.light.p2};--soft:${th.light.soft}}
@media(prefers-color-scheme:dark){:root{--bg:${th.dark.bg};--card:${th.dark.card};--ink:${th.dark.ink};--mute:${th.dark.mute};--line:${th.dark.line};--soft:${th.dark.soft}}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.6 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}a{color:var(--p1);text-decoration:none}
.wrap{max-width:1100px;margin:0 auto;padding:0 16px}header{border-bottom:1px solid var(--line);background:var(--card)}header .wrap{display:flex;align-items:center;gap:18px;flex-wrap:wrap;padding:12px 16px}
.logo{font-weight:900;font-size:1.3rem;color:var(--ink)}nav{display:flex;gap:6px 14px;flex-wrap:wrap;font-size:.9rem}h1{font-size:clamp(1.6rem,4vw,2.4rem);line-height:1.2;margin:28px 0 8px}h2{font-size:1.25rem;margin:28px 0 12px}
.lead{color:var(--mute);max-width:720px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}.card{background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden;display:flex;flex-direction:column}
.card img{width:100%;aspect-ratio:1/1;object-fit:contain;background:#fff}.card .b{padding:10px 12px;display:flex;flex-direction:column;gap:6px;flex:1}.card .t{font-size:.9rem;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;color:var(--ink)}
.price{font-weight:800}.btn{display:inline-block;background:var(--p1);color:#fff;padding:9px 14px;border-radius:10px;font-weight:700;text-align:center}.pill{display:inline-block;background:var(--soft);padding:6px 12px;border-radius:999px;font-size:.85rem;margin:3px 4px 3px 0}
.chips{display:flex;flex-wrap:wrap}table{border-collapse:collapse;width:100%;font-size:.9rem}th,td{border-bottom:1px solid var(--line);padding:8px;text-align:left}.note{color:var(--mute);font-size:.82rem}footer{margin-top:48px;border-top:1px solid var(--line);padding:24px 0;color:var(--mute);font-size:.85rem}
.crumb{font-size:.85rem;color:var(--mute);margin-top:18px}details{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:10px 14px;margin:8px 0}summary{cursor:pointer;font-weight:700}.item{display:grid;grid-template-columns:minmax(0,380px) 1fr;gap:24px;margin-top:18px}@media(max-width:720px){.item{grid-template-columns:1fr}}`;

  const shell = (pg, ready) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(pg.title)}</title><meta name="description" content="${esc(pg.desc)}">
<meta name="robots" content="${ready && !pg.noindex ? 'index,follow,max-image-preview:large' : 'noindex,nofollow'}">${pg.canonical ? `<link rel="canonical" href="${esc(pg.canonical)}">` : ''}
<meta property="og:type" content="website"><meta property="og:title" content="${esc(pg.title)}"><meta property="og:description" content="${esc(pg.desc)}"><meta property="og:site_name" content="${esc(SITE.name)}">${pg.image ? `<meta property="og:image" content="${esc(pg.image)}">` : ''}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E%F0%9F%94%8E%3C/text%3E%3C/svg%3E">
<style>${css}</style>${(pg.ld || []).join('\n')}</head><body>
<header><div class="wrap"><a class="logo" href="/">${esc(SITE.mark)} ${esc(SITE.name)}</a><nav>${cats.map(c => `<a href="${catUrl(c)}">${esc(c)}</a>`).join('')}<a href="/deals">Price drops</a></nav></div></header>
<main class="wrap">${pg.body}</main>
<footer><div class="wrap"><p>${esc(DISC)}</p><p><a href="/about">About</a> · <a href="/disclosure">Affiliate disclosure</a> · <a href="/privacy">Privacy</a></p></div></footer></body></html>`;

  const faqHtml = faq => `<h2>Frequently asked questions</h2>${faq.map(f => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}`;
  const faqLd = faq => ld({ '@type': 'FAQPage', mainEntity: faq.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) });
  const crumbs = a => ld({ '@type': 'BreadcrumbList', itemListElement: a.map(([n, u], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: abs(u) })) });
  const card = p => `<div class="card"><a href="/item/${esc(p.id)}"><img src="${esc(p.image)}" alt="${esc(p.name)}" loading="lazy" referrerpolicy="no-referrer"></a><div class="b"><a class="t" href="/item/${esc(p.id)}">${esc(p.name)}</a><span class="price">${money(p)}</span><a class="btn" rel="sponsored nofollow noopener" target="_blank" href="${esc(p.url)}">View deal</a></div></div>`;
  const itemList = (list, name) => ld({ '@type': 'ItemList', name, itemListElement: list.slice(0, 20).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: abs('/item/' + p.id), name: p.name })) });

  async function getDrops(env, list) {
    if (!env.DB) return [];
    try {
      const rows = (await env.DB.prepare('SELECT l.pid pid, (SELECT MAX(h.price) FROM price_hist h WHERE h.pid = l.pid AND h.ts > ?) mx, (SELECT COUNT(*) FROM price_hist h2 WHERE h2.pid = l.pid AND h2.ts > ?) cnt FROM price_last l').bind(Date.now() - 14 * 86400e3, Date.now() - 14 * 86400e3).all()).results || [];
      const by = new Map(list.map(p => [p.id, p]));
      return rows.map(r => { const p = by.get(String(r.pid)); return p && p.price && r.mx && r.mx > p.price && r.cnt <= 4 ? { p, old: r.mx, pct: Math.round((r.mx - p.price) / r.mx * 100) } : null; })
        .filter(x => x && x.pct >= 5 && x.pct <= 30 && x.old - x.p.price >= 1).sort((a, b) => b.pct - a.pct).slice(0, 40);
    } catch (e) { return []; }
  }

  const page = {
    home(list, drops) {
      const top = list.slice(0, 12);
      return {
        title: SITE.title, desc: SITE.desc, canonical: abs('/'),
        body: `<h1>${esc(SITE.h1)}</h1><p class="lead">${esc(SITE.intro)}</p><div class="chips">${cats.map(c => `<a class="pill" href="${catUrl(c)}">${esc(SITE.cats[c].icon)} ${esc(c)}</a>`).join('')}</div>
<h2>Popular right now</h2><div class="grid">${top.map(card).join('')}</div>
${drops.length >= 6 ? `<h2><a href="/deals">Recent price drops</a></h2><div class="grid">${drops.slice(0, 4).map(x => card(x.p)).join('')}</div>` : ''}
${cats.map(c => { const l = list.filter(p => p.category === c).slice(0, 4); return l.length ? `<h2><a href="${catUrl(c)}">${esc(c)}</a></h2><div class="grid">${l.map(card).join('')}</div>` : ''; }).join('')}${faqHtml(SITE.faq)}`,
        ld: [ld({ '@type': 'WebSite', name: SITE.name, url: abs('/'), description: SITE.desc, inLanguage: 'en' }), itemList(top, `${SITE.name} popular products`), faqLd(SITE.faq)]
      };
    },
    cat(c, list) {
      const cfg = SITE.cats[c], l = list.filter(p => p.category === c);
      if (!l.length) return null;
      return {
        title: `Best ${c} deals compared | ${SITE.name}`, desc: `${cfg.intro} Compare ${l.length} products and prices.`, canonical: abs(catUrl(c)),
        body: `<p class="crumb"><a href="/">Home</a> › ${esc(c)}</p><h1>${esc(cfg.icon)} ${esc(c)}</h1><p class="lead">${esc(cfg.intro)}</p><div class="grid">${l.slice(0, 60).map(card).join('')}</div>
<h2>What to check before you buy</h2><ul>${cfg.tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul>${faqHtml(SITE.faq)}`,
        ld: [crumbs([['Home', '/'], [c, catUrl(c)]]), itemList(l, `${c} on ${SITE.name}`), faqLd(SITE.faq)]
      };
    },
    async item(id, list, h) {
      const p = list.find(x => x.id === id);
      if (!p) return null;
      const hist = h.hist ? await h.hist(id).catch(() => []) : [];
      const sim = list.filter(x => x.category === p.category && x.id !== p.id).slice(0, 6);
      const lo = hist.length ? Math.min(...hist.map(r => r.price)) : 0, hi = hist.length ? Math.max(...hist.map(r => r.price)) : 0;
      return {
        title: `${p.name.slice(0, 90)} - price and where to buy | ${SITE.name}`, desc: `${p.name.slice(0, 120)}. Current price ${money(p)}. Compare with similar ${p.category} products.`.slice(0, 160), canonical: abs('/item/' + p.id), image: p.image,
        body: `<p class="crumb"><a href="/">Home</a> › <a href="${catUrl(p.category)}">${esc(p.category)}</a></p><div class="item"><div class="card"><img src="${esc(p.image)}" alt="${esc(p.name)}" referrerpolicy="no-referrer"></div><div><h1 style="margin-top:0;font-size:1.5rem">${esc(p.name)}</h1><p class="price" style="font-size:1.6rem;margin:6px 0">${money(p)}</p>
<p><a class="btn" rel="sponsored nofollow noopener" target="_blank" href="${esc(p.url)}">Check price on the store</a></p><p class="note">${esc(DISC)}</p>
<table><tbody><tr><th>Category</th><td>${esc(p.category)}</td></tr>${hist.length >= 2 ? `<tr><th>Price range we recorded</th><td>${money({ price: lo, cur: p.cur })} to ${money({ price: hi, cur: p.cur })}</td></tr>` : ''}</tbody></table></div></div>
${sim.length ? `<h2>Similar products</h2><div class="grid">${sim.map(card).join('')}</div>` : ''}${faqHtml(SITE.faq)}`,
        ld: [crumbs([['Home', '/'], [p.category, catUrl(p.category)], [p.name.slice(0, 60), '/item/' + p.id]]), ld({ '@type': 'Product', name: p.name, image: p.image, url: abs('/item/' + p.id), offers: { '@type': 'Offer', priceCurrency: p.cur || 'USD', price: p.price, url: abs('/item/' + p.id) } }), faqLd(SITE.faq)]
      };
    },
    deals(drops) {
      if (drops.length < 6) return null;
      return {
        title: `Price drops this week | ${SITE.name}`, desc: `${drops.length} products that got cheaper in the last two weeks, based on prices we recorded.`, canonical: abs('/deals'),
        body: `<p class="crumb"><a href="/">Home</a> › Price drops</p><h1>Price drops</h1><p class="lead">Products whose price fell 5 to 30 percent in the last two weeks based on prices we recorded. Prices can change at any time.</p>
<table><thead><tr><th>Product</th><th>Before</th><th>Now</th><th>Change</th></tr></thead><tbody>${drops.map(x => `<tr><td><a href="/item/${esc(x.p.id)}">${esc(x.p.name)}</a></td><td>${money({ price: x.old, cur: x.p.cur })}</td><td>${money(x.p)}</td><td>-${x.pct}%</td></tr>`).join('')}</tbody></table>`,
        ld: [crumbs([['Home', '/'], ['Price drops', '/deals']])]
      };
    },
    about: () => ({ title: `About ${SITE.name}`, desc: SITE.desc, canonical: abs('/about'), body: `<h1>About ${esc(SITE.name)}</h1><p>${esc(SITE.intro)}</p><p>${esc(DISC)}</p>`, ld: [] }),
    disclosure: () => ({ title: `Affiliate disclosure | ${SITE.name}`, desc: 'How this site earns money.', canonical: abs('/disclosure'), body: `<h1>Affiliate disclosure</h1><p>${esc(DISC)}</p><p>We never accept payment to change how products are ranked. Product data comes from the store and can change at any time.</p>`, ld: [] }),
    privacy: () => ({ title: `Privacy | ${SITE.name}`, desc: 'Privacy information.', canonical: abs('/privacy'), body: '<h1>Privacy</h1><p>We count visits and clicks in aggregate to improve the site. We do not store your full IP address or sell personal data. Stores you visit through our links have their own privacy policies.</p>', ld: [] })
  };

  const send = (html, ttl = 600) => new Response(html, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': `public,max-age=120,s-maxage=${ttl}` } });
  const soon = () => send(shell({ title: `${SITE.name} | Coming soon`, desc: SITE.desc, body: `<h1>${esc(SITE.name)} is getting ready</h1><p class="lead">We are collecting products. Please come back soon.</p>`, noindex: true, ld: [] }, false), 60);

  async function seo(req, env, url, ctx, h = {}) {
    if (req.method !== 'GET' && req.method !== 'HEAD') return null;
    const p = url.pathname;
    try {
      if (p === '/robots.txt') {
        const d = await h.products(env).catch(() => null);
        const ready = !!(d && d.products && d.products.length >= READY_MIN);
        return new Response(ready ? `User-agent: *\nAllow: /\nDisallow: /0\nDisallow: /api/\n\nSitemap: ${abs('/sitemap.xml')}\n` : 'User-agent: *\nDisallow: /\n', { headers: { 'content-type': 'text/plain;charset=utf-8', 'cache-control': 'public,max-age=300' } });
      }
      if (!/^\/(?:$|index\.html$|c\/|item\/|deals$|about$|disclosure$|privacy$|sitemap\.xml$|llms\.txt$)/.test(p)) return null;
      const d = await h.products(env).catch(() => null);
      const list = (d && d.products) || [];
      const ready = list.length >= READY_MIN;
      if (!ready) return p === '/sitemap.xml' ? new Response('<?xml version="1.0"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"/>', { headers: { 'content-type': 'application/xml' } }) : soon();
      if (p === '/sitemap.xml') {
        const drops = await getDrops(env, list);
        const urls = ['/', ...cats.filter(c => list.some(x => x.category === c)).map(catUrl), ...(drops.length >= 6 ? ['/deals'] : []), '/about', '/disclosure', ...[...new Set(list.map(x => x.id))].slice(0, 2000).map(id => '/item/' + id)];
        return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${esc(abs(u))}</loc></url>`).join('\n')}\n</urlset>\n`, { headers: { 'content-type': 'application/xml;charset=utf-8', 'cache-control': 'public,max-age=300,s-maxage=3600' } });
      }
      if (p === '/llms.txt') return new Response(`# ${SITE.name}\n\n${SITE.desc}\n\n${cats.map(c => `- ${c}: ${abs(catUrl(c))}`).join('\n')}\n`, { headers: { 'content-type': 'text/plain;charset=utf-8' } });
      let pg = null;
      if (p === '/' || p === '/index.html') pg = page.home(list, await getDrops(env, list));
      else if (p === '/deals') pg = page.deals(await getDrops(env, list));
      else if (p === '/about') pg = page.about();
      else if (p === '/disclosure') pg = page.disclosure();
      else if (p === '/privacy') pg = page.privacy();
      else if (p.startsWith('/c/')) { let c = ''; try { c = decodeURIComponent(p.slice(3)); } catch (e) { return null; } if (SITE.cats[c]) pg = page.cat(c, list); }
      else if (/^\/item\/\d{1,20}$/.test(p)) pg = await page.item(p.slice(6), list, h);
      if (!pg) return null;
      const res = send(shell(pg, true));
      return req.method === 'HEAD' ? new Response(null, res) : res;
    } catch (e) { return null; }
  }
  return { seo };
}

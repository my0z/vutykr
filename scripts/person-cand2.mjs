// 로고 옆 인물 후보를 Pixabay 에서 받아 임시로 KV 에 올린다 (임시)
const KEY = process.env.PIXABAY_API_KEY, TOKEN = process.env.CLOUDFLARE_API_TOKEN;
const ACCT = '709dcc6af36c8ee7b6d3d99e7a9fe422', NS = process.env.KV_NAMESPACE_ID || '8bdd6ff58a6248e0b310bf0d2e5235c6';
const kvUrl = k => `https://api.cloudflare.com/client/v4/accounts/${ACCT}/storage/kv/namespaces/${NS}/values/${encodeURIComponent(k)}`;
const Q = {
  bebepong: ['korean mother baby', 'asian mother baby smile', 'asian baby portrait', 'asian woman holding baby'],
  bodcar: ['korean man portrait', 'asian man driver', 'asian man car', 'asian man smiling jacket'],
  honsu: ['korean bride', 'asian bride bouquet', 'asian wedding couple', 'hanbok woman'],
  moban: ['korean woman cooking', 'asian grandmother cooking', 'korean kimchi', 'asian woman kitchen smile'],
  mogun: ['korean senior man', 'asian senior exercise', 'asian elderly man smile', 'asian senior woman healthy'],
  mohon: ['korean girl smile', 'asian young woman home', 'asian young man home', 'korean woman moving boxes'],
  mohyo: ['korean grandmother', 'asian elderly woman smile', 'asian senior couple', 'asian grandfather smile'],
  noridong: ['korean child', 'asian kid toy', 'asian girl child smile', 'asian boy robot toy'],
  pemily: ['korean woman cat', 'asian woman dog', 'asian girl pet', 'asian woman holding cat'],
  seareal: ['jeju sea coast', 'korea ocean cliff', 'sea rocks waves', 'blue ocean horizon'],
  vuty: ['korean woman portrait', 'asian woman shopping', 'asian woman smile', 'korean girl fashion'],
  zakgong: ['asian man tools', 'korean carpenter', 'asian worker workshop', 'asian man drill']
};
const only = process.env.ONLY;
for (const [id, qs] of Object.entries(Q)) {
  if (only && !only.split(',').includes(id)) continue;
  const seen = new Set(), pick = [];
  for (const q of qs) {
    const orient = id === 'seareal' ? 'horizontal' : 'vertical';
    const r = await fetch(`https://pixabay.com/api/?key=${KEY}&q=${encodeURIComponent(q)}&image_type=photo&orientation=${orient}&safesearch=true&min_width=${id === 'seareal' ? 1280 : 800}&min_height=${id === 'seareal' ? 800 : 1000}&per_page=12&order=popular`);
    const j = await r.json().catch(() => ({ hits: [] }));
    for (const h of j.hits || []) if (!seen.has(h.id) && pick.length < 10) { seen.add(h.id); pick.push(h); }
    await new Promise(r => setTimeout(r, 700));
  }
  let n = 0;
  for (const h of pick) {
    const ir = await fetch(h.largeImageURL);
    if (!ir.ok) continue;
    const buf = Buffer.from(await ir.arrayBuffer());
    const p = await fetch(kvUrl(`tmp:pc:${id}:${n}`), { method: 'PUT', headers: { authorization: `Bearer ${TOKEN}` }, body: buf });
    console.log(id, n, h.id, String(h.tags).slice(0, 50), buf.length, p.status);
    n++;
  }
}

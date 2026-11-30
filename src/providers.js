// 쿠팡이 아닌 제휴 상품 공급처 (사이트 설정의 provider 값으로 고른다). 결과는 쿠팡 응답과 같은 모양으로 맞춰 engine 이 그대로 쓴다.
// 필요한 비밀 값은 Cloudflare 워커 비밀로 넣는다 (채팅에 붙이지 않는다)
//  ebay: EBAY_CLIENT_ID EBAY_CLIENT_SECRET EBAY_CAMPAIGN_ID (이베이 파트너 네트워크 캠페인 번호)
export const providerReady = (site, env) => {
  if (!site.provider) return true;
  if (site.provider === 'ebay') return !!(env.EBAY_CLIENT_ID && env.EBAY_CLIENT_SECRET);
  return false;
};

let tok = { v: '', exp: 0 };
async function ebayToken(env) {
  if (tok.v && Date.now() < tok.exp - 60e3) return tok.v;
  const r = await fetch('https://api.ebay.com/identity/v1/oauth2/token', {
    method: 'POST',
    headers: { authorization: 'Basic ' + btoa(`${env.EBAY_CLIENT_ID}:${env.EBAY_CLIENT_SECRET}`), 'content-type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials&scope=' + encodeURIComponent('https://api.ebay.com/oauth/api_scope')
  });
  if (!r.ok) throw new Error('eBay 토큰 ' + r.status);
  const j = await r.json();
  tok = { v: j.access_token, exp: Date.now() + (j.expires_in || 7200) * 1000 };
  return tok.v;
}

// 이베이 검색: 새 상품 정가 판매만 가져온다. 파트너 캠페인 번호가 있으면 수수료 링크(itemAffiliateWebUrl)가 돌아온다
async function ebaySearch(site, env, q, limit) {
  const t = await ebayToken(env);
  const lo = site.priceMin || 8, hi = site.priceMax || 400;
  const qs = new URLSearchParams({ q, limit: String(Math.min(limit || 12, 50)), filter: `buyingOptions:{FIXED_PRICE},conditions:{NEW},price:[${lo}..${hi}],priceCurrency:USD,deliveryCountry:US` });
  const r = await fetch('https://api.ebay.com/buy/browse/v1/item_summary/search?' + qs, {
    headers: { authorization: 'Bearer ' + t, 'x-ebay-c-marketplace-id': 'EBAY_US', 'x-ebay-c-enduserctx': env.EBAY_CAMPAIGN_ID ? `affiliateCampaignId=${env.EBAY_CAMPAIGN_ID},affiliateReferenceId=${site.id}` : '' }
  });
  if (!r.ok) throw new Error('eBay 검색 ' + r.status);
  const j = await r.json();
  return (j.itemSummaries || []).filter(x => x.image && x.image.imageUrl && x.price && Number(x.price.value) > 0).map(x => ({
    productId: String(x.itemId).split('|')[1] || String(x.itemId).replace(/\D/g, ''),
    productName: x.title,
    productPrice: Number(x.price.value),
    currency: x.price.currency || 'USD',
    productImage: x.image.imageUrl,
    productUrl: x.itemAffiliateWebUrl || x.itemWebUrl,
    seller: x.seller && x.seller.feedbackPercentage ? Number(x.seller.feedbackPercentage) : 0
  })).filter(p => !p.seller || p.seller >= 97); // 판매자 평점이 낮은 상품은 뺀다
}

export async function providerSearch(site, env, q, limit) {
  if (site.provider === 'ebay') return ebaySearch(site, env, q, limit);
  throw new Error('알 수 없는 공급처 ' + site.provider);
}

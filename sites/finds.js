// FINDS: 전 세계 쇼핑몰에서 상품을 찾아 비교해 보여 주는 영어 제휴 중개 사이트 (1단계: 제휴 링크만 · 재고와 주문 없음)
// draft: true 이면 배너 생성과 색인 알림과 일일 보고에서 빠진다. 상품이 쌓이고 도메인이 연결돼 열 준비가 되면 지운다.
export default {
  id: 'finds',
  draft: true,
  lang: 'en',
  provider: 'ebay', // 상품 공급처 (src/providers.js)
  priceMin: 8, priceMax: 400, // 가져올 상품 가격 범위 (USD)
  domains: ['finds.zakgong.com'],
  host: 'https://finds.zakgong.com',
  name: 'FINDS',
  mark: '🔎',
  icon: '🔎',
  emptyIcon: '🔎',
  title: 'FINDS | Best deals found across the web',
  h1: 'Find the best deals from stores around the world',
  tagline: 'Hand-picked products with prices compared',
  desc: 'FINDS collects popular products from online stores around the world and compares prices so you can pick the best deal.',
  intro: 'We search stores around the world every day and list popular new products with their current prices. Pick a product and go straight to the seller.',
  block: 'replica|counterfeit|knockoff|knock-off|fake|imitation|adult|sex|erotic|weapon|firearm|ammo|ammunition|vape|nicotine|prescription|drug|supplement|cbd|tobacco|cigar|lighter fluid',
  cats: {
    'Gadgets': { icon: '🎧', kw: ['wireless earbuds', 'portable power bank', 'smart watch', 'bluetooth speaker', 'usb c hub', 'phone stand'], intro: 'Everyday gadgets from earbuds to chargers.', tips: ['Check the charging port and battery capacity before you buy.', 'Compare return policies because electronics can arrive faulty.'] },
    'Home & Kitchen': { icon: '🏠', kw: ['air fryer', 'electric kettle', 'vacuum storage bags', 'knife set', 'coffee grinder', 'storage organizer'], intro: 'Useful things for the kitchen and home.', tips: ['Look at the size and power rating that fit your home.', 'Check that the plug type works in your country.'] },
    'Beauty & Care': { icon: '💄', kw: ['korean skincare set', 'sheet masks', 'hair dryer', 'electric toothbrush', 'sunscreen spf50'], intro: 'Skincare and personal care picks.', tips: ['Patch test new skincare on your arm first.', 'Check the expiry date and the seller rating.'] },
    'Fitness & Outdoors': { icon: '🏕️', kw: ['resistance bands', 'yoga mat', 'camping lantern', 'insulated water bottle', 'hiking backpack'], intro: 'Gear for working out and being outside.', tips: ['Match the size and weight limit to your use.', 'Waterproof ratings differ so read the details.'] },
    'Pets': { icon: '🐾', kw: ['dog harness', 'cat tree', 'automatic pet feeder', 'pet grooming brush'], intro: 'Supplies for dogs and cats.', tips: ['Measure your pet before choosing a size.', 'Avoid small parts that a pet could swallow.'] },
    'Toys & Hobbies': { icon: '🧩', kw: ['building blocks set', 'family board games', 'rc car', 'jigsaw puzzle 1000 pieces'], intro: 'Toys and hobby kits for all ages.', tips: ['Check the age rating and small part warnings.', 'Count the pieces listed in the description.'] },
    'Tools & DIY': { icon: '🛠️', kw: ['cordless drill', 'tool set', 'led work light', 'laser measure'], intro: 'Tools for projects around the house.', tips: ['Check the battery voltage and whether a charger is included.', 'Look for a warranty from the seller.'] },
    'Car Accessories': { icon: '🚗', kw: ['dash cam', 'car phone mount', 'tire inflator', 'car vacuum cleaner'], intro: 'Accessories for the car.', tips: ['Check the fit for your vehicle.', 'Read the power requirements before buying.'] }
  },
  faq: [
    { q: 'How does FINDS make money?', a: 'FINDS is a participant in affiliate programs. When you buy through a link on this site we may earn a commission at no extra cost to you.' },
    { q: 'Do you sell the products?', a: 'No. FINDS only lists products. You buy from the seller on the store site and the store handles payment, shipping and returns.' },
    { q: 'Are the prices current?', a: 'Prices are collected regularly but they can change at any time. Always check the final price on the store site before you buy.' }
  ],
  theme: {
    color: '#0b5fff',
    light: { bg: '#f6f9ff', card: '#fff', ink: '#101828', mute: '#667085', line: '#dbe6ff', p1: '#0b5fff', p2: '#2f9bff', p3: '#12b76a', soft: '#e8f1ff', shadow: '0 12px 30px -14px rgba(11,95,255,.3)' },
    dark: { bg: '#0b1220', card: '#111a2e', ink: '#eaf1ff', mute: '#9fb0cc', line: '#22304f', soft: '#16213a', shadow: '0 12px 30px -14px rgba(0,0,0,.7)' },
    tiles: {}
  }
};

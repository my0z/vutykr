// 사람이 나오는 사진을 만들거나 찾을 때는 한국인을 중심으로 한다 (사용자 규칙) — 영어 프롬프트와 검색어의 사람 낱말 앞에 Korean 을 붙인다
const WORDS = /\b(?<!Korean )(man|men|woman|women|person|people|girl|boy|child|children|kid|kids|couple|family|mother|father|grandmother|grandfather|parents|baby|toddler|customer|worker|student|students)\b/gi;
export const korean = s => String(s).replace(WORDS, 'Korean $1');
// 한국어 검색어에 사람 낱말이 있으면 한국인을 앞에 붙인다
export const koreanQ = q => /사람|여성|여자|남성|남자|아이|어린이|가족|엄마|아빠|부모|어르신|노인|할머니|할아버지|모델/.test(q) && !/한국/.test(q) ? '한국인 ' + q : q;

// 사이트마다 다른 개성: 글꼴과 모서리와 테두리와 그림자와 머리글 배치를 바꾼다 (색은 theme 이 맡는다)
// 밝은 화면과 어두운 화면 모두에 적용되므로 색은 var(--ink) 같은 변수만 쓴다
const HEAD = '.logo,.sh h2,.ph h1,.slide h2,.tile b,.faq h2,.ip-info h1,.post h1,.gd h1,.ssr h1,.ssr h2,.ip h2,.band h2';
const font = (name, q) => `@import url('https://fonts.googleapis.com/css2?family=${q || name.replace(/ /g, '+')}&display=swap');`;
const ff = n => `${HEAD}{font-family:'${n}',Pretendard Variable,Pretendard,system-ui,sans-serif}`;

export const skins = {
  // 쁘띠.끄 — 말랑한 풍선 느낌 (둥근 글꼴 + 아주 큰 곡선 + 통통 튀는 카드)
  vuty: font('Jua') + ff('Jua')
    + '.pc,.box,.item,.band,.ip-top,.ip section,.icons,.faq details{border-radius:28px}.pi,.ip-img{border-radius:22px}.car{border-radius:36px}.tile{border-radius:30px}'
    + '.sbox{border-radius:999px;border-width:3px}.sbox button{padding:0 26px}.pc .bt span,.ip-cta,.chip,.btn{border-radius:999px}'
    + '#boards a{border-radius:999px}.sh h2{font-size:1.5rem}.sh h2::after{content:" ♡";color:var(--p1)}'
    + '.pc:hover{transform:translateY(-8px) rotate(-1.2deg)}.icons i{border-radius:42%}.logo{font-size:1.9rem}',

  // 보드카 — 레이싱 느낌 (굵은 고딕 + 각진 모서리 + 기울어진 버튼 + 줄무늬)
  bodcar: font('Black Han Sans') + ff('Black Han Sans')
    + '.pc,.box,.item,.band,.ip-top,.ip section,.icons,.faq details,.tile,.car,.pi,.ip-img,.sbox,.drop a,.chip,.btn{border-radius:4px}'
    + '.pc{border-width:0 0 4px 0;border-bottom:4px solid var(--p1);padding:8px}.pc:hover{transform:translateY(-4px);box-shadow:0 14px 24px -14px rgba(0,0,0,.45)}'
    + '.pc .bt span,.ip-cta,.sbox button,#allcat{border-radius:2px;transform:skewX(-8deg)}.pc .bt span{font-family:\'Black Han Sans\',sans-serif;letter-spacing:.04em}'
    + '.head{border-bottom:4px solid var(--ink)}.topbar{position:relative}.topbar::after{content:\"\";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(135deg,rgba(255,255,255,.16) 0 10px,transparent 10px 20px)}.topbar .in{position:relative;z-index:1}'
    + '.sbox{border-width:3px;border-color:var(--ink)}.icons i{border-radius:6px}.sh h2{text-transform:uppercase;letter-spacing:.03em;border-left:8px solid var(--p1);padding-left:12px}'
    + '.rkb{border-radius:0 0 6px 0}.logo{letter-spacing:0;font-style:italic}.hero{grid-template-columns:minmax(0,1fr) minmax(0,3fr)}.tiles{order:-1}.car{min-height:420px}',

  // 씨리얼 — 잔잔한 바다 (부드러운 글꼴 + 물결 + 넓은 여백 + 푸른 그림자)
  seareal: font('Gowun Dodum') + ff('Gowun Dodum')
    + 'body{font-family:\'Gowun Dodum\',Pretendard Variable,system-ui,sans-serif}'
    + '.pc,.box,.item,.band,.ip-top,.ip section,.icons,.faq details{border-radius:26px 26px 26px 8px;border-color:transparent;box-shadow:0 10px 30px -16px rgba(2,132,199,.5)}'
    + '.pi,.ip-img{border-radius:20px 20px 20px 6px}.car{border-radius:40px 40px 40px 10px}.tile{border-radius:26px 26px 26px 8px}'
    + '.head{border-bottom:0;box-shadow:0 14px 30px -24px rgba(2,132,199,.7)}.cat{border-bottom:0}'
    + '.sh h2{font-size:1.45rem}.sh h2::before{content:"〰";margin-right:8px;color:var(--p1)}.pc:hover{transform:translateY(-6px);border-color:transparent}'
    + '.sbox{border-width:2px;border-style:solid}.wrap{padding-top:28px}.hero{grid-template-columns:1fr}.tiles{grid-template-columns:1fr 1fr}.tile{min-height:96px}.car{min-height:400px}',

  // 작공 — 거친 공작소 (격자 종이 + 굵은 검정 테두리 + 밀려난 그림자)
  zakgong: font('IBM Plex Sans KR', 'IBM+Plex+Sans+KR:wght@400;600;700') + ff('IBM Plex Sans KR')
    + 'body{background-image:linear-gradient(var(--line) 1px,transparent 1px),linear-gradient(90deg,var(--line) 1px,transparent 1px)!important;background-size:28px 28px!important}'
    + '.pc,.box,.item,.band,.ip-top,.ip section,.icons,.faq details,.tile,.car,.drop a,.chip,.btn,.more{border:2px solid var(--ink);border-radius:6px;box-shadow:4px 4px 0 var(--ink)}'
    + '.pc:hover,.item:hover{transform:translate(-3px,-3px);box-shadow:7px 7px 0 var(--ink);border-color:var(--ink)}.pi,.ip-img{border-radius:3px;border:2px solid var(--ink)}'
    + '.sbox{border:2px solid var(--ink);border-radius:6px;box-shadow:4px 4px 0 var(--ink)}.sbox button,.pc .bt span,.ip-cta{border-radius:3px;border:2px solid var(--ink);color:var(--ink);background:var(--p1)}'
    + '.head,.cat{border-bottom:2px solid var(--ink)}.sh h2{display:inline-block;background:var(--p1);color:#fff;padding:3px 12px;border:2px solid var(--ink);box-shadow:3px 3px 0 var(--ink)}.sh h2 em{background:none;-webkit-text-fill-color:#fff;color:#fff}'
    + '.icons i{border-radius:4px;border:2px solid var(--ink)}.logo{text-transform:uppercase;letter-spacing:-.02em}.rkb{border-radius:0}',

  // 페밀리 — 손글씨 다이어리 (손글씨 + 점선 + 살짝 기운 카드)
  pemily: font('Gaegu', 'Gaegu:wght@400;700') + ff('Gaegu')
    + `${HEAD}{letter-spacing:0}.sh h2{font-size:1.7rem}.logo{font-size:2rem}`
    + '.pc,.box,.item,.band,.ip-top,.ip section,.icons,.faq details,.tile{border:2px dashed var(--p1);border-radius:20px;box-shadow:none}'
    + '.pc:nth-child(odd){transform:rotate(-.6deg)}.pc:nth-child(even){transform:rotate(.6deg)}.pc:hover{transform:translateY(-6px) rotate(0);box-shadow:var(--shadow)}'
    + '.pi,.ip-img{border-radius:14px;border:2px solid var(--line)}.sbox{border-style:dashed;border-radius:18px}.sbox button{border-radius:0}'
    + '.sh h2::before{content:"🐾 "}#boards a{border-radius:14px;border:1.5px dashed transparent}#boards a.on{border-color:var(--p1)}',

  // 비비퐁 — 파스텔 캔디 (통통한 글꼴 + 두꺼운 파스텔 테두리 + 동글동글)
  bebepong: font('Hi Melody') + ff('Hi Melody')
    + `${HEAD}{letter-spacing:0}.sh h2{font-size:1.75rem}.logo{font-size:2.1rem}.pc .cn,.pc h3,.pc .pp{font-family:'Hi Melody',Pretendard Variable,sans-serif}.pc h3{font-size:1.05rem}`
    + '.pc,.box,.item,.band,.ip-top,.ip section,.icons,.faq details{border:4px solid var(--soft);border-radius:34px;box-shadow:0 8px 0 -2px var(--line)}'
    + '.pi,.ip-img{border-radius:28px}.car{border-radius:44px;border:5px solid #fff}.tile{border-radius:34px;border:4px solid #fff}'
    + '.pc:hover{transform:translateY(-8px);border-color:var(--p1)}.sbox{border-width:4px;border-radius:999px}.pc .bt span,.ip-cta,.chip,.btn{border-radius:999px}'
    + '.icons i{border-radius:50%;border:3px solid #fff;box-shadow:0 4px 0 var(--line)}.sh h2::after{content:" ☁";color:var(--p3)}',

  // 노리동 — 장난감 스티커 (두꺼운 글꼴 + 검은 윤곽선 + 통통한 버튼)
  noridong: font('Do Hyeon') + ff('Do Hyeon')
    + `${HEAD}{letter-spacing:0;font-weight:400}.sh h2{font-size:1.7rem}.logo{font-size:2rem}.pc h3{font-weight:700}`
    + '.pc,.box,.item,.band,.ip-top,.ip section,.icons,.faq details,.tile,.car{border:3px solid var(--ink);border-radius:20px;box-shadow:0 6px 0 var(--ink)}'
    + '.pc:hover,.item:hover{transform:translateY(-4px) scale(1.02);box-shadow:0 10px 0 var(--ink);border-color:var(--ink)}.pc:active{transform:translateY(4px);box-shadow:0 2px 0 var(--ink)}'
    + '.pi,.ip-img{border-radius:12px;border:3px solid var(--ink)}.sbox{border:3px solid var(--ink);border-radius:16px;box-shadow:0 5px 0 var(--ink)}.sbox button{border-radius:0}'
    + '.pc .bt span,.ip-cta{border-radius:14px;border:3px solid var(--ink);box-shadow:0 4px 0 var(--ink);color:#fff}.head,.cat{border-bottom:3px solid var(--ink)}'
    + '.sh h2::before{content:"★ ";color:var(--p1)}.icons i{border:3px solid var(--ink);border-radius:16px}#boards a.on{border:3px solid var(--ink);border-radius:12px}',

  // 모두의 반찬 — 요리 잡지 (명조 + 가는 선 + 직선 모서리 + 가운데 정렬 머리글)
  moban: font('Nanum Myeongjo', 'Nanum+Myeongjo:wght@400;700;800') + ff('Nanum Myeongjo')
    + `${HEAD}{letter-spacing:-.01em;font-weight:800}body{font-family:'Nanum Myeongjo',Pretendard Variable,serif}.pc h3,.pc .pp{font-family:'Nanum Myeongjo',serif}`
    + '.pc,.box,.item,.band,.ip-top,.ip section,.icons,.faq details,.tile,.car,.pi,.ip-img,.drop a{border-radius:2px;box-shadow:none}.pc{border:0;border-top:2px solid var(--ink);padding:10px 0 0;background:transparent}'
    + '.pc:hover{transform:none;box-shadow:none;border-color:var(--p1)}.pc:hover .pi img{transform:scale(1.04)}.pc .bt span,.ip-cta,.sbox,.sbox button,.chip,.btn,.more{border-radius:0}'
    + '.head .in{flex-direction:column;gap:12px;text-align:center;padding-top:18px;padding-bottom:16px}.logo{font-size:2.3rem}.sw{width:100%}.hl{display:none}'
    + '.sh{border-bottom:3px double var(--ink);padding-bottom:8px}.sh h2{font-size:1.5rem}.sbox{border-width:1.5px;border-color:var(--ink)}.icons i{border-radius:2px}.hero{grid-template-columns:minmax(0,1fr) minmax(0,3fr)}.tiles{order:-1}.car{min-height:400px}'
    + '@media(max-width:760px){.head .in{flex-direction:row;flex-wrap:wrap}.logo{font-size:1.7rem}}',

  // 모두의 건강 — 깨끗한 의료 안내문 (또렷한 고딕 + 얇은 선 + 왼쪽 막대 머리글)
  mogun: font('Noto Sans KR', 'Noto+Sans+KR:wght@400;500;700;900') + ff('Noto Sans KR')
    + 'body{font-family:\'Noto Sans KR\',Pretendard Variable,system-ui,sans-serif}'
    + '.pc,.box,.item,.band,.ip-top,.ip section,.icons,.faq details,.tile,.car,.drop a,.chip,.btn,.more{border-radius:10px;box-shadow:none;border:1px solid var(--line)}'
    + '.pc:hover,.item:hover{transform:none;box-shadow:0 0 0 2px var(--p1);border-color:var(--p1)}.pi,.ip-img{border-radius:8px}'
    + '.sh h2{border-left:6px solid var(--p1);padding-left:12px;font-size:1.25rem}.sbox{border-radius:10px;border-width:2px}.sbox button{border-radius:0}'
    + '.pc .bt span,.ip-cta{border-radius:8px}.icons i{border-radius:12px;background:var(--soft);border:1px solid var(--line)}.head{border-bottom:3px solid var(--p1)}'
    + '.topbar{background:var(--ink)!important}.hero{grid-template-columns:minmax(0,2fr) minmax(0,1fr)}#boards a.on{border-bottom:3px solid var(--p1);border-radius:0;background:transparent}',

  // 모두의 효도 — 큼직하고 읽기 편한 안내 (명조 + 큰 글씨 + 굵은 선 + 4열)
  mohyo: font('Gowun Batang', 'Gowun+Batang:wght@400;700') + ff('Gowun Batang')
    + 'body{font-family:\'Gowun Batang\',Pretendard Variable,serif;font-size:17px}.pc h3{font-size:1.02rem;line-height:1.5;font-weight:700}.pc .pp{font-size:1.35rem}.pc .cn{font-size:.82rem}'
    + '.pg{grid-template-columns:repeat(4,minmax(0,1fr))}.rail .pc{flex-basis:240px}'
    + '.pc,.box,.item,.band,.ip-top,.ip section,.icons,.faq details,.tile{border:2px solid var(--line);border-radius:16px}.pc:hover{border-color:var(--p1);transform:translateY(-4px)}'
    + '.pc .bt span,.ip-cta{border-radius:12px;font-size:1rem;padding:13px}#boards a{font-size:1.02rem;padding:12px 18px}.sh h2{font-size:1.6rem}.sbox input{font-size:1.05rem;padding:14px 20px}'
    + '.logo{font-size:1.9rem}.sh h2::before{content:"❀ ";color:var(--p1)}.icons i{border-radius:20px}.head{border-bottom:3px solid var(--p1)}'
    + '@media(max-width:1000px){.pg{grid-template-columns:repeat(2,minmax(0,1fr))}}',

  // 존살 — 북유럽 미니멀 (가볍고 평평한 면 + 넓은 간격 + 밑줄 탭)
  mohon: font('Gothic A1', 'Gothic+A1:wght@400;600;800') + ff('Gothic A1')
    + 'body{font-family:\'Gothic A1\',Pretendard Variable,system-ui,sans-serif;letter-spacing:.01em}'
    + '.pc,.box,.item,.band,.ip-top,.ip section,.icons,.faq details,.tile,.car,.drop a,.chip,.btn,.more{border-radius:3px;box-shadow:none}'
    + '.pc{border:0;background:transparent;padding:0}.pc:hover{transform:none;box-shadow:none}.pc .pi{border-radius:3px}.pc h3{font-weight:600}.pc .pp{font-weight:800}'
    + '.pc .bt span{background:transparent;color:var(--ink);border:1px solid var(--ink);border-radius:2px}.pc:hover .bt span{background:var(--ink);color:var(--bg)}'
    + '.sh{border-bottom:1px solid var(--line);padding-bottom:10px}.sh h2{font-size:1.15rem;letter-spacing:.06em}.sbox{border-width:1px;border-radius:3px}.sbox button{border-radius:0}'
    + '.head{border-bottom:0}.head .in{min-height:92px}.icons{border:0;background:transparent;padding:0}.icons i{border-radius:3px}.wrap{padding-top:30px}'
    + '.hero{grid-template-columns:1fr}.tiles{grid-template-columns:1fr 1fr 1fr}.tile{min-height:84px;padding:16px}.car{min-height:360px}#boards a{border-radius:0;font-weight:600}#boards a.on{background:transparent;border-bottom:2px solid var(--p1)}.logo{font-weight:800;letter-spacing:.02em}.ip-cta{border-radius:3px}'
};

// 좁은 화면에서는 모든 사이트가 메인 배너를 한 줄로 쌓는다 (위의 배치 변경이 모바일을 깨지 않게)
for (const k of Object.keys(skins)) skins[k] += '@media(max-width:1000px){.hero{grid-template-columns:1fr!important}.tiles{order:0!important;grid-template-columns:1fr 1fr!important}.tile{min-height:96px!important}}';

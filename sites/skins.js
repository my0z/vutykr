// 사이트마다 다른 개성: 글꼴과 모서리와 테두리와 그림자와 머리글 배치를 바꾼다 (색은 theme 이 맡는다)
// 밝은 화면과 어두운 화면 모두에 적용되므로 색은 var(--ink) 같은 변수만 쓴다
const HEAD = '.logo,.sh h2,.ph h1,.slide h2,.tile b,.faq h2,.ip-info h1,.post h1,.gd h1,.ssr h1,.ssr h2,.ip h2,.band h2';
const font = (name, q) => `@import url('https://fonts.googleapis.com/css2?family=${q || name.replace(/ /g, '+')}&display=swap');`;
const ff = n => `${HEAD}{font-family:'${n}',Pretendard Variable,Pretendard,system-ui,sans-serif}`;

// 쁘띠 캐릭터: 긴 검은 머리에 꽃 핀을 꽂은 단정한 소녀
const PETTI = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 72'><path d='M14 36Q11 8 32 8Q53 8 50 36L53 62Q44 58 44 44H20Q20 58 11 62Z' fill='#3b3350'/><path d='M14 72Q16 54 32 54Q48 54 50 72Z' fill='#fff' stroke='#e6e1f3'/><rect x='28' y='46' width='8' height='9' rx='3' fill='#ffeee6'/><ellipse cx='32' cy='35' rx='14' ry='16' fill='#ffeee6'/><path d='M17 31Q22 13 32 15Q43 13 47 31Q39 22 32 24Q25 22 17 31Z' fill='#3b3350'/><path d='M24.5 37q3 3 6 0M33.5 37q3 3 6 0' stroke='#3b3350' stroke-width='1.8' fill='none' stroke-linecap='round'/><circle cx='22' cy='42' r='3' fill='#ffb3c8' opacity='.7'/><circle cx='42' cy='42' r='3' fill='#ffb3c8' opacity='.7'/><path d='M29 44q3 2.5 6 0' stroke='#d97aa0' stroke-width='1.6' fill='none' stroke-linecap='round'/><g transform='translate(19 18)'><circle cx='0' cy='-3.4' r='3' fill='#f4a3c0'/><circle cx='3.4' cy='0' r='3' fill='#f4a3c0'/><circle cx='0' cy='3.4' r='3' fill='#f4a3c0'/><circle cx='-3.4' cy='0' r='3' fill='#f4a3c0'/><circle r='2' fill='#fff3b0'/></g></svg>";

// 존이 캐릭터: 노란 몸에 집 모양 모자를 쓰고 손을 흔든다
const ZONI = "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><path d='M12 40Q3 34 5 22' stroke='#ffd23f' stroke-width='6' fill='none' stroke-linecap='round'/><path d='M52 40Q61 46 59 56' stroke='#ffd23f' stroke-width='6' fill='none' stroke-linecap='round'/><circle cx='32' cy='41' r='21' fill='#ffd23f'/><path d='M9 27 32 6l23 21z' fill='#ff4f81'/><rect x='41' y='8' width='6' height='11' fill='#ff4f81'/><circle cx='24' cy='39' r='3.4' fill='#2b1f3a'/><circle cx='40' cy='39' r='3.4' fill='#2b1f3a'/><circle cx='25.2' cy='37.8' r='1.1' fill='#fff'/><circle cx='41.2' cy='37.8' r='1.1' fill='#fff'/><circle cx='17' cy='46' r='4' fill='#ff8fa3' opacity='.75'/><circle cx='47' cy='46' r='4' fill='#ff8fa3' opacity='.75'/><path d='M25 47q7 9 14 0z' fill='#c2185b'/></svg>";

export const skins = {
  // 쁘띠.끄 — 청아하고 청순한 분위기 (가는 명조 + 가는 선 + 맑은 파스텔 + 단정한 소녀 캐릭터가 조용히 인사한다)
  vuty: font('Hahmlet', 'Hahmlet:wght@300;500;700') + ff('Hahmlet')
    + `${HEAD}{letter-spacing:-.01em;font-weight:500}.sh h2{font-size:1.4rem}.logo{font-size:1.8rem;font-weight:700}.pc h3{font-weight:500}`
    + '.pc,.box,.item,.band,.ip-top,.ip section,.icons,.faq details,.tile,.car{border:1px solid var(--line);border-radius:22px;box-shadow:0 10px 30px -22px rgba(217,122,160,.55)}'
    + '.pc:hover,.item:hover{transform:translateY(-5px);box-shadow:0 18px 34px -20px rgba(217,122,160,.6);border-color:#f1c4d6}.pi,.ip-img{border-radius:16px}.car{border-radius:28px}.tile{border-radius:24px}'
    + '.sbox{border:1px solid #e8c9d8;border-radius:999px;box-shadow:0 8px 24px -16px rgba(217,122,160,.6)}.sbox button{padding:0 24px}'
    + '.pc .bt span,.ip-cta{border-radius:999px;font-weight:500;letter-spacing:.02em}.chip,.btn,.more{border-radius:999px}'
    + '.head{border-bottom:1px solid var(--line);box-shadow:none}.cat{border-bottom:1px solid var(--line);box-shadow:none}.topbar{color:#5a4668;font-weight:500}'
    + '#boards a{border-radius:0;font-weight:500}#boards a.on{background:transparent;color:var(--p1);border-bottom:2px solid var(--p1)}'
    + '.sh{justify-content:center;flex-direction:column;align-items:center;gap:6px;margin-bottom:18px}.sh h2::before{content:"❀ ";color:#e79ab8;font-size:.8em}.sh h2::after{content:" ❀";color:#9db4ff;font-size:.8em}.sh a{font-size:.8rem}'
    + '.icons i{background:#fff;border:1px solid var(--line);border-radius:50%}.icons a:hover i{background:var(--soft);transform:scale(1.06)}.wrap{padding-top:26px}'
    + '@media(prefers-reduced-motion:no-preference){@keyframes vsway{0%,100%{transform:rotate(-2deg) translateY(0)}50%{transform:rotate(2deg) translateY(-4px)}}@keyframes vsay{0%,10%{opacity:0;transform:translateY(6px)}18%,48%{opacity:1;transform:translateY(0)}58%,100%{opacity:0;transform:translateY(6px)}}'
    + 'body::after{animation:vsway 5.5s ease-in-out infinite;transform-origin:50% 100%}body::before{animation:vsay 14s ease-in-out infinite}}'
    // 쁘띠: 긴 머리에 꽃 핀을 꽂은 단정한 소녀가 화면 오른쪽 아래에서 인사한다
    + `body::after{content:"";position:fixed;right:12px;bottom:76px;width:84px;height:96px;background:url("data:image/svg+xml,${encodeURIComponent(PETTI)}") center/contain no-repeat;z-index:38;pointer-events:none;filter:drop-shadow(0 8px 8px rgba(120,90,140,.18))}`
    + 'body::before{content:"맑고 고운 하루 보내세요 ✿";position:fixed;right:96px;bottom:150px;padding:8px 14px;border-radius:16px 16px 4px 16px;background:rgba(255,255,255,.96);color:#5a4668;border:1px solid #ecc6d8;font:500 .86rem Hahmlet,Pretendard Variable,serif;white-space:nowrap;z-index:38;pointer-events:none;opacity:0;box-shadow:0 10px 24px -16px rgba(217,122,160,.7)}'
    + '@media(max-width:760px){body::after{width:60px;height:68px;right:6px;bottom:84px}body::before{right:64px;bottom:140px;font-size:.8rem}}',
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

  // 존살 — 쾌활발랄 (통통 튀는 글꼴 + 알록달록 테두리 + 존이 캐릭터가 화면 구석에서 인사한다)
  mohon: font('Single Day') + ff('Single Day')
    + `${HEAD}{letter-spacing:0;font-weight:400}.sh h2{font-size:1.75rem}.logo{font-size:1.5rem}.pc h3{font-weight:700}`
    + '.logo .zp{display:inline-block;font-size:1.7em;line-height:.9;margin:0 1px;text-shadow:2px 3px 0 rgba(0,0,0,.14);-webkit-text-fill-color:currentColor}.logo .zp-0{color:#ff4f81;transform:rotate(-8deg)}.logo .zp-1{color:#ffa62b;transform:rotate(7deg)}'
    + '@media(prefers-reduced-motion:no-preference){@keyframes zpb{0%,100%{transform:rotate(-8deg) translateY(0)}50%{transform:rotate(-8deg) translateY(-4px)}}@keyframes zpc{0%,100%{transform:rotate(7deg) translateY(0)}50%{transform:rotate(7deg) translateY(-4px)}}.logo .zp-0{animation:zpb 2.4s ease-in-out infinite}.logo .zp-1{animation:zpc 2.4s ease-in-out .5s infinite}}'
    + '@media(max-width:760px){.logo{font-size:1.05rem}.logo .zp{font-size:1.5em}}'
    + '.pc,.box,.item,.band,.ip-top,.ip section,.icons,.faq details,.tile,.car{border:3px solid var(--p1);border-radius:24px;box-shadow:0 6px 0 -1px rgba(255,79,129,.28)}'
    + '.pc:nth-child(4n+2){border-color:#ffa62b;box-shadow:0 6px 0 -1px rgba(255,166,43,.3)}.pc:nth-child(4n+3){border-color:#2ec4b6;box-shadow:0 6px 0 -1px rgba(46,196,182,.3)}.pc:nth-child(4n+4){border-color:#4f46e5;box-shadow:0 6px 0 -1px rgba(79,70,229,.25)}'
    + '.pc:hover{animation:zwig .55s ease-in-out!important}.pc:active{transform:translateY(3px)}.pi,.ip-img{border-radius:18px}.car{border-radius:30px}.tile{border-radius:26px}'
    + '.sbox{border-width:3px;border-radius:999px;box-shadow:0 5px 0 -1px rgba(255,79,129,.3)}.sbox button{padding:0 26px}'
    + '.pc .bt span,.ip-cta,.chip,.btn,.more{border-radius:999px}.pc .bt span,.ip-cta{box-shadow:0 4px 0 rgba(0,0,0,.18)}.ip-cta:active{transform:translateY(3px);box-shadow:0 1px 0 rgba(0,0,0,.18)}'
    + '#boards a{border-radius:999px}#boards a.on{background:var(--p1);color:#fff}#boards a:hover{color:var(--p1)}#boards a.on:hover{color:#fff}'
    + '.sh h2::before{content:"✨ "}.sh h2::after{content:" ♪";color:#ffa62b}.sh h2 em{color:var(--p1)}'
    + '.icons a:nth-child(4n+1) i{background:#ffe3ec}.icons a:nth-child(4n+2) i{background:#fff1c2}.icons a:nth-child(4n+3) i{background:#d3f5ee}.icons a:nth-child(4n+4) i{background:#e3e1ff}.icons i{border-radius:24px;width:76px;height:76px;border:3px solid #fff;box-shadow:0 6px 14px -8px rgba(0,0,0,.45)}.icons a:hover i{transform:scale(1.08) rotate(-3deg);background:none}.icons{grid-template-columns:repeat(auto-fit,minmax(90px,1fr))}@media(max-width:760px){.icons i{width:62px;height:62px;border-radius:18px}}'
    + '.topbar{position:relative}.topbar::after{content:"";position:absolute;inset:0;pointer-events:none;background-image:radial-gradient(circle,rgba(255,255,255,.45) 2px,transparent 3px);background-size:26px 26px}.topbar>*,.topbar .in{position:relative;z-index:2}.topbar::after{opacity:.5;z-index:0}'
    + '.head{border-bottom:3px dashed var(--p1)}.logo .mk{width:1.5em;height:1.5em;vertical-align:-.4em}'
    + '@media(prefers-reduced-motion:no-preference){@keyframes zwig{0%,100%{transform:rotate(0)}25%{transform:rotate(-2.5deg) translateY(-6px)}75%{transform:rotate(2.5deg) translateY(-6px)}}'
    + '@keyframes zhop{0%,100%{transform:translateY(0) rotate(-3deg)}50%{transform:translateY(-12px) rotate(3deg)}}@keyframes zsay{0%,8%{opacity:0;transform:scale(.6)}14%,46%{opacity:1;transform:scale(1)}54%,100%{opacity:0;transform:scale(.6)}}'
    + '@keyframes zbob{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}.tile{animation:zbob 3.2s ease-in-out infinite}.tile:nth-child(2){animation-delay:-1.6s}body::after{animation:zhop 2.2s ease-in-out infinite}body::before{animation:zsay 12s ease-in-out infinite}}'
    // 존이: 화면 오른쪽 아래에서 통통 뛰며 말풍선으로 인사한다
    + `body::after{content:"";position:fixed;right:20px;bottom:76px;width:84px;height:84px;background:url("data:image/svg+xml,${encodeURIComponent(ZONI)}") center/contain no-repeat;z-index:38;pointer-events:none;filter:drop-shadow(0 6px 6px rgba(0,0,0,.18))}`
    + 'body::before{content:"안녕! 나는 존이야 👋";position:fixed;right:92px;bottom:142px;padding:8px 14px;border-radius:18px 18px 4px 18px;background:#fff;color:#2b1f3a;border:3px solid var(--p1);font:400 1rem \'Single Day\',Pretendard Variable,sans-serif;white-space:nowrap;z-index:38;pointer-events:none;opacity:0}'
    + '@media(max-width:760px){body::after{width:60px;height:60px;right:6px;bottom:84px}body::before{right:60px;bottom:128px;font-size:.9rem}}'
};

// 나머지 사이트의 캐릭터: 화면 오른쪽 아래에서 사이트 성격대로 움직이며 말풍선으로 인사한다
const mascot = (k, svg, say, o = {}) => {
  const w = o.w || 84, h = o.h || 84, r = o.r || 20, dur = o.dur || 2.4;
  const uri = encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'>${svg}</svg>`);
  return `body::after{content:"";position:fixed;right:${r}px;bottom:76px;width:${w}px;height:${h}px;background:url("data:image/svg+xml,${uri}") center/contain no-repeat;z-index:38;pointer-events:none;filter:drop-shadow(0 6px 6px rgba(0,0,0,.18))}`
    + `body::before{content:"${say}";position:fixed;right:${r + w - 6}px;bottom:${76 + h - 12}px;padding:8px 14px;border-radius:16px 16px 4px 16px;background:var(--card);color:var(--ink);border:2px solid var(--p1);font:${o.font || "700 .92rem Pretendard Variable,system-ui,sans-serif"};white-space:nowrap;z-index:38;pointer-events:none;opacity:0;${o.bub || ''}}`
    + `@media(prefers-reduced-motion:no-preference){@keyframes ${k}a{${o.anim}}@keyframes ${k}s{0%,10%{opacity:0;transform:scale(.7)}16%,46%{opacity:1;transform:scale(1)}54%,100%{opacity:0;transform:scale(.7)}}body::after{animation:${k}a ${dur}s ease-in-out infinite;transform-origin:50% 100%}body::before{animation:${k}s 12s ease-in-out infinite}}`
    + `@media(max-width:760px){body::after{width:${Math.round(w * .72)}px;height:${Math.round(h * .72)}px;right:6px;bottom:84px}body::before{right:${Math.round(w * .72)}px;bottom:${84 + Math.round(h * .72) - 10}px;font-size:.8rem}}`;
};
skins.bodcar += mascot('bc', "<path d='M6 40Q6 30 14 28L20 18Q22 15 26 15H40Q44 15 46 18L52 28Q58 30 58 40V46H6Z' fill='#0b5fff'/><path d='M22 20H31V28H17Z M35 20H42L47 28H35Z' fill='#cfe8ff'/><circle cx='20' cy='38' r='6' fill='#fff'/><circle cx='44' cy='38' r='6' fill='#fff'/><circle cx='21' cy='38' r='3' fill='#1d1d3a'/><circle cx='45' cy='38' r='3' fill='#1d1d3a'/><path d='M26 44q6 6 12 0z' fill='#fff'/><circle cx='16' cy='50' r='6' fill='#222'/><circle cx='48' cy='50' r='6' fill='#222'/><circle cx='16' cy='50' r='2.5' fill='#bbb'/><circle cx='48' cy='50' r='2.5' fill='#bbb'/>", '부릉부릉 달려볼까요 🚗', { anim: '0%,100%{transform:translateX(0)}50%{transform:translateX(-10px)}', dur: 1.4, bub: 'border-radius:4px;border-color:var(--ink)' });
skins.seareal += mascot('sr', "<path d='M48 34 61 21V47Z' fill='#4cc9f0'/><ellipse cx='30' cy='34' rx='21' ry='15' fill='#4cc9f0'/><path d='M26 21 35 10 40 22Z' fill='#0ea5e9'/><ellipse cx='28' cy='41' rx='14' ry='7' fill='#d8f6ff'/><circle cx='20' cy='30' r='5.5' fill='#fff'/><circle cx='19' cy='30' r='2.6' fill='#1d3557'/><circle cx='13' cy='37' r='3' fill='#ff9fb8' opacity='.7'/><path d='M14 40q5 4 10 0' stroke='#1d3557' stroke-width='1.6' fill='none' stroke-linecap='round'/><circle cx='8' cy='18' r='3' fill='none' stroke='#9be3ff' stroke-width='1.6'/><circle cx='14' cy='10' r='2' fill='none' stroke='#9be3ff' stroke-width='1.6'/>", '첨벙 오늘도 신선하게 🐟', { anim: '0%,100%{transform:translateY(0) rotate(-4deg)}50%{transform:translateY(-10px) rotate(4deg)}', dur: 3, font: "400 1rem 'Gowun Dodum',Pretendard Variable,sans-serif", bub: 'border-radius:20px 20px 4px 20px' });
skins.zakgong += mascot('zk', "<g transform='rotate(35 52 50)'><rect x='49' y='34' width='5' height='28' rx='2' fill='#64748b'/><circle cx='51.5' cy='34' r='6.5' fill='#64748b'/><circle cx='51.5' cy='33' r='2.6' fill='#fff'/></g><rect x='14' y='33' width='36' height='25' rx='6' fill='#ffe0bf' stroke='#1b1612' stroke-width='2'/><path d='M12 31Q12 10 32 10Q52 10 52 31Z' fill='#ffb703' stroke='#1b1612' stroke-width='2'/><rect x='8' y='29' width='48' height='6' rx='2' fill='#f59e0b' stroke='#1b1612' stroke-width='2'/><rect x='29' y='6' width='6' height='8' rx='2' fill='#f59e0b' stroke='#1b1612' stroke-width='2'/><circle cx='25' cy='44' r='2.6' fill='#1b1612'/><circle cx='39' cy='44' r='2.6' fill='#1b1612'/><path d='M26 51q6 5 12 0' stroke='#1b1612' stroke-width='2' fill='none' stroke-linecap='round'/>", '뚝딱뚝딱 공구 찾아요 🔧', { anim: '0%,100%{transform:rotate(0)}20%{transform:rotate(-6deg)}40%{transform:rotate(4deg)}60%{transform:rotate(0)}', dur: 1.8, bub: 'border:2px solid var(--ink);border-radius:6px;box-shadow:3px 3px 0 var(--ink)', font: "700 .92rem 'IBM Plex Sans KR',Pretendard Variable,sans-serif" });
skins.pemily += mascot('pm', "<path d='M14 20Q5 20 7 44Q16 46 21 30Z' fill='#a9713a'/><path d='M50 20Q59 20 57 44Q48 46 43 30Z' fill='#a9713a'/><circle cx='32' cy='36' r='18' fill='#f0c27b'/><ellipse cx='32' cy='43' rx='10' ry='8' fill='#fff1dc'/><ellipse cx='32' cy='38.5' rx='3.6' ry='2.6' fill='#3b2a20'/><circle cx='24' cy='31' r='2.8' fill='#3b2a20'/><circle cx='40' cy='31' r='2.8' fill='#3b2a20'/><circle cx='25' cy='30' r='.9' fill='#fff'/><circle cx='41' cy='30' r='.9' fill='#fff'/><path d='M32 41v3M27 45q5 4 10 0' stroke='#3b2a20' stroke-width='1.6' fill='none' stroke-linecap='round'/><ellipse cx='32' cy='49' rx='3' ry='3.6' fill='#ff7a9a'/>", '멍멍 우리 가족 용품 찾아요 🐶', { anim: '0%,100%{transform:rotate(-5deg)}50%{transform:rotate(5deg)}', dur: 1.2, font: "700 1.05rem Gaegu,Pretendard Variable,sans-serif", bub: 'border-style:dashed;border-radius:18px 18px 4px 18px' });
skins.bebepong += mascot('bp', "<circle cx='32' cy='35' r='21' fill='#c4b5fd'/><path d='M32 14 24 8 26 18ZM32 14 40 8 38 18Z' fill='#ff8fb8'/><circle cx='32' cy='38' r='16' fill='#ffe8dc'/><path d='M29 23q3-5 7 0' stroke='#b8865a' stroke-width='2' fill='none' stroke-linecap='round'/><circle cx='25' cy='36' r='2.6' fill='#3b2a4a'/><circle cx='39' cy='36' r='2.6' fill='#3b2a4a'/><circle cx='26' cy='35' r='.9' fill='#fff'/><circle cx='40' cy='35' r='.9' fill='#fff'/><circle cx='20' cy='42' r='3' fill='#ffb3c8' opacity='.75'/><circle cx='44' cy='42' r='3' fill='#ffb3c8' opacity='.75'/><circle cx='32' cy='46' r='4.4' fill='#ffb703'/><circle cx='32' cy='52' r='3.4' fill='none' stroke='#ffb703' stroke-width='1.8'/>", '응애 아기용품 모았어요 🍼', { anim: '0%,100%{transform:translateY(0) scale(1)}50%{transform:translateY(-8px) scale(1.05)}', dur: 2, font: "400 1.1rem 'Hi Melody',Pretendard Variable,sans-serif", bub: 'border-width:4px;border-color:var(--soft);border-radius:26px 26px 6px 26px' });
skins.noridong += mascot('nr', "<rect x='12' y='37' width='40' height='22' rx='5' fill='#ff7a45' stroke='#2a1a10' stroke-width='3'/><rect x='19' y='14' width='26' height='24' rx='5' fill='#2ec4b6' stroke='#2a1a10' stroke-width='3'/><circle cx='26' cy='11' r='3.6' fill='#2ec4b6' stroke='#2a1a10' stroke-width='2.4'/><circle cx='38' cy='11' r='3.6' fill='#2ec4b6' stroke='#2a1a10' stroke-width='2.4'/><circle cx='27' cy='24' r='3.4' fill='#fff' stroke='#2a1a10' stroke-width='1.6'/><circle cx='37' cy='24' r='3.4' fill='#fff' stroke='#2a1a10' stroke-width='1.6'/><circle cx='27.8' cy='24.4' r='1.6' fill='#2a1a10'/><circle cx='37.8' cy='24.4' r='1.6' fill='#2a1a10'/><path d='M27 31q5 4 10 0' stroke='#2a1a10' stroke-width='2.2' fill='none' stroke-linecap='round'/><path d='M32 52c-5-3-7-6-4-8 2-1 4 0 4 2 0-2 2-3 4-2 3 2 1 5-4 8Z' fill='#ffd166' stroke='#2a1a10' stroke-width='1.6'/>", '같이 놀자 🧸', { anim: '0%,60%,100%{transform:translateY(0) rotate(0)}30%{transform:translateY(-18px) rotate(8deg)}', dur: 1.8, font: "400 1.1rem 'Do Hyeon',Pretendard Variable,sans-serif", bub: 'border:3px solid var(--ink);box-shadow:0 4px 0 var(--ink)' });
skins.moban += mascot('mb', "<path d='M24 20Q20 14 25 9M32 18Q28 11 33 5M40 20Q36 14 41 9' stroke='#cfcfcf' stroke-width='2.4' fill='none' stroke-linecap='round'/><ellipse cx='32' cy='30' rx='19' ry='12' fill='#fff' stroke='#e5e5e5'/><circle cx='26' cy='27' r='1' fill='#c9b79c'/><circle cx='34' cy='24' r='1' fill='#c9b79c'/><circle cx='39' cy='30' r='1' fill='#c9b79c'/><path d='M8 34Q8 56 32 58Q56 56 56 34Z' fill='#e0482f'/><path d='M8 34H56' stroke='#b9371f' stroke-width='2.4'/><circle cx='24' cy='43' r='2.6' fill='#fff'/><circle cx='40' cy='43' r='2.6' fill='#fff'/><circle cx='24.4' cy='43.4' r='1.3' fill='#3a1a12'/><circle cx='40.4' cy='43.4' r='1.3' fill='#3a1a12'/><circle cx='18' cy='48' r='2.6' fill='#ff9a85' opacity='.8'/><circle cx='46' cy='48' r='2.6' fill='#ff9a85' opacity='.8'/><path d='M28 48q4 4 8 0' stroke='#fff' stroke-width='2' fill='none' stroke-linecap='round'/>", '맛있는 반찬 골라볼까요 🍚', { anim: '0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}', dur: 3, font: "700 .95rem 'Nanum Myeongjo',serif", bub: 'border-radius:2px;border:1px solid var(--ink)' });
skins.mogun += mascot('mg', "<path d='M32 6Q54 26 51 42Q48 58 32 58Q16 58 13 42Q10 26 32 6Z' fill='#2dd4bf'/><path d='M32 8Q40 1 47 6Q41 15 32 13Z' fill='#0d9488'/><ellipse cx='22' cy='30' rx='3' ry='6' fill='#fff' opacity='.45' transform='rotate(20 22 30)'/><circle cx='25' cy='40' r='2.8' fill='#0b3b36'/><circle cx='39' cy='40' r='2.8' fill='#0b3b36'/><circle cx='26' cy='39' r='.9' fill='#fff'/><circle cx='40' cy='39' r='.9' fill='#fff'/><circle cx='20' cy='46' r='3' fill='#ffb3b3' opacity='.7'/><circle cx='44' cy='46' r='3' fill='#ffb3b3' opacity='.7'/><path d='M28 47q4 4 8 0' stroke='#0b3b36' stroke-width='1.8' fill='none' stroke-linecap='round'/>", '오늘도 편안한 하루 보내세요 🌿', { anim: '0%,100%{transform:scale(1)}50%{transform:scale(1.06)}', dur: 3.2, font: "500 .92rem 'Noto Sans KR',Pretendard Variable,sans-serif", bub: 'border-radius:10px;border-width:1px' });
skins.mohyo += mascot('mh', "<path d='M32 46V63' stroke='#4ade80' stroke-width='4' stroke-linecap='round'/><path d='M32 56Q42 52 46 58Q38 62 32 58Z' fill='#4ade80'/><circle cx='32' cy='14' r='9' fill='#f472b6'/><circle cx='17' cy='24' r='9' fill='#f472b6'/><circle cx='47' cy='24' r='9' fill='#f472b6'/><circle cx='22' cy='39' r='9' fill='#f472b6'/><circle cx='42' cy='39' r='9' fill='#f472b6'/><circle cx='32' cy='28' r='14' fill='#fda4cf'/><path d='M24 27q3 3 6 0M34 27q3 3 6 0' stroke='#6b2146' stroke-width='1.9' fill='none' stroke-linecap='round'/><circle cx='23' cy='34' r='3' fill='#ff8fb8' opacity='.8'/><circle cx='41' cy='34' r='3' fill='#ff8fb8' opacity='.8'/><path d='M27 34q5 5 10 0' stroke='#6b2146' stroke-width='1.9' fill='none' stroke-linecap='round'/>", '부모님께 마음을 전해요 💐', { w: 96, h: 96, anim: '0%,100%{transform:rotate(-3deg)}50%{transform:rotate(3deg)}', dur: 4, font: "700 1.02rem 'Gowun Batang',serif", bub: 'border-width:2px;border-radius:14px 14px 4px 14px' });

// 좁은 화면에서는 모든 사이트가 메인 배너를 한 줄로 쌓는다 (위의 배치 변경이 모바일을 깨지 않게)
for (const k of Object.keys(skins)) skins[k] += '@media(max-width:1000px){.hero{grid-template-columns:1fr!important}.tiles{order:0!important;grid-template-columns:1fr 1fr!important}.tile{min-height:96px!important}}';

# 인수인계 (2026-12-03 KST)

새 대화는 이 파일부터 읽는다. 이전 대화가 너무 길어져 여기로 옮겼다.

## 배포 규칙 (꼭 지키기)
- 이 세션은 vutykr 만 붙어 있다. 다른 저장소는 필요할 때 add_repo 로 붙인다.
- vutykr 는 **main 에 푸시해야** 사이트에 반영된다. 세션이 `claude/...` 브랜치로 시작해도 작업이 끝나면 main 에 합쳐서 푸시하고 GitHub Actions deploy 성공까지 확인한다.
- usb.new 는 `claude/usb-kr-renewal-site-6725i8` 브랜치에 푸시해도 배포된다.
- 사이트별 수익(subId)은 2026-12-02 부터 붙기 시작했다. 2~3주 뒤(12월 20일 이후)에 조회해야 의미가 있다.

## 사용자 규칙
- 답은 한국어로 짧게 서론 없이. 한국어 문장에 쉼표를 쓰지 않는다.
- 코드 만들기 전에 `TZ=Asia/Seoul date` 로 시간을 맞춘다. 시간은 KST.
- 명령은 `&&` 로 이어 한 줄로 만들고 코드블록 하나에 한 줄만.
- 비용은 거의 0 으로. 무료 GitHub Actions 와 Cloudflare 무료 한도를 쓴다.
- 키와 토큰을 채팅에 붙이게 하지 않는다. 사용자가 Cloudflare 와 GitHub 화면에 직접 넣는다.
- 거짓 급박함 후기 사칭 건강 효능 표현 금지. 배너는 지우지 않는다(사이트별로 끄는 건 가능).
- `wrangler deploy` 를 직접 하지 않는다. main 에 푸시하면 GitHub Actions 가 배포한다.
- Firecrawl 은 크레딧이 적어 되도록 안 쓴다. SNS 계정은 쓰지 않는다.
- 사람이 나오는 사진과 영상을 찾을 때는 한국인을 중점으로 한다(배너는 AI 생성이 아니라 Pixabay 와 Pexels 에서 가져온다). 모든 사이트가 열에 일곱은 한국인 검색어로 찾는다(scripts/stock-banner.mjs 의 PQ 와 scripts/live-banner.mjs 의 PQE). scripts/korean.mjs 는 AI 프롬프트용이다.
- 쿠팡 링크가 있는 페이지에는 파트너스 광고 문구가 반드시 있어야 한다.

## 저장소
- `my0z/vutykr` (main): 쇼핑 사이트 워커 하나로 여러 도메인을 돌린다.
  - vuty.kr(쁘띠.끄 id vuty) · bodcar.com · seareal.kr · zakgong.com · pemily.kr · bbping.kr(id bebepong) · noridong.com · moban.kr(모두의 반찬 id moban)
- `my0z/usb.new` (브랜치 `claude/usb-kr-renewal-site-6725i8`): usb.kr 와 ex.scsi.kr. 하루 약 50명 · 네이버 유입이 있는 유일한 사이트.
- `my0z/scsikr` · `my0z/insta.coupang` 은 별도. insta 는 자기 CLAUDE.md 와 HANDOFF.md 를 따른다.

## vutykr 구조 요점
- `sites/<id>.js` 사이트 설정 · `sites/guides/` 가이드 글 · `sites/index.js` 목록과 `ADS`(광고 ID)
- `src/index.js` 도메인별 분기와 매시 cron(`scheduled`: 사이트 2개씩 상품 갱신 · 쿠팡 수익 수집 · GitHub 작업 깨우기)
- `src/engine.js` 쿠팡 API(시간당 10회 제한) · 링크에 `subId=사이트id` 를 붙인다
- `src/seo.js` 서버 렌더링 · 주제 페이지(`/t/분야/키`: 검색어 · 브랜드 · 가격대 p0~p3 · 로켓 r · 10만원 이상 h · `검색어@u30000` 가격 이하 · `검색어@r` · `검색어@h` 검색어별 10만원 이상 · 브랜드 비교 `a:A|B` · 시즌) · 사이트맵(주제 260 · 상품 150) · `/feed.xml` · `/llms.txt` · 캐시 키 `?v=89`(화면 바꾸면 올린다)
- `src/shell.js` 화면 틀 · 모든 사이트 썸네일 움직임(MOTION) · 사이트 옵션 `noBanner` `plain` `types`
- `src/analytics.js` D1 hits 기록 · 봇 거르기(데이터센터 · 헤더 없음 · 연속 클릭)
- `src/revenue.js` 쿠팡 파트너스 보고서를 매일 받아 D1 `vutykr-db` 의 `rev` 표에 저장
- 시험: `cp 파일 /tmp/x.mjs && node --check /tmp/x.mjs`

## 자동으로 도는 것
- 매시: 상품 갱신 · 쿠팡 수익 수집(20시간마다) · IndexNow
- GitHub Actions: health(매일) · uptime · weekly-report(월요일 09시 Issues 에 주간 리포트) · maintenance
- Oracle VM cron: 배너(매시 5분) · 숏폼(3시간마다 34분) — `scripts/vm/`
- 주간 리포트 = 사이트별 사람 방문 · 쿠팡 실제 클릭 주문 수수료(사이트별) · usb.kr 방문

## 지금 숫자 (12월 2일 기준)
- 쿠팡 30일: 클릭 131 · 주문 11 · 수수료 45,321원. 92만원 모니터 한 건이 27,720원 → 고가 상품이 핵심.
- 우리 통계 클릭은 봇 때문에 부풀려져 있었다. 12월 2일에 거르기를 강화함.
- 검색 유입은 아직 거의 없음(새 도메인이라 색인 대기). usb.kr 만 네이버 유입이 있다.

## 사용자가 할 일 (대기 중)
1. 서치콘솔 판매자 목록 경고에서 "수정 확인" 누르기 (description availability brand 는 넣음 · 배송과 반품은 모르는 값이라 일부러 안 넣음)
2. 카카오 애드핏 가입 → 사이트마다 PC 728x90 와 모바일 320x100 단위 → `DAN-` 코드를 주면 `sites/index.js` 의 `ADS.adfit` 에 넣는다
3. (선택) 애드센스 `ca-pub-` 번호 → `ADS.adsense` 에 넣으면 광고와 ads.txt 가 켜진다
4. (선택) 서치콘솔 자동 수집: 서비스 계정 JSON 을 GitHub 시크릿 `GSC_SA_JSON` 에 넣고 서비스 계정을 각 사이트 서치콘솔 사용자로 추가. 사용자는 폰에서 GitHub 앱이 열려 404 가 났다. PC 웹에서 my0z 로 로그인해야 한다.
6. (보류) scsi.kr 이전: `usb.new/docs/scsi-cutover.md` 참고. scsi.kr 존 WAF 가 데이터센터를 막아 ex.scsi.kr 내용 확인이 안 된다.

7. (완료) 모두의 반찬(moban): 12월 5일 도메인 연결 · 분야 16개(외국 반찬 포함 · 종류에 한계를 두지 않는다) · 갱신은 다른 사이트 평균 상품 수의 80% 까지 우선으로 채운다(src/index.js scheduled). 구매 가이드 16편(sites/guides/moban.js)과 배너용 영어 이름(scripts/product-en.mjs)까지 다른 사이트와 같게 넣음. 남은 일: 쿠팡 베스트 분류 1012 로 상품이 담기는지 확인 · 배너 28장은 stock-banners 로 만들어 넣음(remix 방식은 사진 풀이 없어 새 사이트에 안 됨) · usb.kr/0 통계와 health-check 에도 moban 추가함.
- 규칙(사용자 지시): 사이트를 새로 추가하면 다른 사이트 평균(상품 수 배너 수 가이드 수)까지 우선으로 채운다. 상품은 src/index.js scheduled 가 평균 100% 까지 먼저 채우고(많이 모자라면 한 번에 6개) 배너는 stock-banners 를 quota 로 돌려 맞춘다(사진이 부족한 분야는 scripts/stock-banner.mjs QMAP 에 가까운 낱말을 넣는다).
8. (진행) 모두의 건강(mogun · 건강식품 · 쿠팡 베스트 1024)과 모두의 효도(mohyo · 시니어 용품 · 검색어 기반) 12월 7일 추가: sites/mogun.js mohyo.js 와 guides 각 8편 · 저장소 바인딩 · CRON_SITES 등록. 정식 주소 mogun.kr 과 mohh.kr (효도는 mohh · 12월 8일 연결 · 옛 임시 주소 mogun/mohyo.zakgong.com 은 새 주소로 301 · 문의 메일은 아직 help@zakgong.com · mohh.co.kr 포함 routes 연결 완료). 남은 일: 정식 도메인이 정해지면 sites 파일의 domains 와 host 와 routes 수정 · 배너(stock-banners)와 product-en.mjs 영어 이름 · usb.kr/0 통계와 health-check 와 weekly-report 와 uptime 에 추가 · 상품이 담기는지 확인(효도는 베스트 분류가 없어 검색어만 쓴다).

- 규칙: 어느 주소(.com .kr .co.kr 와 www)로 들어와도 대표 주소로 한 번에 301 (sites/index.js `redirectForHost`). .com 이 있는 사이트(bodcar zakgong noridong)는 .com 으로 바로 가고 나머지는 .kr 로 간다. bodcar.kr 과 bodcar.co.kr 은 12월 5일 DNS 의 `A @` 레코드를 지운 뒤 routes 에 연결 완료. 연결이 code 100117 로 거절되면 그 이름의 A 나 CNAME 이 남은 것이니 routes 를 되돌린다.
- 12월 5일: 메인 상단 배너를 터치와 마우스로 밀어서 넘기게 함(public/app.js). 인기 목록은 마우스 끌기 추가. 배포가 Cloudflare 504 로 실패하면 `rerun-failed-jobs` 로 다시 돌린다.

- 12월 5일 가격 소식(`/log`): 사이트마다 KV `logs` 를 읽어 보여 준다(src/seo.js). 글은 VM 발행기 `usb.new/generator/sites-log.js` 가 3시간마다 한 사이트씩 쓴다(오늘 글이 없는 곳부터 · 하루 사이트당 1건). 사실은 코드가 계산하고 모델은 문단만 쓰며 사실에 없는 숫자가 있으면 정해진 문장으로 대신한다. VM 은 4코어 24GB ARM 이고 Ollama 와 Groq 를 쓴다. 쿠팡 API 는 안 쓴다. 다음: 글 품질 보고 모델 올리기 · 검색 순위 추적 · 매일 KV 와 D1 백업 · 가격 내림 이메일 알림.
- mail.usb.kr 보내는 도메인 목록은 vuty.kr `/api/mail-domains` 에서 자동으로 가져온다. 문의 메일은 사이트 주소에서 `help@도메인` 으로 자동 생성된다(src/legal.js).

- 12월 5일 VM 자동화(usb.new/generator · 크론은 `bash generator/install-cron.sh` 로 등록): 가격 소식 글 `sites-log.js`(3시간) · 네이버 검색 순위 `rank.js`(월요일 · 각 사이트 /0 에 표시) · KV 백업 `backup.js`(매일 04:20 · ~/backups 14일 · D1 은 VM 토큰에 D1 읽기 권한이 없어 아직 안 됨).
- 가격 내림 소식 메일: usb.new `sendDigest`(src/lib/subs.js)가 매일 10시(한국) 돈다. 확인을 마친 구독자에게 7일에 한 번 · 사이트의 `/api/drops` 에서 5% 이상 내린 상품이 3개 이상일 때만 · 제목 `(광고)` · 수신 거부 링크 포함. 관리자 시험은 usb.kr/0/digest (?send=1 이면 실제 발송).

- 12월 8일 작업 기록:
  - 건강(mogun.kr)과 효도(mohh.kr) 정식 연결(mohh.co.kr 포함) · usb.new 통계와 발행기 주소 반영 · 문의 메일은 아직 help@zakgong.com
  - 쿠팡 이동 안내 페이지(src/go.js): 사이트 제목 줄과 두근두근 효과 · 북마크 주소 `/코드b`(안내 없이 바로 이동) · 공유 주소 `/코드s`(안내 페이지만 보이고 자동 이동 없음 · 미리보기 og 태그 · 로봇에게도 제공) · `?bm=1` 은 북마크 저장 안내 화면
  - 상품 카드(public/app.js): 즐겨찾기 ♡ 와 공유 버튼이 가격 위 한 줄에 있다 · 즐겨찾기는 아이디를 정하면 서버 KV `fav:아이디`(src/fav.js)에 최대 10개 6일 보관 · 공유 주소 `/f/아이디` 에 미리보기 · 상품 정보 페이지에는 카카오톡 링크복사 밴드 공유 버튼(단축 주소 s)
  - Coverr 는 무료 한도(시간당 50회)를 넘겨 403 이었다 → scripts/live-banner.mjs 가 실행당 25회로 제한하고 403 이면 그 실행에서 끄도록 고침. 다음 정기 실행에서 Coverr 영상이 생기는지 확인할 것
  - 건강과 효도 상품 수는 쿠팡 API 시간당 10회 제한 때문에 평균(약 500)까지 며칠 걸린다

## 다음에 할 만한 일
- 사이트별 수익(subId)이 쌓이면 돈 되는 사이트에 집중
- 고가 상품 비교 페이지 확대 (12월 3일 검색어별 `@h` 추가함 · 다음은 고가 브랜드 비교 쌍은 12월 5일 확대함)
- 가격 내림 이메일 알림(개인정보 동의와 발송 서비스가 필요해서 보류)
- 수수료 높은 다른 제휴(링크프라이스 텐핑 알리) 검토

## 환경 메모
- 이 클라우드 세션의 프록시 허용 목록에 사이트 도메인과 api.cloudflare.com 이 있다. 환경 변수 `CLOUDFLARE_API_TOKEN` 으로 D1 조회가 된다(존 DNS 와 라우트 권한은 없음).
- GitHub GraphQL 은 막혀 있어 `gh api` REST 를 쓴다. 워크플로 실행은 `gh api repos/my0z/vutykr/actions/workflows/<파일>/dispatches -f ref=main`.

## 12월 9일 작업 기록
- 메인 한 줄 알림(상단 팝업) 추가: src/feed.js D1 feed 표 (30일 보관). 관리자 페이지(/0)에 즐겨찾기와 공유 내역 표 추가.
- 네이버 소유확인 태그 mogun mohyo 적용. 서치콘솔과 서치어드바이저 사이트맵 제출 완료.
- 애드센스 게시자 ID ca-pub-2288471568694039 모든 사이트 적용 (sites/index.js ADS.adsense). 심사 요청 완료. 결과 대기.
- 카카오 애드핏은 인증코드가 있어야 가입 가능해 제휴 문의 필요.
- 가이드 보강: noridong moban mogun mohyo 분야마다 3단락씩 추가 (sites/guides/*-more.js).
- 최근 본 상품(홈 섹션 localStorage rv)과 즐겨찾기 가격 변동 배지(담을 때 가격 pr 저장) 및 가격 내림 알림 토스트 추가.
- 새 사이트 존살(mohon) 추가: 1인가구 살림 중심에 주방 분야를 섞은 10개 분야. 임시 주소 mohon.zakgong.com (정식 도메인 정하면 domains host redirects 와 wrangler routes 교체).
- mohon 사이트 이름을 존살로 바꿈 (제목: 존이 추천하는 살림템 리스트). 도메인 zonsal.kr 과 zonsal.co.kr 은 Cloudflare 존 추가 후 domains host redirects 와 wrangler routes 교체 예정.

## 12월 9일 존살 도메인 전환
- 대표 zonsal.com (활성). zonsal.kr 과 zonsal.co.kr 도 활성 및 라우트 추가 완료.

## 12월 9일 사이트별 디자인
- sites/skins.js 에 사이트마다 다른 글꼴과 모서리와 테두리와 머리글 배치를 모아 둠. sites/index.js 가 theme.skin 으로 붙이고 src/shell.js 의 themeCss 가 맨 앞 @import 를 분리해 출력. 새 사이트는 skins 에 항목을 추가하면 됨. 캐시 키 v=115.
- 존살은 존이 캐릭터와 쾌활발랄 디자인 쁘띠.끄는 청순 소녀 캐릭터와 청아한 디자인 (skins.js 의 ZONI 와 PETTI). 캐시 키 v=115.
- 존살 표시 이름을 존이 추천하는 살림템으로 바꾸고 존과 살 글자를 크게 강조 (markChars 와 NAME_HTML). 나머지 9개 사이트에도 캐릭터 추가 (skins.js 의 mascot). 캐시 키 v=115.
- 존살 마스코트와 로고를 실사 느낌 인형 사진으로 교체 (public/zonsal/zoni.png 와 zoni-logo.png 는 Workers AI 로 만든 뒤 배경 제거). 분야 아이콘 사진은 되돌림. 캐시 키 v=118.
- 모든 사이트의 캐릭터를 실사 인물 사진으로 교체해 로고 옆에 동그랗게 배치 (public/people/<사이트>.jpg 는 Workers AI 로 만든 한국인 인물 사진, 스킨 마지막에서 .head .logo::after 로 붙임). 바닥에 떠 있던 캐릭터는 제거. 캐시 키 v=118.
- 로고 옆 인물을 동그라미에서 인물 윤곽을 딴 컷아웃으로 교체 (public/people/<사이트>.webp 는 배경 제거 후 흰 안쪽 테두리와 사이트색 바깥 테두리를 입힘). 크기 약 2배 (108x112) 아래쪽은 마스크 그라데이션으로 투명 처리 캐시 키 v=119.
- 존살 로고의 집 아이콘을 Workers AI 로 만든 3D 장난감 집 이미지로 교체 (배경 제거 후 96px webp 를 로고 SVG 안에 data URI 로 넣어 탭 아이콘에도 쓰임, public/zonsal/house.webp 는 원본). 캐시 키 v=120.
- 존살만 로고 옆 배치를 바꿈: 인물은 글자 앞(왼쪽) 집 아이콘은 글자 뒤(오른쪽)에 2배 크기 (헤더의 .mk 는 숨기고 ::before 와 ::after 로 그림). 캐시 키 v=121.
- 모든 사이트 로고 배치를 바꿈: 인물은 글자 앞(왼쪽) 아이콘(.mk)은 글자 뒤(오른쪽)에 2배 크기. 헤더 로고를 inline-flex 로 하고 이름을 <i class="nm"> 으로 감쌈 (public/index.html) 존살 전용 ::after 집 그림은 없앰. 캐시 키 v=122.
- 로고 옆 인물을 50% 키움 (162x168 모바일 105x114) 위쪽이 잘리지 않게 헤더 위에 맞추고 아래로 내려 겹치게 함 (align-self:flex-start 와 음수 아래 여백 그리고 .logo z-index). 캐시 키 v=123.
- 노리동에 키덜트취미 분야 추가 (classify 맨 앞 규칙 + cats + 가이드 + product-en). 건담 프라모델 성인 레고 다이캐스트 대형 퍼즐. 캐시 키 v=124.
- 새 사이트 혼수담(honsu) 추가: 신혼 혼수 10개 분야(신혼가전 주방조리 식기홈세트 침구커튼 거실조명 욕실수건 청소세탁 수납정리 집들이선물 웨딩소품). 임시 주소 honsu.zakgong.com (정식 도메인 정하면 sites/honsu.js 의 domains host 와 wrangler routes 교체). 스킨은 명조체와 이중선이고 인물은 public/people/honsu.webp. 남은 일: 가이드 외 배너 상품 채우기(평균까지) usb.kr 통계 목록과 usb.new 에 honsu 추가. 캐시 키 v=125.
- 혼수담 정식 도메인은 vutyhon (vutyhon.com 연결 완료 · vutyhon.kr 과 vutyhon.co.kr 은 Cloudflare 존이 활성화되면 wrangler routes 에 추가 — 지금은 redirects 목록에만 있음). honsu.zakgong.com 은 vutyhon.com 으로 옮겨 줌. 캐시 키 v=126.
- 혼수담 인물을 AI 생성 사진 대신 Pixabay 무료 사진(번호 5991381 한복 입은 한국 여성)에서 누끼를 따서 윤곽선을 입힌 것으로 교체 (public/people/honsu.webp). 후보를 받던 임시 워크플로는 지움. 캐시 키 v=127.
- 혼수담 인물을 20대 드레스 차림(Pixabay 번호 10320402 웨딩드레스)으로 교체. 캐시 키 v=128.
- vutyhon.kr 연결 (routes 추가). vutyhon.co.kr 은 존이 활성화되면 routes 에 추가.
- vutyhon.co.kr 연결 완료 (routes 추가). 혼수담의 정식 도메인 세 개가 모두 연결됨.
- 혼수담의 사이트 이름을 뷰티 혼 으로 바꿈 (vutyhon 도메인에서 따옴. id 는 honsu 그대로). 캐시 키 v=129.
- 쁘띠.끄(vuty)와 뷰티 혼(honsu)은 서로의 배너를 70% 확률로 보여 줌: sites/index.js 의 partner 설정과 src/shell.js 의 PARTNER_* 값과 public/index.html 의 promoShow (확률은 site.partnerRate 로 바꿈). 캐시 키 v=130.
- 뷰티 혼(honsu)을 웨딩 중심으로 개편: 분야 10개를 신부뷰티 헤어액세서리 웨딩슈즈 웨딩이너 한복예단 청첩답례 웨딩소품 신혼여행 신혼가전 신혼침구식기 로 교체 (sites/honsu.js 와 guides/honsu.js 와 product-en 과 stock-banner QMAP 과 live-banner 모두 맞춤). 예전 분야로 저장된 상품은 고아가 되고 새 분야는 크론이 채움. 캐시 v=132
- 메일 구독 띠 색을 사이트 대표색(theme.light.p1)에 맞춤: src/index.js 의 subCss 가 sub.js 앞에 style 을 붙임. 캐시 v=133
- 상품 갱신 정렬 수정: 36시간 넘게 갱신 안 된 사이트를 먼저 처리 (src/index.js scheduled). 새 사이트가 모자라서 매시간 두 자리를 독차지하면 기존 8곳이 4일 넘게 밀렸음
- 주간 리포트에 한국 클릭 열 추가 (해외 직접 접속 클릭을 걸러 보려고). 쿠팡 집계의 subId 가 비어 사이트별 수익 구분이 안 됨: 파트너스 사이트에서 채널 ID 등록이 필요해 보임(확인 필요)
- 오늘의 투표 추가(사이트마다 질문 7개가 하루에 하나씩 돌아감): sites/polls.js 에 질문 src/community.js 의 /api/poll 와 public/app.js 의 loadPoll 와 style.css 의 .poll. 한 사람(IP+UA 해시)이 하루 한 번 투표하고 투표하면 결과가 보임. 가짜 숫자는 넣지 않음. 캐시 v=134
- 하단 쿠팡 파트너스 문구(footer .disc) 삭제: 상단 feebar 한 곳만 남김 (법적고지 페이지와 /go 안내에는 그대로 있음). 캐시 v=135
- 2026-12-13 인물 실사진 교체 시작: pemily seareal 는 Pixabay 사진 누끼로 교체 (v=136). 나머지 9곳은 Pexels 키 429 로 후보 수집 실패와 Pixabay 에 한국인 사진 부족으로 AI 인물 유지
- 2026-12-13 인물 실사진 교체 2차: vuty bebepong mohyo 도 Pixabay 사진 누끼로 교체 (v=137). 누적 5/11. 남은 bodcar zakgong noridong moban mogun mohon 은 Pixabay 에 한국인 일반 인물 사진이 없어 AI 인물 유지
- 규칙(사용자 지시 2026-12-13): 사용자에게 어디에 무엇을 넣으라고 안내할 때는 항목마다 복사 버튼을 같이 낸다 (Artifact 페이지로 복사 버튼 제공).
- 2026-12-13 인물 실사진 교체 완료 11/11: bodcar zakgong mogun moban mohon noridong 은 Unsplash 사진 누끼로 교체 (v=138). 임시 person-cand 스크립트와 워크플로 삭제. 후보 브랜치 person-cand person-cand2 3 5 6 7 은 사용자가 수동 삭제
- 2026-12-13 사용자 요청: mogun 은 운동하는 중년(조깅) 사진 zakgong 은 작업하는 사람 seareal 은 바다 사진(원형)으로 교체 (v=139). seareal 은 sites/skins.js 에서 마스크를 꺼서 원이 잘리지 않게 한다. 임시 person-cand 파일 삭제. 남은 후보 브랜치 person-cand8 9 10 은 사용자가 삭제
- 2026-12-13 seareal 바다 사진은 원형을 없애고 네 변 모두 가장자리로 갈수록 투명해지는 사각 사진으로 변경 (v=140). skins.js 에서 마스크와 그림자 필터를 끈다
- 2026-12-13 seareal 바다 사진은 좌우 투명 처리를 빼고 위아래만 투명 그라데이션 (v=141)
- 2026-12-13 seareal 바다 사진 확대 + 왼쪽은 창 밖으로 넘김 + 아래와 글자쪽(오른쪽)만 투명 그라데이션 (v=142). sites/skins.js seareal 줄
- 2026-12-13 seareal 바다 사진은 처음의 원형(흰색과 파란 이중 테두리)으로 되돌림 (v=143)
- 2026-12-13 seareal 바다 원형 사진만 1.5배 확대 (transform scale 1.5 origin 40% 100% 라 레이아웃 간격은 그대로) (v=144)
- 2026-12-13 seareal 확대한 사진이 글자(SEAREAL) 앞글자를 가려서 글자를 사진 위로 올림 (z-index 2) (v=145)
- 2026-12-13 seareal: 로고 글자 1.5배와 이중 테두리(안쪽 흰색 바깥 파랑) 윗줄(topbar) 문구를 오른쪽으로 (v=146)
- 2026-12-13 seareal 바다 사진 일렁이는 효과: public/app.js 가 seareal.kr 에서만 SVG feTurbulence+feDisplacementMap 필터(#searip)를 넣고 skins.js 가 ::before 에 적용 (v=147)
- 2026-12-13 seareal 일렁임 방식 변경: SVG 필터를 빼고 public/people/seareal.webp 를 24프레임 애니메이션으로 만들어 원형 테두리는 고정하고 사진 속 파란 바다만 일렁임 (108KB) (v=148)
- 2026-12-13 seareal 에서 쓰던 인물 1.5배 확대와 로고 글자 1.5배 이중 테두리와 윗줄 문구 오른쪽 이동을 12개 사이트 모두에 적용 (일렁임은 seareal 만) 모바일 글자는 1.3배 (v=149)
- 인물 사진 고화질화: Unsplash regular 1080 과 Pixabay large 1280 원본으로 다시 컷아웃 (높이 576px, seareal 은 440px 24프레임 애니 webp). Unsplash 사진은 download_location 호출 완료. v=150. 임시 브랜치 person-hi 도 사용자가 지워야 함
- 모바일 로고 글자 1.1배 moban 은 1.15배로 줄여 수다방 아이콘과 검색창 줄바꿈 해결 v=151
- moban 데스크톱 헤더를 한 줄 가로 배치로 변경 v=152
- noridong 분야 반려로봇 추가 (분류 규칙 맨 앞 + cats 첫 항목 + 추천검색어 앞 2개) v=153. 상품은 다음 갱신 때 담김
- 혼수담 인물도 Pixabay 10320402 원본 고화질로 다시 컷아웃 (높이 576) v=154. 임시 브랜치 person-hi2 도 사용자가 지워야 함. 인물 12장 모두 고화질
- 노리동 인물을 Unsplash YxevSjLyWeo (장난감 로봇을 든 소녀)로 교체 고화질 576px v=155. 임시 브랜치 person-cand11 person-hi3 도 사용자가 지워야 함
- 인물 12장을 높이 960px(seareal 600px)로 다시 생성 v=156
- 상품보기 버튼 두 곳 (슬라이드와 추천상품 카드) 제거. 카드 전체가 링크라 클릭은 그대로 v=157
- 상품 카드의 상품보기 버튼(.bt)도 제거 v=158
- mogun 인물을 Unsplash D4Of2Au_Kso (웃는 중년 남성 운동복)로 교체 960px v=159. 임시 브랜치 person-cand12 person-hi4 도 사용자가 지워야 함. 노리동 반려로봇 8개 담김 확인. 얇은 분야(zonsal 욕실용품 1 vutyhon 집들이선물 1 mohh 혈압혈당 4)는 매시 갱신으로 채워짐
- mogun 분야 3개 추가 (밀크씨슬 마그네슘미네랄 건강즙차) 상품 121개를 늘리려는 것 v=160. 배너 검색어 낱말 하나 규칙도 반영(stock-banner QMAP)
- 실시간 배너는 움직이는 영상 위주로 바꿈(사용자 요청): live-banners 정기 실행 기본값을 사진 0장 영상 12개로 올림 (2026-12-13)
- 사용자 규칙: 배너는 될 수 있으면 영상(움직이는 배너)으로 만든다. 사진 배너는 영상을 못 찾을 때만 쓴다 (2026-12-13)
- 홈 첫 화면 순서: 실시간 BEST 랭킹(지금 인기 상품)을 히어로와 타일 바로 아래 맨 앞으로 올림 (사용자 요청 0번 자리) v=161
- 히어로 슬라이드를 무작위에서 인기순 상위 4개 고정으로 변경 (서버 미리받기 src/seo.js HERO_JS 도 맨 앞 상품). BEST 랭킹과 같은 순위. v=162
- 주의: public/app.js 를 고치면 public/index.html 의 app.js?v=N 도 올린다 (브라우저가 app.js 를 하루 캐시해서 안 올리면 옛 화면이 보임). 지금 v=48 · 캐시 키 v=163
- 쿠팡 subId 를 사이트 id 가 아니라 도메인(vuty.kr 등)으로 보냄: 채널을 도메인으로 등록해서 id 와 안 맞아 보고서 subId 가 빈칸이었음. src/engine.js subOf/reSub: 새 API 호출은 도메인을 보내고 이미 저장된 링크는 이동할 때 subid 값을 도메인으로 바꿈. deeplink 캐시 키도 바꿈. 12월 14일 이후 집계에서 subId 가 채워지는지 확인할 것 (2026-12-13)
- 수익 분석(12월 15일): 최근 30일 수수료의 약 87퍼센트가 가전디지털(고가) 주문이고 주문 20건 중 18건은 우리 상품 목록에 없는 상품(쿠팡 쿠키 24시간 때문에 클릭 뒤 다른 상품을 사도 인정됨). 그래서 클릭 수가 핵심. 홈에서 프리미엄 인기템(10만원 이상)을 BEST 랭킹 바로 아래로 올림 (app.js v=49 · 캐시 v=165)
- live-banners 입력 기본값 count 를 1 에서 0 으로 (외부에서 dispatch 로 돌릴 때 입력 기본값이 우선해서 사진이 계속 1장씩 만들어졌음). 영상은 Pexels 와 Coverr 요청 한도(429)와 관련 영상 부족으로 실행당 몇 개만 만들어짐 (2026-12-15)
- 영상 검색어 넓히기: scripts/live-banner.mjs widen() 이 영상 검색에서 첫 바퀴는 원래 검색어 둘째 바퀴는 두 단어 셋째 바퀴는 한 단어로 줄여 맞는 영상을 더 찾음 (유료 플랜 안 씀 · 2026-12-15)
- 영상 검색어 넓히기 보정: 한 단어로 줄이면 엉뚱한 영상(맥주 바 연꽃잎)이 나와서 두 단어 이상일 때만 줄이고 한 단어 단계는 없앰. 12월 15일 시험 실행에서 만든 영상 중 어울리지 않는 것이 몇 개 있음(사용자 확인 뒤 삭제)
- 구매 가이드 4편 추가: mogun 밀크씨슬 마그네슘미네랄 건강즙차 와 noridong 반려로봇 (sites/guides/*.js 본문과 *-more.js 세 단락). 이제 모든 분야에 가이드가 있음 (2026-12-15)
- 2026-12-16 로고 옆 인물을 사이트마다 5장씩 더 만들어 방문할 때마다 무작위로 보여 줌 (public/people/<사이트>-1..5.webp 는 Workers AI 로 만든 한국인 사진을 mediapipe 로 누끼 따고 사이트색 테두리를 입힘. seareal 은 제주 바다 원형 5장). public/index.html 인라인 스크립트가 0~5 중 무작위로 --pp 변수를 정하고 sites/skins.js 가 background:var(--pp,기본) 로 씀. 새 인물을 추가하려면 같은 이름 규칙으로 올리고 index.html 의 16 (사이트별 예외는 pemily 14 zakgong 15) 을 개수+1 로. 사이트당 15장으로 확장 (v=171). 캐시 키 v=170
- 2026-12-16 고가 상품 비교 페이지 /premium 추가 (src/seo.js buildPremium: 10만원 이상 상품을 비싼 순 표와 인기 순위와 분야별 고가 목록과 FAQ. 10만원 이상이 6개 미만인 사이트는 가격 높은 상위 30개로 대체). 홈 SSR 본문 nav 사이트맵에 링크 SPA 프리미엄 섹션 링크도 /premium 으로. app.js v=50 캐시 키 v=172
- 2026-12-16 SSR 전용 페이지(/premium /deals /log /t/..)가 사람 브라우저에서 홈으로 덮어써지던 문제 수정 (public/app.js route 정규식에 추가) app.js v=51 캐시 키 v=173. 새 SSR 전용 경로를 만들면 이 정규식에도 넣을 것
- 2026-12-16 bodcar 베스트 상품이 분야 목록에 없는 '차량용품' 으로 담겨 상품 페이지 30개가 404 였던 것을 best 에 classify:true 로 고침 (못 나눈 상품은 뺌). 새 best 항목은 cat 대신 classify 를 쓰거나 cat 이 sites/*.js cats 에 있는지 확인

- 2026-12-16 사진 배너 보충: mogun moban mohyo 가 사진을 거의 못 찾아(검색어가 알약 정제 단백질 같은 차단 낱말에 걸림) product-en.mjs 에 음식과 일상 물건 검색어를 추가하고 live-banner.mjs 는 ONLY 지정 때 검색 바퀴를 6으로 늘림. 각 12장 생성. 결과 mogun 11→23 mohyo 36→48 moban 새 12장 추가(색인 합계는 25 로 같아 오래된 것이 정리된 것으로 보임). ONLY 실행은 동시에 둘 이상 걸면 대기 하나만 남고 나머지는 취소됨(하나씩 걸 것).

- 2026-12-16 점검 실패 수정: 사이트 설정에 없는 분야 상품(bodcar 차량용품 30개와 honsu 옛 분야)이 목록과 사이트맵에 남아 상세 404 가 나던 문제를 engine.js getProducts 와 seo.js load 에서 거름(즉시 반영). health-check.sh 는 배너 평균을 배너 있는 사이트 수로 나누고 영상 비율 부족은 참고(~~)로만 표시. mohyo 혈압혈당 과 honsu 웨딩이너 는 검색어와 분류 규칙을 넓힘(다음 갱신 때 채워짐: 4와 2에서 확인).

- 2026-12-16 쿠팡 subId 시험(사용자 승인 · 통합관리 세션 요청): moban 만 subId 를 `mobankr`(점 없음)로 보냄(sites/moban.js 의 subId → engine.js subOf). 12월 18일 이후 쿠팡 집계에서 moban 분만 subId 가 잡히는지 확인. 잡히면 점 때문 안 잡히면 채널 등록 문제. 시험이 끝나면 sites/moban.js 의 subId 줄을 되돌린다. 또 revenue.js 가 같은 날 클릭 주문 상세를 하나로 덮어쓰던 문제를 고침(상세 행에 번호를 붙이고 수집 기간의 옛 행을 지운 뒤 다시 쌓음 · 400개씩 나눠 쓰기). 다음 수집(20시간 뒤 이내)부터 반영.

- 2026-12-17 가격대별 인기 상품 페이지: `/under/30000` `/under/50000` `/under/100000` (src/seo.js buildUnder · UNDER 배열). 상품 6개 이상일 때만 생성 · 홈 SSR 본문과 사이트맵에 링크 · app.js SSR 전용 경로에 추가(app.js?v=52) · 캐시 키 v=175. 12개 사이트 모두 200 확인. 주문이 3~15만원대 가전에서 나와서 선물 검색 의도에 맞춘 롱테일 페이지.

- 2026-12-17 `/gadgets` 가전 디지털 인기 상품 페이지 추가(seo.js buildGroup 으로 /under 와 공통화 · GADGET 정규식 · 해당 상품 6개 이상인 사이트만 생성 · 홈 링크와 사이트맵 포함 · app.js?v=53 · 캐시 키 v=176). 생성: bodcar zakgong pemily bbping mohh zonsal vutyhon. 404(상품 부족): vuty seareal noridong moban mogun.
- 2026-12-27 사이트별 블로그(`/blog` `/blog/<slug>`): 직접 쓴 정보 글을 `sites/blog/<사이트>.js` 에 두고 `sites/index.js` 가 `SITE.blog` 로 붙인다. 글 형식 `{slug date cat title lead sections check}` (`cat` 은 그 사이트의 분야 이름 · 글 아래에 그 분야 인기 상품이 붙는다). 사이트맵과 llms.txt 와 SSR 내비와 푸터에 연결 · 캐시 키 v=177 · app.js v=54 (SSR 전용 경로 정규식에 blog 추가). 현재 12개 사이트 각 6편 총 72편 (3일마다 예약 작업이 사이트당 1편씩 추가) (글에는 쉼표와 효능 표현을 쓰지 않는다). 새 글은 파일에 객체만 더하면 된다.
- 2026-12-27 숏폼 페이지: 사이트마다 하위 주소(studio.vuty.kr garage.bodcar.com harbor.seareal.kr works.zakgong.com lab.pemily.kr nest.bbping.kr play.noridong.com table.moban.kr care.mogun.kr with.mohh.kr home.zonsal.com bride.vutyhon.com)에 분야별 세로 영상(720x1280 8초)과 그 분야 인기 상품 실시간 가격을 보여 준다. 목적은 남의 홈페이지 제작 판매가 아니라 우리 쿠팡 수익을 올리는 것(사용자 정정). 영상은 scripts/shorts.mjs 가 Pexels 에서 분야별 영어 이름으로 찾아 만들어 KV 기본 저장소에 올린다(shorts:vid:<id> · shorts:index · shorts:block). 워크플로 shorts.yml 이 매시간 사이트당 2개 · 사이트당 30개를 넘으면 오래된 것부터 지움 · 지울 영상은 입력 remove 에 번호를 적는다. 목록 확인은 /api/shorts. Pexels 무료 한도(시간당 200회)를 live-banners 와 나눠 쓰므로 MAX_REQ 로 제한함. 어울리지 않는 영상(예: 속옷에 얼룩) 주의: 낱말 거르기 ART 정규식을 넓혀 가며 쓴다. 캐시 키 v=179.
- 2026-12-27 사용자 지시: 광고배너 만들기는 잠시 멈추고 상품 영상(숏폼)에 집중. 워크플로 live-banners banners stock-banners 를 GitHub 에서 비활성화함(다시 켜려면 `gh api -X PUT repos/my0z/vutykr/actions/workflows/<이름>.yml/enable`). 이미 만든 배너는 그대로 보임.

## 12월 28일 비용 절감 기록
청구서 기준 약 11달러 중 대부분이 아래 네 가지였다. 로그나 KV나 숏폼 저장은 비용이 아니었다.
- AI Search 인제스트 6.75달러: 대시보드의 Search for Agents 기능이 moban.kr 전체를 매일 색인했다. 사용자가 인스턴스를 삭제했다. 12개 사이트 robots.txt 에 Cloudflare-AI-Search 차단을 넣어 다시 켜져도 읽지 못하게 했다 (src/seo.js robots 와 스튜디오 robots).
- Workers AI 2.31달러: usb.new 저장소 src/index.js 의 judgeKeyword 가 검색마다 AI 를 불렀다. 하루 30번 상한(환경변수 JUDGE_DAILY)과 봇 제외를 넣었다.
- 이미지 변환 1.50달러: vutykr src/engine.js 의 IMAGES 변환과 usb.kr proxyImage 의 cf image 옵션을 모두 제거해 쿠팡 원본을 그대로 낸다. 되살리지 말 것. 사이트 12곳이 각자 월 4000장을 세어 무료 5000장을 넘었다.
- Workers CPU 0.46달러: 페이지 엣지 캐시 재생성 주기를 5분에서 1시간으로 늘렸다 (src/seo.js age 3600000). 추적 로그 표본 0.01.
- dou 저장소(비공개) deploy.yml 은 src 와 wrangler.toml 이 바뀔 때만 돈다.
다음 달 청구서에서 AI Search 와 Images Transformed 가 0달러인지 확인한다. AI Search 화면에 새 search-for-agents 인스턴스가 생기면 즉시 삭제한다.

## 12월 28일 숏폼 기록
- scripts/shorts.mjs 는 Pexels 우선 Pixabay 보조이고 원본 영상을 3번까지 다른 문구로 재사용한다. vuty 속옷 분야는 제외한다.
- GitHub 예약 실행이 거의 안 돌아서 이 세션에 묶은 예약 작업이 3시간마다 shorts.yml 을 per_site 6 으로 dispatch 한다. 새 세션에서는 저장소 접근이 없어 실패하니 같은 방식으로 다시 묶어야 한다.
- 상품 태그: src/seo.js tagsOf 가 상품마다 관련 태그를 만들어 본문과 JSON-LD keywords 에 넣는다.
- vuty classify 규칙(선케어 클렌징 메이크업 바디헤어 스킨케어)을 추가해 엉뚱한 상품을 걸러낸다.
- 홈 첫 화면에 숏폼 띠가 있고 스튜디오 서브도메인 영상 아래에 쿠팡 링크 버튼이 있다.

## 12월 28일 scsi.kr 이전 (코드는 my0z/usb.new 저장소)
- 옛 iwinv PHP 호스팅의 scsi.kr 을 usb.new 워커(이름 new)가 낸다. 정적 사본은 public/scsi/ 에 글 109개와 youngstoryzero 9개와 robots.txt 와 sitemap.xml 이 있다. 조회수는 정적 사본이라 멈춘다.
- 외부 링크 이동 glr번호lk 는 src/lib/scsi-lk.js 목록으로 302 이동한다.
- 연결된 이름: scsi.kr www.scsi.kr go.scsi.kr ex.scsi.kr 은 워커 커스텀 도메인이다. go.scsi.kr 은 usb.kr 로 301 이동한다.
- zeroworker.scsi.kr 은 워커가 아니라 블로거의 맞춤 도메인이다 (Cloudflare DNS 전용 CNAME zeroworker 를 ghs.google.com 으로). 옛 zeroworkernim 은 삭제했고 사본 메인의 링크도 모두 zeroworker 로 바꿨다. 블로거의 HTTPS 인증서가 나오면 HTTPS 리디렉션을 켠다.
- cdn.*.scsi.kr 이미지는 image-proxy 워커가 jsDelivr 의 my0z/fast@run 에서 받아 낸다. 와일드카드 경로 *.scsi.kr/* 가 이 도메인보다 먼저 받으므로 usb.new 워커 안에도 같은 동작이 들어 있다 (src/index.js 의 cdn 정규식). 이 부분을 지우면 이미지가 scsi.kr 로 이동해 깨진다.
- 없는 서브도메인은 scsi.kr 로 302 이동한다. 와일드카드 *.scsi.kr 레코드는 프록시 켜기와 주소 192.0.2.1 이다.
- 구독 입력칸은 일단 숨겼다 (src/index.js 의 SCSI_SUB 를 true 로 하면 켜진다).
- 남은 일: 배포용 API 토큰에 scsi.kr 영역의 Workers 경로 편집 권한을 추가한다 (지금 usb.new 배포가 경로 동기화에서 빨간색으로 끝나지만 코드는 올라간다). 권한이 생기면 wrangler.jsonc 에 { "pattern": "*.scsi.kr/*", "zone_name": "scsi.kr" } 를 넣는다. 그 뒤 iwinv 를 백업하고 해지하며 해지할 때 와일드카드 옛 A 레코드가 남아 있지 않은지 본다.

## 12월 28일 scsi.kr 운영 기능 (코드는 my0z/usb.new)
- 새 글: scsi.kr/write (관리자 키 쿠키 pk) 에서 유튜브 주소를 한 줄에 하나씩 최대 20개 넣고 하루 공개 개수를 정하면 예약 공개된다. 글 번호는 glr 200부터 youngstoryzero 100부터. D1 표 scsi_posts. 글 틀은 public/scsi/_post.tpl 이고 src/lib/scsi-posts.js 가 그린다. 공개 시각 전에는 목록과 사이트맵과 글 주소에서 숨는다.
- 자동 채우기: 워커 비밀값 YT_API_KEY (유튜브 Data API v3 키) 가 있어야 켜진다. 사용자가 키 만들기가 어렵다며 일단 보류했다. 키가 들어가면 매일 01시 UTC 에 3개를 예약 공개한다. 선택 변수 AUTO_PER_DAY AUTO_TOPICS AUTO_BOARD.
- 글 아래 쿠팡 파트너스 버튼: src/lib/scsi-shop.js (제목 규칙으로 상품 3개). 눌림은 scsi.kr/shop?q= 가 딥링크로 보낸다. 옛 글은 머리말(canonical og 영상 구조화 정보)도 보정한다.
- 맨 아래 방문자 수: 옛 누적 228316 에서 이어 D1 표 scsi_visits 로 센다 (src/lib/scsi-visits.js). 사람의 글 열람만 센다.
- 소개와 개인정보처리방침과 ads.txt 가 있다. 애드센스 코드는 사본에 원래 있었다.
- 함정 하나: public/_headers 가 /scsi/* 에 noindex 를 붙여 usb.kr/scsi/ 시험 사본을 숨긴다. 본 도메인 scsi.kr 에서는 워커가 이 헤더를 지운다 (src/index.js serveScsi). 지우는 코드를 빼면 구글이 scsi.kr 전체를 색인하지 않는다.
- 함정 둘: scsi.kr 영역에 보안 규칙 block country (한국 외 차단) 가 있다. 구글봇이 미국에서 오므로 not cf.client.bot 조건을 붙였다. 서치 콘솔 실시간 URL 테스트와 사이트맵 제출 (https://scsi.kr/sitemap.xml 성공 119개) 로 확인했다. 샌드박스는 미국이라 scsi.kr 이 계속 403 이므로 화면 확인은 사용자 폰으로 한다.

## 12월 29일 배너와 숏폼을 Oracle VM 으로 이전 (2026-12-29 05:36 KST)
- 이유: 이번 달 Actions 사용량 대부분이 live-banners(매시간 약 18분)였다. 공개 저장소라 무료지만 약관의 과도한 사용에 걸릴 수 있어 옮겼다.
- 설치: VM 에서 `scripts/vm/setup.sh` 를 한 번 실행한다. 키는 `~/.vutykr-media.env` · 로그는 `~/vutykr-media.log` · 실행 전마다 main 을 받는다.
- 주기: 배너 매시 5분(사진 1 영상 3) · 숏폼 3시간마다 34분(사이트당 6개). 사용자 지시로 배너를 다시 켰다.
- GitHub 의 live-banners 와 shorts 는 수동 실행만 남겼다. 워커 kickGithub 과 health-check 도 배너 작업을 더 깨우지 않는다.
- 2026-12-29 06:04 VM 설치를 마쳤고 3시간마다 shorts.yml 을 부르던 Claude 예약 작업을 껐다. 이제 VM cron 만 만든다.
- VM 디스크는 45GB 이고 이날 꽉 찼다. usb.new 백업과 scripts/backup-kv.mjs 에서 배너와 숏폼 파일을 뺐다.

## 12월 29일 숏폼 효과 재기 (2026-12-29 06:58 KST)
- 숏폼에서 온 방문과 쿠팡 클릭은 D1 hits 의 `src='shorts'` 로 남는다(숏폼 하위 주소 방문 · 거기서 누른 상품과 분야 페이지 · 숏폼 하위 주소나 홈 숏폼 띠에서 이어진 쿠팡 클릭 · 홈 띠를 누른 것 자체는 화면 안 이동이라 방문으로 남지 않는다). 주소의 `s=sh` 가 표시다.
- 주간 리포트에 사이트별 숏폼 방문과 클릭이 나온다. 2주쯤 모은 뒤(1월 12일 이후) 숏폼을 계속할지 정한다. 그때까지 주기를 늘리지 않는다.
- bodcar 의 '사람 방문'은 대부분 자동 접속으로 보인다(같은 통신망 PC Chrome 이 주소를 바꿔 가며 홈만 반복 · 해외 검색엔진 유입 표시). 숫자를 그대로 믿지 않는다.

## 12월 29일 scsi.kr 단계 규칙 (사용자 지시)
- 새 기능은 먼저 ex.scsi.kr 에만 적용한다. 사용자가 확인하고 "메인에 적용" 이라고 하면 scsi.kr 에 적용한다.
- 구현: my0z/usb.new 의 `src/lib/scsi-flags.js` 의 `LIVE` 집합과 `feature(이름 staging)`. 새 기능은 `feature()` 로 감싸고 LIVE 에 넣지 않은 채 푸시한다. 승인되면 이름을 LIVE 에 넣고 푸시한다.
- ex.scsi.kr 은 검색에서 숨김(noindex)이고 방문 통계에 세지 않는다. 지금 LIVE 에는 shop(옛 글 머리말 보정 · 쿠팡 연결 · 다음 영상 카드)만 있다.
- 12월 29일 추가분: scsi.kr/0 통계 화면(방문 전 주소 · 유입 · 기기 · 시간대 등 scsi_dim 표), usb.kr/0 통합 통계의 scsi.kr 패널, 12개 사이트 /0 암호 입력창(analytics.js login), 카운터 1시간 중복 제외.
- 2027-01-02 스레드 상품 글: 본문에도 상품 이미지를 붙인다 (링크 없는 이미지 · 사용자 요청). 댓글은 그대로 (쿠팡 파트너스 고지 + 링크 3번 + 이미지). scripts/threads-post.mjs 의 본문 post() 에 image 를 넘긴다 (guide 모드는 image 가 빈 값이라 그대로).

## 2027-01-02 블로그와 백업 (사용자 지시)
- 블로그 글이 성의 없다는 지적: 소제목 6개 이상과 본문 1500자 이상으로 쓰고 사진과 영상을 붙인다. 본보기는 vuty 의 winter-knit-care-guide. 2027-01-02 에 84편 모두 이 기준으로 다시 썼다.
- 사진과 영상: VM 배너 작업이 scripts/blog-media.mjs 를 불러 KV(blogm:*)에 채운다. 새 글은 sites/blog-media-queries.json 에 "사이트/slug": "영어 검색어" 를 더한다. 어울리지 않는 것은 sites/blog-media-block.json 에 번호를 적는다. 목록은 /api/blogm · 파일은 /blogm/<번호>.jpg|mp4.
- GitHub Actions 는 되도록 쓰지 않는다 (작업은 VM 에서).
- VM 에서는 백업하지 않는다. scripts/vm/run.sh 가 usb.new backup.js cron 줄을 지운다. Actions 의 KV 백업(maintenance.yml)은 계속 한다.
- 2027-01-02 84편 사진과 영상을 눈으로 확인해 아닌 것은 block 목록에 넣었다. 빼낸 자리는 다시 채우지 않는다. 새 글의 사진은 자동으로 붙으므로 한 번 확인한다.

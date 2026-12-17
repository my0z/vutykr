#!/usr/bin/env bash
# 통합 점검: 작업 상태 / 사이트 응답 / 상품 데이터 / 검색 노출 설정 / 배너. 이상한 것만 "!!" 로 표시하고 마지막에 요약한다.
# -q : 토큰을 아끼는 짧은 출력 (이상 줄과 한 줄 요약만). SHEET=1 을 같이 주면 최신 배너 6개 시트를 /tmp/sheet.png 로 만든다.
if [ "$1" = "-q" ]; then
  out=$(bash "$0" 2>&1)
  echo "$out" | grep "^!!"
  echo "$out" | grep -E "^배너 [0-9]" | head -1
  echo "$out" | grep -E "^[a-z0-9.]+ 상품 [0-9]+" | awk '{n=$3; if(min==""||n<min)min=n; if(n>max)max=n; c++} END{print "상품 사이트 " c "개 · 최소 " min " 최대 " max}'
  echo "$out" | grep -E "^live-banners:" | head -1
  echo "$out" | tail -1
  if [ -n "$SHEET" ]; then
    ids=$(echo "$out" | grep -o "최신 6개: \[.*\]" | grep -o "'[^']*'" | tr -d "'")
    mkdir -p /tmp/sh && for id in $ids; do curl -s -m 20 -A "Mozilla/5.0 Chrome/120" -o /tmp/sh/$id.webp "https://vuty.kr/live/$id-w.webp"; done
    python3 -c "
from PIL import Image;import glob
fs=sorted(glob.glob('/tmp/sh/*.webp'));ims=[Image.open(f).convert('RGB').resize((720,135)) for f in fs]
s=Image.new('RGB',(720,135*len(ims)));[s.paste(im,(0,135*i)) for i,im in enumerate(ims)];s.save('/tmp/sheet.png');print('시트 /tmp/sheet.png', [f.split('/')[-1][:-5] for f in fs])"
  fi
  exit 0
fi
UA="Mozilla/5.0 Chrome/120"; R=my0z/vutykr; BAD=0; flag(){ echo "!! $*"; BAD=$((BAD+1)); }
SITES="vuty.kr bodcar.com seareal.kr zakgong.com pemily.kr bbping.kr noridong.com moban.kr mogun.kr mohh.kr zonsal.com vutyhon.com"
echo "## 1. 자동 작업 (최근 5건 결론)"
for w in deploy live-banners maintenance test; do
  v=$(gh api "repos/$R/actions/workflows/$w.yml/runs?per_page=5" --jq '[.workflow_runs[]|.conclusion//"running"]|join(" ")' 2>/dev/null)
  last=$(gh api "repos/$R/actions/workflows/$w.yml/runs?per_page=1" --jq '.workflow_runs[0].created_at' 2>/dev/null)
  age=$(( ($(date +%s) - $(date -d "$last" +%s)) / 60 ))
  echo "$w: $v (마지막 ${age}분 전)"
  echo "$v" | grep -q failure && flag "$w 최근 5건 중 실패 있음"
  if [ "$w" = live-banners ] && [ $age -gt 90 ]; then flag "live-banners 마지막 실행이 ${age}분 전 (정시 실행 멈춤) → 직접 실행을 걸었다"; gh api -X POST "repos/$R/actions/workflows/live-banners.yml/dispatches" -f ref=main -f 'inputs[count]=1' -f 'inputs[videos]=3' >/dev/null 2>&1; fi
done
echo "## 2. 사이트 응답과 속도"
for h in $SITES; do
  line="$h"
  for p in / /sitemap.xml /robots.txt /llms.txt /api/live /api/products /api/promos; do
    o=$(curl -s -m 20 -o /dev/null -w "%{http_code} %{time_total}" -A "$UA" "https://$h$p"); c=${o% *}; t=${o#* }
    [ "$c" != 200 ] && flag "$h$p 응답 $c"
    [ "$p" = / ] && { line="$line TTFB=${t}s"; awk "BEGIN{exit !($t>2.5)}" && flag "$h 홈 응답 ${t}s 느림"; }
  done
  echo "$line"
done
echo "## 2b. usb.kr 와 ex.scsi.kr"
for p in / /sitemap.xml /robots.txt; do
  o=$(curl -s -m 20 -o /dev/null -w "%{http_code} %{time_total}" -A "$UA" "https://usb.kr$p"); c=${o% *}; echo "usb.kr$p $o"; [ "$c" != 200 ] && flag "usb.kr$p 응답 $c"
done
EXH=(); [ -n "$EXSCSI_KEY" ] && EXH=(-H "x-health-key: $EXSCSI_KEY") # 사용자가 Cloudflare 에 이 헤더를 통과시키는 규칙을 만들고 환경 변수 EXSCSI_KEY 를 넣으면 내용까지 점검한다
o=$(curl -s -m 20 -o /tmp/ex.html -w "%{http_code}" -A "$UA" "${EXH[@]}" https://ex.scsi.kr/)
if [ "$o" = 403 ] && grep -q "Sorry, you have been blocked" /tmp/ex.html; then echo "ex.scsi.kr/ 403 (Cloudflare 보안 규칙이 이 서버를 막음 · 내용 점검 못 함)"
elif [ "$o" = 200 ]; then
  b=$(curl -s -m 20 -o /dev/null -w "%{http_code}" -A "$UA" "${EXH[@]}" https://ex.scsi.kr/board); echo "ex.scsi.kr/ 200 board $b 본문 $(wc -c </tmp/ex.html)바이트"
  [ "$b" != 200 ] && flag "ex.scsi.kr/board 응답 $b"; [ "$(wc -c </tmp/ex.html)" -lt 2000 ] && flag "ex.scsi.kr 본문이 너무 짧음"
else echo "ex.scsi.kr/ $o"; flag "ex.scsi.kr 응답 $o"; fi
echo "## 3. 상품 데이터"
for h in $SITES; do
  curl -s -m 25 -A "$UA" "https://$h/api/products" | H=$h python3 -c "
import sys,json,collections,datetime,os
try: d=json.load(sys.stdin)
except Exception: print('!! '+os.environ['H']+' 상품 JSON 읽기 실패'); sys.exit()
p=d['products'];c=collections.Counter(x['id'] for x in p);cat=collections.Counter(x['category'] for x in p)
age=(datetime.datetime.now(datetime.timezone.utc)-datetime.datetime.fromisoformat(d['updatedAt'].replace('Z','+00:00'))).total_seconds()/3600
dup=sum(v-1 for v in c.values());thin=[k for k,v in cat.items() if v<5];noimg=sum(1 for x in p if not x.get('image'));noprice=sum(1 for x in p if not x.get('price'))
print(os.environ['H'],'상품',len(p),'중복',dup,'갱신 %.1f시간 전'%age,'분야',len(cat),'얇은분야',thin,'사진없음',noimg,'가격없음',noprice)
for cond,msg in [(dup>0,'중복 상품'),(age>8,'상품 갱신 8시간 넘게 멈춤'),(len(p)<150,'상품 150개 미만'),(bool(thin),'상품 5개 미만 분야 있음'),(noimg>len(p)*0.1,'사진 없는 상품 10% 넘음')]:
  if cond: print('!! '+os.environ['H']+' '+msg)
"
done | tee /tmp/health_p.txt | grep -v "^!!" ; BAD=$((BAD+$(grep -c "^!!" /tmp/health_p.txt))); grep "^!!" /tmp/health_p.txt
echo "## 4. 검색 설정 (사이트맵 표본 각 6개)"
for h in $SITES; do
  curl -s -m 25 -A "$UA" "https://$h/sitemap.xml" -o /tmp/sm.xml
  total=$(grep -c "<loc>" /tmp/sm.xml); dups=$(grep -o "<loc>[^<]*" /tmp/sm.xml | sort | uniq -d | wc -l); tp=$(grep -c "/t/" /tmp/sm.xml)
  bad=0; for u in $(grep -o "<loc>[^<]*" /tmp/sm.xml | sed 's/<loc>//' | shuf -n 6 --random-source=<(yes)); do
    r=$(curl -s -m 20 -A "$UA" -D /tmp/hd.txt -o /tmp/pg.html -w "%{http_code}" "$u")
    if [ "$r" != 200 ] || grep -qi "x-robots-tag:.*noindex" /tmp/hd.txt || grep -qi '<meta name="robots" content="[^"]*noindex' /tmp/pg.html || ! grep -q 'rel="canonical"' /tmp/pg.html || ! grep -q 'application/ld+json' /tmp/pg.html; then flag "$h 색인 문제 의심 $u ($r)"; bad=1; fi; done
  echo "$h 사이트맵 $total개 중복 $dups 주제페이지 $tp 표본점검 $([ $bad = 0 ] && echo 정상 || echo 이상)"
  [ "$dups" != 0 ] && flag "$h 사이트맵 중복 $dups"
done
echo "## 5. 배너"
curl -s -m 25 -A "$UA" https://vuty.kr/api/live | python3 -c "
import sys,json,collections,time
d=json.load(sys.stdin);d=d if isinstance(d,list) else d.get('items',d)
v=[x for x in d if x.get('video')];c=collections.Counter(x['site'] for x in d);vc=collections.Counter(x['site'] for x in v)
new=max((x.get('ts',0) for x in d),default=0);age=(time.time()*1000-new)/60000
print('배너',len(d),'영상',len(v),'최신 %.0f분 전'%age);print('사이트별',dict(c));print('영상',dict(vc))
c={k:x for k,x in c.items() if k!='bebepong'}
mx=max(c.values()) if c else 0;mn=min(c.values()) if c else 0;mean=len(d)/max(len(c),1)
if len(d)<150: print('!! 배너 150개 미만')
if len(v)<len(d)*0.4: print('~~ 참고 영상 비율 40% 미만 (무료 영상 공급이 한정적이라 실패로 세지 않음)')
if age>150: print('!! 새 배너가 2시간 반 넘게 없음')
if len(c)<10: print('!! 배너 없는 사이트 있음 '+str(set(['vuty','bodcar','seareal','zakgong','pemily','noridong','moban','mogun','mohyo','mohon','honsu'])-set(c)))
if mx>mean*3 or mn<mean*0.15: print('!! 사이트별 배너 쏠림 (평균 %.0f 최대 %d 최소 %d)'%(mean,mx,mn)) # 이 목록은 최신 100개와 무작위 100개를 섞은 표본이라 사이트별 수가 크게 흔들린다 (전체 수는 KV live:index)
print('최신 6개:',[x['id'] for x in sorted(d,key=lambda x:x.get('ts',0))[-6:]])
" | tee /tmp/health_b.txt; BAD=$((BAD+$(grep -c "^!!" /tmp/health_b.txt)))
echo "## 6. 이미지 파일 접근 (최신 배너 4개)"
for id in $(python3 -c "
import json,sys,subprocess
d=json.loads(subprocess.check_output(['curl','-s','-m','25','-A','$UA','https://vuty.kr/api/live']));d=d if isinstance(d,list) else d.get('items',d)
print(' '.join(x['id'] for x in sorted(d,key=lambda x:x.get('ts',0))[-4:]))"); do
  c=$(curl -s -m 20 -o /tmp/b.webp -w "%{http_code} %{size_download}" -A "$UA" "https://vuty.kr/live/$id-w.webp"); echo "$id $c"; [ "${c%% *}" != 200 ] && flag "배너 이미지 $id 열리지 않음 ($c)"
done
echo; [ $BAD = 0 ] && echo "== 이상 없음 ==" || echo "== 이상 ${BAD}건 =="

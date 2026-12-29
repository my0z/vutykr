#!/usr/bin/env bash
# 작업: 2026-12-29 05:36 (KST) · Oracle VM(우분투)에 숏폼과 배너 작업을 설치하고 cron 에 등록한다. 여러 번 실행해도 된다
# 사용법: bash scripts/vm/setup.sh · 없는 키만 물어보고 화면에 보이지 않게 받아 ~/.vutykr-media.env(본인만 읽기)에 둔다
# 순서: 도구 설치 → 키 → 토큰 권한 확인 → 숏폼 1개 시험(올리지 않음) → cron 등록
set -euo pipefail
REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
ENVF="$HOME/.vutykr-media.env"; LOG="$HOME/vutykr-media.log"
NS=8bdd6ff58a6248e0b310bf0d2e5235c6; ACC=709dcc6af36c8ee7b6d3d99e7a9fe422
cd "$REPO"
command -v node >/dev/null || { echo "node 가 없다"; exit 1; }
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 20 ] || { echo "node 20 이상이 필요하다 (지금 $(node -v))"; exit 1; }

echo "[1/5] 도구 설치"
sudo apt-get update -qq
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y -qq ffmpeg fonts-noto-cjk curl util-linux cron >/dev/null
npm i --no-save --no-package-lock --silent playwright
npx playwright install --with-deps chromium >/dev/null

echo "[2/5] 키"
umask 077; touch "$ENVF"; chmod 600 "$ENVF"
has() { grep -q "^$1=." "$ENVF"; }
put() { printf '%s=%q\n' "$1" "$2" >> "$ENVF"; }
# Cloudflare 토큰은 usb.new 발행기의 .env 에 있으면 가져온다 (MANUAL_TOKEN=1 이면 직접 입력)
if ! has CLOUDFLARE_API_TOKEN && [ -z "${MANUAL_TOKEN:-}" ]; then
  for f in "$HOME"/usb.new/generator/.env "$HOME"/*/generator/.env; do
    [ -r "$f" ] || continue
    v="$(sed -n 's/^[[:space:]]*CLOUDFLARE_API_TOKEN[[:space:]]*=[[:space:]]*//p' "$f" | tail -1 | tr -d "\"'\r" | sed 's/[[:space:]]*$//')"
    if [ -n "$v" ]; then put CLOUDFLARE_API_TOKEN "$v"; echo "Cloudflare 토큰을 $f 에서 가져옴"; break; fi
  done
fi
ask() { # 이름 안내 필수여부
  has "$1" && return 0
  local v=""; read -rsp "$2: " v < /dev/tty; echo
  if [ -n "$v" ]; then put "$1" "$v"; elif [ "$3" = 1 ]; then echo "$1 은 꼭 필요하다"; exit 1; fi
}
ask CLOUDFLARE_API_TOKEN "Cloudflare 토큰 (KV 편집 권한)" 1
ask PEXELS_API_KEY "Pexels API 키" 1
ask PIXABAY_API_KEY "Pixabay API 키" 1
ask COVERR_API_KEY "Coverr API 키 (없으면 엔터)" 0

echo "[3/5] 토큰과 키 확인"
set -a; . "$ENVF"; set +a
U="https://api.cloudflare.com/client/v4/accounts/$ACC/storage/kv/namespaces/$NS/values/vm%3Acheck"
kv() { curl -s -m 20 -o /dev/null -w '%{http_code}' -H @<(printf 'authorization: Bearer %s' "$CLOUDFLARE_API_TOKEN") "$@" "$U"; }
C="$(kv -X PUT --data-raw ok || true)"
if [ "$C" != 200 ]; then
  sed -i '/^CLOUDFLARE_API_TOKEN=/d' "$ENVF"
  echo "KV 에 쓸 수 없다 (응답 $C). KV 편집 권한이 있는 토큰으로 다시 실행한다: MANUAL_TOKEN=1 bash $REPO/scripts/vm/setup.sh"; exit 1
fi
kv -X DELETE >/dev/null || true
# 잘못 넣은 키는 지우고 멈춘다 (다시 실행하면 그 키만 새로 묻는다)
bad() { sed -i "/^$1=/d" "$ENVF"; echo "$1 이 맞지 않거나 한도에 걸렸다 (응답 $2). 다시 실행하면 새로 묻는다"; exit 1; }
C="$(curl -s -m 20 -o /dev/null -w '%{http_code}' -H @<(printf 'authorization: %s' "$PEXELS_API_KEY") 'https://api.pexels.com/videos/search?query=car&per_page=1' || true)"
[ "$C" = 200 ] || bad PEXELS_API_KEY "$C"
C="$(curl -s -m 20 -o /dev/null -w '%{http_code}' -K <(printf 'url = "https://pixabay.com/api/?key=%s&q=car&per_page=3"' "$PIXABAY_API_KEY") || true)"
[ "$C" = 200 ] || bad PIXABAY_API_KEY "$C"

echo "[4/5] 숏폼 1개 시험 (사이트에는 올리지 않음)"
DRY=1 ONLY=bodcar PER_SITE=1 MAX_REQ=20 timeout 600 node scripts/shorts.mjs
node -e "import('playwright').then(async p=>{const b=await p.chromium.launch();await b.close();console.log('배너용 브라우저 정상')})"

echo "[5/5] cron 등록"
# usb.new 의 install-cron.sh 는 'git pull' 이 든 줄을 지우므로 여기 줄에는 그 말을 넣지 않는다 (갱신은 run.sh 안에서 한다)
P="$(dirname "$(command -v node)"):/usr/local/bin:/usr/bin:/bin"
# 기존 cron 을 먼저 다 읽고 사본을 남긴 뒤 우리 두 줄만 바꾼다
OLD="$(crontab -l 2>/dev/null || true)"
[ -z "$OLD" ] || printf '%s\n' "$OLD" > "$HOME/.crontab.before-vutykr"
KEEP_LINES="$(printf '%s\n' "$OLD" | grep -v 'scripts/vm/run.sh' || true)"
{ [ -z "$KEEP_LINES" ] || printf '%s\n' "$KEEP_LINES"
  echo "5 * * * * PATH=$P bash $REPO/scripts/vm/run.sh banners >> $LOG 2>&1"
  echo "34 */3 * * * PATH=$P bash $REPO/scripts/vm/run.sh shorts >> $LOG 2>&1"; } | crontab -
crontab -l | grep 'scripts/vm/run.sh'
echo "설치 끝 · 로그 $LOG"

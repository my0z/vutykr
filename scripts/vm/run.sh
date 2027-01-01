#!/usr/bin/env bash
# 작업: 2026-12-29 05:36 (KST) · Oracle VM 에서 숏폼과 실시간 배너를 만드는 실행기 (cron 이 부른다)
# 사용법: bash scripts/vm/run.sh shorts|banners · 키는 ~/.vutykr-media.env · 로그는 ~/vutykr-media.log
# 두 작업은 잠금 하나를 나눠 써서 겹치지 않는다. 키움 릴레이가 먼저 돌도록 가장 낮은 우선순위로 돈다.
set -uo pipefail
main() { # 전체를 함수로 읽어 둔 뒤 실행한다 (실행 중에 git pull 이 이 파일을 바꿔도 안전하다)
  local job="${1:-}" repo envf code=0
  repo="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
  envf="${MEDIA_ENV:-$HOME/.vutykr-media.env}"
  case "$job" in shorts|banners) ;; *) echo "사용법: run.sh shorts|banners"; return 2 ;; esac
  cd "$repo" || return 1
  exec 9>"$HOME/.vutykr-media.lock"
  flock -w 3000 9 || { echo "$(TZ=Asia/Seoul date '+%F %T') $job 앞 작업이 안 끝나 건너뜀"; return 0; }
  echo "== $(TZ=Asia/Seoul date '+%F %T') $job 시작"
  timeout 120 git pull -q --ff-only || echo "git pull 실패 · 지금 있는 코드로 돌린다"
  [ -r "$envf" ] || { echo "키 파일 없음: $envf · scripts/vm/setup.sh 를 먼저 실행한다"; return 1; }
  set -a; . "$envf"; set +a
  # VM 백업은 하지 않는다 (사용자 지시 2027-01-02). backup.js cron 줄만 지우고 지우기 전 crontab 은 사본을 남긴다
  local cur
  if cur="$(crontab -l 2>/dev/null)" && grep -q 'backup\.js' <<< "$cur"; then
    printf '%s\n' "$cur" > "$HOME/.crontab.before-nobackup"
    grep -v 'backup\.js' <<< "$cur" | crontab - && echo "VM 백업 cron 을 껐다"
  fi
  if [ "$job" = shorts ]; then
    export PER_SITE="${PER_SITE:-6}"
    timeout -k 30 2400 nice -n 19 ionice -c 3 node scripts/shorts.mjs 9>&- || code=$?
  else
    export COUNT="${COUNT:-1}" VIDEOS="${VIDEOS:-3}"
    timeout -k 30 2400 nice -n 19 ionice -c 3 node scripts/live-banner.mjs 9>&- || code=$?
  fi
  echo "== $(TZ=Asia/Seoul date '+%F %T') $job 끝 (코드 $code)"
  return "$code"
}
main "$@"; exit

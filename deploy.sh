#!/bin/bash
# 서버(Apps Script) 배포: GitHub에 올라간 .gs 그대로 보내고 웹 앱을 새 버전으로 (주소는 그대로)
# 사용: ./deploy.sh ["버전 설명"]   · 처음 한 번 설정은 README '서버 배포' 참고
set -e
cd "$(dirname "$0")"
for f in .clasp.json .deploy-id TripData.gs; do [ -f "$f" ] || { echo "$f 가 없어요. README '서버 배포'의 처음 설정을 해 주세요"; exit 1; }; done
if git grep -nE "AIza|ghp_|var (TOKEN|GEMINI_KEY|BUS_KEY) *= *'[^']" -- '*.gs'; then echo "키가 코드에 들어 있어요. 스크립트 속성으로 옮겨 주세요"; exit 1; fi
git diff --quiet HEAD -- '*.gs' appsscript.json || { echo "커밋 안 된 .gs 변경이 있어요. GitHub에 올린 것만 배포해요"; exit 1; }
git fetch -q && [ "$(git rev-parse HEAD)" = "$(git rev-parse @{u})" ] || { echo "GitHub과 달라요. pull/push 먼저 해 주세요"; exit 1; }
clasp push -f
clasp deploy -i "$(cat .deploy-id)" -d "${1:-$(git log -1 --format=%s | cut -c1-90)}"

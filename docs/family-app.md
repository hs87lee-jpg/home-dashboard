# 가족앱(notice.html) 이어하기 메모

다른 세션(냉장고 PRD 등)이 가족앱을 이어서 고칠 때 먼저 읽는 문서예요. 2026-12-14 기준.
작업 규칙(파일 주인, pull·push 순서, 키 금지)은 `CLAUDE.md`, 기능별 동작은 `README.md`에 있어요.

## 1. 무엇인가
- `notice.html` = 휴대폰 **가족앱**(예전 이름 '공지 보내기'). GitHub Pages로 열고, 서버는 Apps Script 웹앱 하나(`Code.gs` + `Fridge.gs` + `Trip.gs` + `Insta.gs`).
- 처음 한 번 아이패드 QR(`#api=…&token=…`)로 열면 `localStorage`의 `n_api`, `n_token`에 저장. `fridge.html`도 같은 값을 써서 같은 휴대폰이면 따로 연결할 필요 없음.
- 서버 호출은 JSONP `call("type=…&…", cb)`. `call()`이 `&t=`를 붙이므로 **파라미터 이름 `t`는 쓰지 않기**(장보기는 `item`).

## 2. 화면 구조 (디자인 A, 2026-12-14 적용)
- 색: 바탕 `#F2F4F6`, 흰 카드(radius 14), 강조 파랑 `#2B6FE6` 하나, 글자 `#191F28`/`#4E5968`, 배지 `#E8590C`. 글꼴 Pretendard(cdnjs) → 없으면 시스템.
- 아래 **떠 있는 캡슐 탭 5개**, 매일 쓰는 것부터(2026-12-27): 홈(`notice`) · 부엌(`shop`) · 지안(`jian`) · 여행(`trip`) · 전체(`more`).
  - 카드는 `data-tab="…"`로 탭에 속함. 전체 메뉴의 화면은 `data-tab="more" data-p="이름"`이고, 목록(`#mo-l`)에서 고른 하나만 보임(`moShow`).
  - **전체 메뉴에 화면을 새로 넣을 때**: `data-p` 카드 하나와 목록 줄(`.mo[data-m]`) 하나를 알맞은 묶음에 같이 넣기.
  - 마지막 탭은 `localStorage.n_tab`에 기억. `showTab("insta")`는 인스타 화면, 예전 값 `more`·`set`은 홈으로 열림.
  - 배지: `setBadge("shop", n)` → 부엌, `setBadge("insta", n)` → 전체.

### 홈 탭 (위에서부터)
위에서부터 **오늘 챙길 것** → **바로가기** → **공지**: 떠 있는 공지 + '＋ 새 공지 쓰기'(누르면 `#compose`가 펼쳐짐, `coOpen`)

바로가기 6칸 `.qa` — 버튼은 `data-go` 값으로 `goTo()`가 처리
   | 칸 | data-go | 하는 일 |
   |---|---|---|
   | 공지 쓰기 | `compose` | 새 공지 칸을 펼치고 스크롤 + 입력 포커스 |
   | 가정통신문 | (label for=`ph`) | 지안 탭의 사진 입력을 바로 열고, 고르면 지안 탭으로 |
   | 냉장고에 넣기 | `f:add` | `fridge.html?v=add` (영수증·사진·주문내역 AI 읽기) |
   | 냉장고 | `f:stock` | `fridge.html` 재고 |
   | 오늘 뭐 먹지 | `f:menu` | `fridge.html?v=menu` |
   | 장보기 | `shop` | 부엌 탭 |
- **아이패드에 떠 있는 공지** (`#l`) — 지금 울리기·휴대폰 알림·내리기
- **오늘 챙길 것** (`#sum`, `sumRender()`) — 줄을 누르면 해당 탭/화면
   - 준비물(가정통신문, `PREPL`) · 장보기 남은 개수(`SH`) · 가까운 여행 D-day·준비 진행(`TRIPS`, `trStatus`, `trPrepN`) · 테니스 회차(`TN`, 다 쓰면 주황 '결제 필요') · 냉장고 임박(`FR`) · 인스타 반응할 글 수(`IGN`, 있을 때만)
   - 데이터가 올 때마다 `showPrep`/`shRender`/`tnRender`/`trRender`/`setBadge`/`frShow`에서 다시 그림
- **새 공지** (`#compose`, 접혀 있음) — 빠른 문구, 보낸 사람, 기간, 아이패드 소리, 가족 휴대폰 알림

### 부엌 탭
- 맨 위 **냉장고 카드** `.frc`: 재고 요약(`#fr-s`), 「영수증·사진으로 넣기」(`f:add`), 「오늘 뭐 먹지」(`f:menu`)
- 아래 **장보기** 카드(`#sh-c`, 냉장고 세션이 구역순 묶기·수량메모·🔍 크게 추가)

### 지안 탭
- 가정통신문 사진(`#ph`) → Gemini가 만 4세 반 날짜·준비물 읽기 → 확인 후 저장
- 테니스 4회권(`#tn`): 결제·지우기·다 쓴 뒤 '다녀옴'은 두 번 눌러야 적용

### 여행 탭
- 맨 위 두 칸(`trTop`): 여행(목록) | 가 볼 곳. 여행 하나를 열면 '‹ 여행 목록'으로 돌아감

### 전체 메뉴 (2026-12-29, 예전 '더보기' 탭)
- 아래 '전체'를 누르면 **보던 화면 위로 오른쪽에서 판이 나옴** (`#mo-l`, `moOpen(true|false)`). 바깥·✕·Esc로 닫으면 보던 화면 그대로
- **모든 기능이 한 번씩 다 나오는 목록**(두 칸) + 찾기(`#mo-q`: 이름·설명·`data-w`의 비슷한 말). 다른 탭이나 냉장고 앱에 있는 것도 바로 열림
- 묶음: 공지·거실 아이패드 / 장보기·냉장고 / 지안 / 식물·인스타 / 나들이 / 설정
- 줄 하나 = `.mo`: 전용 화면은 `data-m="이름"`(→ `showTab("m:이름")`), 나머지는 `data-go`(`goTo`): `탭@요소id`(그 칸으로), `trips`·`spots:가게|맛집`, `f:stock|add|menu|stats|set`(냉장고 앱 화면), `shoot`(식물 촬영 노트, 비공개 아티팩트라 만든 계정만 열림)
- **기능을 새로 만들면 여기에 한 줄을 꼭 넣기**

## 3. 냉장고와 이어지는 부분 (냉장고 세션이 알아야 할 것)
- **바로가기 열기**: `fridge.html?v=add|menu|stats|set`이면 그 화면부터 열림. `START_V`를 `#api` 처리(주소 지우기) **전에** 읽음 — 이 순서를 바꾸면 바로가기가 깨짐. 처리 뒤 `?v`는 주소에서 지움.
- **임박 요약**: 가족앱은 `localStorage.f_cache`(냉장고 앱이 남긴 `{items, soon, today}`)를 먼저 쓰고, 열 때 한 번 `type=fridge`(act 없음 = `frList`)를 불러 갱신. `items[].exp`와 `today`로 남은 날을 세고, `soon`(설정의 임박 기준일) 안이면 '곧 먹을 것', 0 미만이면 '기한 지남'.
  → `frList` 응답 모양(`items[].name/exp`, `soon`, `today`)이나 `f_cache` 이름을 바꾸면 `notice.html`의 `frSum()`도 같이 고쳐야 함.
- 냉장고 → 가족앱: '가족앱' 버튼은 `notice.html`, '장보기'는 `n_tab=shop` 저장 후 `notice.html`.
- 장보기 목록은 아이패드·가족앱·냉장고가 **같은 서버 속성 `shop`**.

## 4. 고칠 때 확인 순서
1. `git status` → `git pull --rebase`
2. playwright로 390×844에서 각 탭 스크린샷 + pageerror 0개 (서버는 `https://mock.cal/**`로 가짜 응답: `ipadstat`, `shop`, `insta`, `tennis`, `prep`, `notice`, `fridge`)
3. `git grep -nE "AIza|ghp_"` (CLAUDE.md 안의 규칙 문장만 나와야 함)
4. 내 파일만 커밋 → 바로 push. `.gs`를 고쳤으면 푸시 후 `./deploy.sh`로 서버 배포(편집기에 붙여 넣지 않기)

## 5. 남은 일 / 생각해 둔 것
- ~~테니스 '빠짐' 한 건~~ → 12/19 빠짐을 사용자 확인 뒤 지움(2026-12-14)
- 지하철 API 키는 나중에(사용자가 '나중에'라고 함)
- ~~홈 바로가기 고르기~~ → 전체 '홈 바로가기 고르기'(localStorage `n_qa`, 타일은 `.qa [data-k]`, 처음 6칸 `QA_DEF`)
- ~~홈 '장 본 것 N개 재고로 넣을 것' 줄~~ → `frSum().ib`

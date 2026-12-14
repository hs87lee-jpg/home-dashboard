# 여행 플래너 PRD (가족앱 ✈️ 여행 탭)

다른 세션이 이 문서만 읽고 이어서 만들 수 있게 정리한 문서예요. 작업 전에 `CLAUDE.md` 규칙(작업 전 pull, 파일 주인, 공개 저장소 주의)을 먼저 읽어요.

## 1. 목적

가족 여행을 준비부터 여행 당일까지 휴대폰 하나로 같이 보는 화면이에요.

- 계획 단계: 장소를 추천받아 후보로 모으고, 고르고, 빼요. 예약과 준비물을 챙겨요.
- 여행 중: 오늘 일정을 시간순으로 보고, 주소를 누르면 지도, 번호를 누르면 전화가 열려요.
- 가족 모두 같은 내용을 봐요. 체크도 같이 공유해요.
- 앞으로의 여행도 같은 방식으로 반복해서 써요.

**정본은 가족앱이에요.** 노션 여행 페이지는 여행이 끝난 뒤 기록용으로만 남겨요. 지금은 노션과 앱 두 곳을 고치고 있어서 한쪽만 바뀌는 위험이 있어요.

## 2. 지금 있는 것 (2026-12-14 기준)

### 파일

| 파일 | 내용 |
|------|------|
| `trip.js` | 여행 화면 코드 전부(CSS `.tr-*`도 이 파일이 `<style>`로 넣음). `notice.html`의 `$`·`esc`·`call`·`post`·`sumRender`를 씀. 서버 연결이 있을 때만 `trLoad()`·1분 새로고침 |
| `notice.html` | 여행은 칸 `<div data-tab="trip" id="tr">`, 탭 버튼 `#tb-trip`, 맨 아래 `<script src="trip.js?v=…">` 한 줄, `showTab`의 `trRender()`, 홈 요약의 `trStatus`/`trPrepN`만. `trip.js`를 고치면 `?v=` 날짜를 올려 휴대폰 캐시를 넘김 |
| `Trip.gs` | 서버. `tripRoute()`(읽기), `tripSave(x)`(저장), `tripPropSave/Load`(나눠 저장), `tripReset()` |
| `Code.gs` | doGet에 `if (p.type === 'trip') return out(cb, tripRoute());`, doPost에 `if (p.type === 'tripsave') return jsonOut(tripSave(p.trip));` 한 줄씩 |
| `TripData.gs` | 예전 한 건짜리 일정(`var TRIP_DATA`). GitHub에는 없고 이 맥의 저장소 폴더(.gitignore)와 서버에만 있음. 지금은 이전이 끝나서 안 쓰지만 지우지 말 것 |

### 서버와 저장

- 읽기는 `GET ?type=trip` (JSONP)이에요.
  - 묶음이 있으면 `{ trips: [...] }`를 돌려줘요.
  - 묶음이 없으면 `{ legacy: 예전 한 건 }`을 돌려주고, 휴대폰이 묶음으로 바꿔서 저장해요.
- 저장은 `POST {type:'tripsave', trip: [여행 묶음 전체]}`예요. 묶음을 통째로 덮어써요.
- 스크립트 속성에 `trips_n`, `trips_0`, `trips_1` …로 나눠 저장해요. 한 칸이 9KB까지라 8000자씩 나눠요.
- `.gs`를 고치면 커밋·푸시한 뒤 `./deploy.sh`로 배포해야 반영돼요. 편집기에서 코드를 직접 고치지 않아요(다음 배포 때 덮어써져요).

### 데이터 모양 (지금)

```js
trips = [{
  id, title, emoji, start: 'YYYY-MM-DD', end: 'YYYY-MM-DD',
  days: [{ d: 'YYYY-MM-DD', label: '1/2', title, stay,
           city, lodge: { name, addr, tel, checkin, checkout, parking, price, note, booked },
           items: [{ t: '16:10~17:00', icon, name, addr, q, hours, tel, ig, memo, todo, alt, move, src, tags: [], limit, cid }] }],
  prep: { book, todo, pack: [{id,cat,text,done}], links: [{id,text,url}], contact: [{id,text,to,msg,done}], money: [{id,text,amount,done}] },
  cands: [{ id, cat, name, addr, hours, tel, ig, why, src, tags, limit, status: 'cand'|'in'|'out', outWhy, day, t }]
}]
```

- `t`: 시간이에요. `HH:MM`이나 `HH:MM~HH:MM`으로 쓰고, '틈새'나 '대안' 같은 글자도 돼요.
- `addr`: 지도에서 찾을 주소예요. 없으면 `q`(검색어)를 써요.
- `todo`: 빨간 '미리 할 일'이에요.
- `alt`: 회색 표시 이름이에요(예: 간식, 저녁 대안).
- `cid`: 후보에서 넣은 일정이면 그 후보 id예요. 일정에서 빼면(🗑·↩ 후보로) 그 후보가 ⭐ 후보로 돌아가요.
- `day.stay`(예전 숙소 글자)는 고치기 모드를 한 번 끝내면 `lodge`로 옮겨지고 비워져요.

### 화면 (지금)

- **여행 목록**
  - 다가오는 여행 카드: D-day 배지와 사전 준비 진행 막대가 있어요.
  - 지난 여행은 접어 둬요.
  - '＋ 새 여행 만들기'에서 이름·아이콘·날짜를 넣으면 날짜별 칸이 생겨요. 짐 목록은 지난 여행 것을 이어 쓰거나 기본 목록으로 시작해요.
- **여행 안 [사전 준비]**
  - 칸: 🎫 예약 확인, ✅ 할 일, 🧳 짐 싸기(분류별), 🔗 링크·메모.
  - 각 칸에서 바로 넣고, '편집'으로 빼요.
  - 맨 아래에서 여행 이름·날짜를 고치거나 여행을 삭제해요(두 번 눌러야 삭제).
- **여행 안 [여행 일정]**
  - 날짜 칩을 누르면 그날 일정이 시간순 세로 목록으로 나와요.
  - 주소·영업시간·전화·인스타는 글자로 다 보이고, 누르면 네이버지도·전화·인스타가 열려요.
  - '✏️ 일정 더하기·빼기·고치기'로 일정을 고치고 ▲▼로 순서를 바꿔요. 그날 제목과 숙소도 고칠 수 있어요.
  - 오늘이면 지난 일정은 흐리게, 지금/다음 일정은 주황으로 표시하고 그 위치로 스크롤해요.
- 여행 중인 여행이 있으면 탭을 열자마자 그 여행의 오늘 일정이 보여요.
- 1분마다 서버에서 다시 받아요. 고치는 중이거나 입력 중이면 건너뛰어요.

### 테스트 방법

가짜 서버를 띄우고 Playwright로 열어 봐요.

```python
# mock.py — 저장소 폴더를 그대로 보여 주고 /api 로 여행 읽기·저장을 흉내 냄
import http.server, json, urllib.parse
TRIPS = []   # 테스트용 가짜 여행 (진짜 일정은 넣지 말 것)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s, *a, **k): super().__init__(*a, directory='.', **k)
    def do_GET(s):
        u = urllib.parse.urlparse(s.path)
        if u.path == '/api':
            q = urllib.parse.parse_qs(u.query); cb = q['callback'][0]
            body = json.dumps({'trips': TRIPS}) if q.get('type') == ['trip'] else '{}'
            b = (cb + '(' + body + ');').encode(); s.send_response(200); s.end_headers(); s.wfile.write(b); return
        return super().do_GET()
    def do_POST(s):
        global TRIPS
        d = json.loads(s.rfile.read(int(s.headers['Content-Length'])))
        if d.get('type') == 'tripsave': TRIPS = d['trip']
        s.send_response(200); s.end_headers(); s.wfile.write(b'{"ok":1}')
http.server.ThreadingHTTPServer(('127.0.0.1', 8767), H).serve_forever()
```

- 열 주소: `http://127.0.0.1:8767/notice.html#api=http://127.0.0.1:8767/api&token=x`
- 휴대폰 크기 390×844로 열고, `localStorage.n_tab = 'trip'`으로 여행 탭부터 열어요.
- '다음' 표시는 `Date`를 바꿔치기해서 여행 날짜로 맞춰 확인해요.

## 3. 정한 것

- **공개 저장소예요.** 일정 내용(집 주소, 숙소, 날짜)은 저장소에 쓰지 않아요. 서버 속성에만 둬요. 이 문서에도 예시는 가짜로 써요.
- 주소·전화는 버튼 말고 **글자 그대로** 보여 주고, 그 글자를 누르면 열려요(사용자 요청).
- 체크(예약·할 일·짐)는 가족이 같이 봐요. 그래서 기기마다 따로 저장하지 않고 서버에 저장해요.
- 삭제는 두 번 눌러야 돼요. `confirm()` 창은 쓰지 않아요.
- 여행 탭은 늘 보여요. 여행이 없으면 목록에 '＋ 새 여행 만들기'만 보여요.

## 4. 추가 기능 (사용자가 "모두 추가"로 승인함, 4-1~4-10은 2026-12-14 `trip.js`에 구현)

구현 제안: 여행 코드를 `trip.js`로 빼고, `notice.html`은 불러오는 줄과 칸·탭 버튼만 남겨요. 그러면 다른 세션과 `notice.html`에서 덜 부딪혀요. `$`, `esc`, `call`, `post`는 `notice.html`에서 전역으로 쓸 수 있어요. 이때 `showTab`의 `trRender()` 호출도 확인해요.

여행 안 탭은 3개로 바꿔요: **[준비] [일정] [후보]**.

### 4-1. 후보 보관함 — [후보] 탭 (가장 중요)

추천받고, 고르고, 빼는 과정을 남겨요. 노션의 식당 추천, 카페·간식, 인스타 아이 일정, 제외한 곳 섹션이 여기로 옮겨 와요.

```js
trip.cands = [{ id, cat, name, addr, hours, tel, ig, why, src, tags: [], status, outWhy, day, t }]
// cat: '식당' | '카페·간식' | '아이' | '식물·가게' | '숙소' | '구경' | '기타'
// status: 'cand'(⭐ 후보) | 'in'(✅ 일정에 넣음) | 'out'(❌ 제외)
// src: 출처 링크 (인스타 게시물·블로그) · why: 추천 이유 · outWhy: 제외 사유
```

- 분류 칩으로 걸러요(전체·식당·카페·아이…). 상태별로 묶어요: 후보 → 일정에 넣음 → 제외(접힘).
- 카드에는 이름, 추천 이유, 주소·전화(글자, 누르면 열림), 꼬리표, 출처 링크가 보여요.
- **'일정에 넣기'**: 날짜와 시간을 고르면 그날 `items`에 시간순으로 들어가고, 상태가 `in`이 돼요(`day` 기록).
- **'빼기'**: 제외 사유를 적고 `out`으로 바꿔요. 다시 후보로 되돌릴 수도 있어요.
- '＋ 후보 더하기' 양식이 있어요.
- 일정에서 뺀 일정은 지우지 말고 후보로 되돌리는 선택지를 줘요.

### 4-2. 숙소 카드 — [일정] 탭, 날짜 칩 아래

```js
day.lodge = { name, addr, tel, checkin, checkout, parking, note, booked: true|false, price }
```

- 그날 일정 위에 카드로 보여 줘요. 내용은 이름, 확정/미예약 배지, 주소, 체크인·아웃, 주차, 전화, 메모예요.
- 고치기 모드에서 편집해요.
- 예전 `day.stay` 글자는 `lodge`가 없을 때만 보여 줘요(호환).
- [준비]의 예약 확인 칸과 이어지게 해요. 미예약 숙소는 예약 확인에 자동으로 보이고, 체크하면 `booked=true`가 돼요.

### 4-3. 이동 시간과 출발 시각 — [일정]

- `item.move`: 앞 장소에서 오는 데 걸리는 시간이에요(예: '25분', '5시간 30분'). 일정 사이에 `↓ 🚗 25분 · 길찾기` 줄로 보여 줘요.
- 길찾기는 카카오맵 길찾기 링크예요: `https://map.kakao.com/?sName=앞주소&eName=이주소`. 이게 10번(하루 경로) 대신이에요.
- 출발 시각 계산: 시간이 있는 일정에 `move`가 있으면 `HH:MM 출발하면 도착`을 보여 줘요(시작 − 이동).
- 하루 첫 일정이 '집 출발'이고 두 번째 일정에 `move`가 있으면 두 번째 시작 시각에서 거꾸로 계산해 보여 줘요(예: 13:00 행사 → 06:00 출발).

### 4-4. 연락할 곳 + 문자 초안 — [준비]

```js
prep.contact = [{ id, text, to, msg, done }]   // to: 전화번호, msg: 보낼 문자
```

- '💬 문자 보내기'를 누르면 `sms:번호&body=인코딩된 내용`으로 문자 앱이 열려요(iOS 형식). '📞 전화'도 같이 둬요.
- 보냈으면 체크해요.

### 4-5. 출처 링크 — 일정마다

- `item.src`(URL)예요. 일정 카드에 '🔗 출처'로 글자 링크를 보여 줘요.
- 후보에서 일정으로 넣을 때 `src`, `why`도 같이 옮겨요(`why`는 `memo` 뒤에 붙여도 됨).

### 4-6. 아이 동반 꼬리표

- `item.tags`, `cand.tags`예요. 예시: '아이밥상', '아기의자', '키 120cm 이하 무료', '노키즈존', '주차 가능', '주차 불가'.
- 작은 칩으로 보여 줘요. '노키즈존'과 '주차 불가'는 빨간색이에요. 양식에서는 쉼표로 넣어요.

### 4-7. 기간 한정 행사 경고

- `item.limit`예요(예: '1/3이 마지막 날', '~1/10'). 주황 배지로 보여 줘요.
- 여행 목록 카드에 '놓치면 안 될 일정 N개'를 표시해요.

### 4-8. 여행지 날씨

- `day.city`를 둬요(예: '서울', '경주'). 없으면 그날 첫 주소의 시·군 이름을 써요.
- open-meteo 지오코딩으로 위치를 찾고 일별 예보를 받아요. 호스트 두 곳은 아이패드 `index.html`이 이미 날씨에 쓰고 있어요.
  - `https://geocoding-api.open-meteo.com/v1/search?name=경주&language=ko`
  - `https://api.open-meteo.com/v1/forecast?...&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia/Seoul`
- 예보는 16일 안의 날짜만 나오니 그때만 날짜 칩 아래에 '☀️ -2°/5° 비 10%'처럼 보여 줘요. 위치는 휴대폰에 캐시해요.

### 4-9. 여행 경비 — [준비]

```js
prep.money = [{ id, text, amount, done }]   // done: 결제함
```

- 합계, 결제한 금액, 남은 금액을 보여 줘요. 금액은 숫자만 넣어요. 노션 가계부와는 연결하지 않아요.

### 4-10. 하루 경로

4-3의 '앞 장소 → 이 장소' 카카오맵 길찾기로 대신해요. 여러 곳을 들르는 경로 링크는 지도 앱 형식이 자주 바뀌어서 만들지 않아요.

### 4-12. ✨ 추천 받기 — [후보] 탭 (2026-12-15)

- 휴대폰: 날짜·지역·분류(식당/카페·간식/쇼핑/식물·가게/아이/구경)·바라는 것을 골라 요청 → `GET ?type=trip&ask={json}` → 서버 속성 `trip_ask`(최근 10건, 3일 지나면 안 보임).
- 맥 스튜디오(`studio/lib/tripask.ts`, 서버가 켜져 있을 때 5분마다): `?type=trip&asks=1`로 요청을 가져가 웹 검색(Claude `askWeb`)으로 실제 가게를 찾고, 웹에 적힌 인스타 아이디는 계정 조회(Business Discovery)로 확인해 최근 게시물을 `src`로 붙여 `POST {type:'tripfound', ask, cands | error}`로 보냄.
  - 인스타 해시태그 검색은 메타 앱 심사(Public Content Access)가 필요해서 쓰지 않아요. API로 읽기만 해서 풀노리 계정의 검색 기록·피드에는 남지 않아요.
- 서버는 받은 후보를 `trips`에 직접 넣지 않고 `trip_found`에 둬요(휴대폰이 묶음을 통째로 덮어써서 사라질 수 있음). 휴대폰이 다음에 불러올 때 그 여행 `cands`에 넣고 저장한 뒤 `?type=trip&seen=id,…`로 지워요.
- 추천 후보는 `from:'추천'`, `want:'YYYY-MM-DD'`(요청한 날)가 붙어요. '일정에 넣기'의 날짜가 그날로 먼저 골라져요.

### 4-11. 1월 여행 데이터 옮기기 (사용자 데이터라 저장소에 쓰지 않음)

> 2026-12-14 사용자 확인: 이미 서버에 다 올라가 있어요. 서버 `trips` 데이터는 손대지 않아요.

- 사용자 노션의 '2027 신년 가족여행' 페이지에 있는 내용을 서버 `trips`로 옮겨요.
  - 식당 추천, 카페·간식, 인스타 아이 일정, 숙소 후보, 제외한 곳 → `cands`(출처 링크·이유·제외 사유 포함)
  - 숙소 3곳 → `day.lodge`(모두 확정)
  - 이동 시간 요약 → `item.move`
  - 행사 마감일 → `item.limit`
  - 아이 관련 정보 → `tags`
  - 식물 가게 사장님 연락 → `prep.contact`
- 방법: 5장 세 번째 줄을 따라요(편집기 1회용 함수는 쓰지 않음). 데이터 저장이라 배포는 필요 없어요.

## 5. 서버(Apps Script) 고치는 방법

- 코드는 저장소의 `Trip.gs`(와 필요하면 `Code.gs`)만 고쳐요. **Apps Script 편집기에서 코드를 직접 고치지 않아요.** 서버는 GitHub `.gs`와 똑같이 유지하고, 편집기에서 고친 건 다음 배포 때 덮어써져요.
- 배포: 커밋·푸시한 뒤 저장소 폴더에서 `./deploy.sh`. 같은 웹 앱 주소에 새 버전으로 올라가요. 커밋 안 된 변경이 있거나, GitHub과 다르거나, 코드에 키가 보이면 멈춰요. 처음 설정은 README '서버 배포'.
- 여행 데이터(서버 속성 `trips_*`)를 한꺼번에 넣거나 고칠 때도 편집기에 1회용 함수를 넣지 않아요. 가족앱 화면의 저장(`POST {type:'tripsave'}`)으로 넣는 걸 먼저 생각하고, 안 되면 사용자와 방법을 정해요.
- 서버 응답 확인은 토큰이 필요해서 채팅에 토큰·웹앱 주소를 옮기지 않아요. 가짜 서버(2장 mock.py)로 확인하고, 실제 서버는 사용자 휴대폰에서 봐요.

## 6. 끝났는지 확인할 것

- [ ] 여행 안 탭 3개 [준비][일정][후보]가 있고, 지금 기능(목록·체크·일정 편집·오늘 강조)이 그대로 동작한다
- [ ] 후보를 '일정에 넣기' 하면 고른 날 시간순 자리에 들어가고, 후보는 ✅로 바뀐다. 일정에서 빼면 후보로 되돌릴 수 있다
- [ ] 숙소 카드, 이동 시간 줄, 길찾기 링크, 출발 시각 계산이 보인다
- [ ] 문자 보내기 링크가 iOS에서 내용이 채워진 채로 열린다
- [ ] 꼬리표, 기간 한정 배지, 날씨(16일 안), 경비 합계가 보인다
- [ ] 두 휴대폰에서 같은 여행을 열고 한쪽에서 체크하면 1분 안에 다른 쪽에 보인다
- [ ] 저장소에 진짜 일정·주소·토큰이 없다 (`git grep -nE "AIza|ghp_"`, 집 주소 검색)
- [ ] `Trip.gs`를 바꿨다면 푸시 후 `./deploy.sh`로 배포했다

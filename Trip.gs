/* 가족 여행 일정 — 공지 보내기 화면의 ✈️ 여행 탭이 ?type=trip 으로 불러가요.
 * 일정 내용(주소·숙소·날짜)은 공개 저장소에 올리지 않아요.
 * Apps Script 편집기에만 TripData.gs 파일을 따로 만들고 그 안에 `var TRIP_DATA = {...};` 를 넣어 두세요.
 * TRIP_DATA 모양:
 *   { title, start: 'YYYY-MM-DD', end: 'YYYY-MM-DD',
 *     todo: [{ id, text }],                                  // 출발 전 할 일 (체크는 각 휴대폰에 기억)
 *     days: [{ d: 'YYYY-MM-DD', label, title, stay,
 *              items: [{ t: '16:10~17:00', icon, name, addr, q, hours, tel, ig, memo, todo, alt }] }] }
 *   addr = 지도에서 찾을 주소 (없으면 q로 검색) · todo = 빨간 '미리 할 일' · alt = '대안'처럼 회색 줄 이름
 * Code.gs의 doGet에 `if (p.type === 'trip') return out(cb, tripRoute());` 한 줄이 있어야 해요. */
function tripRoute() {
  if (typeof TRIP_DATA === 'undefined' || !TRIP_DATA) return { none: 1 };
  return TRIP_DATA;
}

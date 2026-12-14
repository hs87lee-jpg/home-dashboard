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
  var saved = tripLoadSaved();   // 휴대폰에서 고친 일정이 있으면 그걸, 없으면 TripData.gs
  if (saved) return saved;
  if (typeof TRIP_DATA === 'undefined' || !TRIP_DATA) return { none: 1 };
  return TRIP_DATA;
}
// 휴대폰 '✏️ 일정 더하기 · 빼기 · 고치기' → doPost {type:'tripsave', trip}
// 스크립트 속성 한 칸은 9KB까지라 8000자씩 나눠 trip_0, trip_1 … 에 저장
function tripSave(trip) {
  if (!trip || !trip.days || !trip.days.length) throw new Error('일정이 비어 있어요');
  var s = JSON.stringify(trip), props = PropertiesService.getScriptProperties(), old = +props.getProperty('trip_n') || 0, n = Math.ceil(s.length / 8000), o = {};
  if (s.length > 400000) throw new Error('일정이 너무 길어요');
  for (var i = 0; i < n; i++) o['trip_' + i] = s.slice(i * 8000, (i + 1) * 8000);
  o.trip_n = String(n);
  props.setProperties(o);
  for (var j = n; j < old; j++) props.deleteProperty('trip_' + j);
  return { ok: 1 };
}
function tripLoadSaved() {
  var props = PropertiesService.getScriptProperties(), n = +props.getProperty('trip_n') || 0, s = '';
  if (!n) return null;
  for (var i = 0; i < n; i++) s += props.getProperty('trip_' + i) || '';
  try { return JSON.parse(s); } catch (e) { return null; }
}
// 휴대폰에서 고친 걸 버리고 TripData.gs 내용으로 되돌리려면 편집기에서 한 번 실행
function tripReset() {
  var props = PropertiesService.getScriptProperties(), n = +props.getProperty('trip_n') || 0;
  for (var i = 0; i < n; i++) props.deleteProperty('trip_' + i);
  props.deleteProperty('trip_n');
}

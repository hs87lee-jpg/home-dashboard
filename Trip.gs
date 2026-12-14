/* 여행 플래너 — 가족앱 ✈️ 여행 탭이 ?type=trip 으로 불러가고, doPost {type:'tripsave', trip: [여행 묶음]} 으로 저장해요.
 * 여행 묶음 = [{ id, title, emoji, start, end, days: [...], prep: { book, todo, pack, links } }]
 *   days  = [{ d: 'YYYY-MM-DD', label, title, stay, items: [{ t, icon, name, addr, q, hours, tel, ig, memo, todo, alt }] }]
 *   prep  = 예약 확인(book) · 할 일(todo) · 짐 싸기(pack, cat=분류) · 링크(links, url) — 체크(done)도 가족 모두 같이 봐요
 * 저장 위치: 스크립트 속성 trips_0, trips_1 … (한 칸 9KB 제한이라 8000자씩 나눔). 일정 내용은 공개 저장소에 올리지 않아요.
 * 예전 한 건짜리 여행(휴대폰에서 고친 trip_* 또는 편집기의 TripData.gs의 TRIP_DATA)은 처음 열 때 휴대폰이 묶음으로 옮겨 저장해요. */
function tripRoute() {
  var trips = tripPropLoad('trips');
  if (trips) return { trips: trips };
  var legacy = tripPropLoad('trip') || (typeof TRIP_DATA !== 'undefined' ? TRIP_DATA : null);
  return legacy ? { legacy: legacy } : { trips: [] };
}
function tripSave(x) {
  if (Object.prototype.toString.call(x) !== '[object Array]') throw new Error('여행 묶음이 아니에요');
  tripPropSave('trips', x);
  return { ok: 1 };
}
function tripPropSave(key, obj) {
  var s = JSON.stringify(obj), props = PropertiesService.getScriptProperties(), old = +props.getProperty(key + '_n') || 0, n = Math.max(1, Math.ceil(s.length / 8000)), o = {};
  if (s.length > 300000) throw new Error('여행 내용이 너무 길어요');
  for (var i = 0; i < n; i++) o[key + '_' + i] = s.slice(i * 8000, (i + 1) * 8000);
  o[key + '_n'] = String(n);
  props.setProperties(o);
  for (var j = n; j < old; j++) props.deleteProperty(key + '_' + j);
}
function tripPropLoad(key) {
  var props = PropertiesService.getScriptProperties(), n = +props.getProperty(key + '_n') || 0, s = '';
  if (!n) return null;
  for (var i = 0; i < n; i++) s += props.getProperty(key + '_' + i) || '';
  try { return JSON.parse(s); } catch (e) { return null; }
}
// 여행 묶음을 모두 지우려면 편집기에서 한 번 실행 (예전 한 건짜리 일정으로 돌아가요)
function tripReset() {
  var props = PropertiesService.getScriptProperties(), n = +props.getProperty('trips_n') || 0;
  for (var i = 0; i < n; i++) props.deleteProperty('trips_' + i);
  props.deleteProperty('trips_n');
}

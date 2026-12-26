/* 여행 플래너 — 가족앱 ✈️ 여행 탭이 ?type=trip 으로 불러가고, doPost {type:'tripsave', trip: [여행 묶음]} 으로 저장해요.
 * 여행 묶음 = [{ id, title, emoji, start, end, days: [...], prep: { book, todo, pack, links } }]
 *   days  = [{ d: 'YYYY-MM-DD', label, title, stay, items: [{ t, icon, name, addr, q, hours, tel, ig, memo, todo, alt }] }]
 *   prep  = 예약 확인(book) · 할 일(todo) · 짐 싸기(pack, cat=분류) · 링크(links, url) — 체크(done)도 가족 모두 같이 봐요
 * 저장 위치: 스크립트 속성 trips_0, trips_1 … (한 칸 9KB 제한이라 8000자씩 나눔). 일정 내용은 공개 저장소에 올리지 않아요.
 * 예전 한 건짜리 여행(휴대폰에서 고친 trip_* 또는 편집기의 TripData.gs의 TRIP_DATA)은 처음 열 때 휴대폰이 묶음으로 옮겨 저장해요. */
function tripRoute(p) {
  p = p || {};
  if (p.ask) return tripAsk(p.ask);                 // 휴대폰: ✨ 추천 받기 요청
  if (p.seen) return tripSeen(p.seen);              // 휴대폰: 받은 추천을 여행에 넣고 저장했어요
  if (p.asks) return { asks: tripAsks() };          // 맥 스튜디오: 남은 요청
  if (p.spot) return spotSet(p.spot, p.st);         // 휴대폰: 🪴 가 볼 곳 하나의 상태 바꾸기
  var trips = tripPropLoad('trips');
  if (trips) return { trips: trips, asks: tripAsks(), found: tripPropLoad('trip_found') || [], spots: tripPropLoad('spots') };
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

/* ✨ 추천 받기: 휴대폰이 요청(trip_ask)을 남기면 → 맥 스튜디오가 5분마다 가져가 웹 검색 + 인스타 계정 조회로 찾아 →
 * doPost {type:'tripfound', ask, cands | error} → trip_found에 두고 → 휴대폰이 다음에 불러올 때 그 여행 후보에 넣고 저장한 뒤 seen으로 지움.
 * (서버가 trips를 직접 고치지 않는 까닭: 휴대폰이 묶음을 통째로 덮어써서 그 사이 넣은 후보가 사라질 수 있어요) */
var TRIP_CATS = ['식당', '카페·간식', '쇼핑', '식물·가게', '아이', '구경', '숙소', '기타'];
function tripAsks() {
  var l = tripPropLoad('trip_ask') || [], old = Date.now() - 3 * 86400000;
  return l.filter(function (x) { return x.at > old; });
}
function tripAsk(json) {
  var a = JSON.parse(json), cats = (a.cats || []).filter(function (c) { return TRIP_CATS.indexOf(c) >= 0; });
  if (!/^[\w-]{1,40}$/.test(a.trip || '') || !/^\d{4}-\d{2}-\d{2}$/.test(a.day || '') || !cats.length) throw new Error('요청 모양이 아니에요');
  var l = tripAsks();
  l.push({ id: 'a' + Date.now().toString(36), trip: a.trip, day: a.day, area: String(a.area || '').slice(0, 30), cats: cats, count: Math.min(15, Math.max(3, +a.count || 8)), note: String(a.note || '').slice(0, 100), at: Date.now() });
  tripPropSave('trip_ask', l.slice(-10));
  return { ok: 1, asks: l.slice(-10) };
}
function tripFound(b) {
  var l = tripAsks(), a = l.filter(function (x) { return x.id === b.ask; })[0];
  if (!a) throw new Error('없는 요청이에요');
  var s = function (v, n) { return String(v == null ? '' : v).slice(0, n); };
  var got = (b.cands || []).slice(0, 40).map(function (c, i) {
    var o = { id: 's' + Date.now().toString(36) + i, status: 'cand', from: '추천', want: a.day,
      cat: TRIP_CATS.indexOf(c.cat) >= 0 ? c.cat : '기타', name: s(c.name, 60), addr: s(c.addr, 120), hours: s(c.hours, 80), tel: s(c.tel, 20),
      ig: s(c.ig, 30).replace(/[^A-Za-z0-9_.]/g, ''), why: s(c.why, 200), limit: s(c.limit, 40),
      src: /^https:\/\//.test(c.src || '') ? s(c.src, 300) : '', tags: (c.tags || []).slice(0, 6).map(function (g) { return s(g, 20); }) };
    if (!o.addr) o.q = (a.area + ' ' + o.name).trim();   // 주소를 못 찾았으면 지도에서 '지역 이름'으로 찾기
    for (var k in o) if (o[k] === '' || (o[k] && o[k].length === 0)) delete o[k];
    return o;
  }).filter(function (c) { return c.name; });
  if (got.length) tripPropSave('trip_found', (tripPropLoad('trip_found') || []).concat(got.map(function (c) { return { trip: a.trip, cand: c }; })).slice(-120));
  a.done = Date.now(); a.n = got.length; if (b.error) a.error = s(b.error, 200);
  tripPropSave('trip_ask', l);
  return { ok: 1, n: got.length };
}
function tripSeen(ids) {
  var drop = String(ids).split(','), l = (tripPropLoad('trip_found') || []).filter(function (x) { return drop.indexOf(x.cand.id) < 0; });
  tripPropSave('trip_found', l);
  return { ok: 1, left: l.length };
}

/* 🪴 가 볼 곳: 여행 날짜와 상관없는 가게·행사·이야기 목록 (속성 spots_*). 내용은 공개 저장소에 올리지 않아요.
 * 넣기 doPost {type:'spotsave', spots: [...]} — id로 합치고, 이미 누른 상태(st)는 그대로 둠.
 * 상태 ?type=trip&spot=id&st=went|out|(빈칸=되돌리기) — 잠그고 그 id 하나만 바꿈 */
var SPOT_KINDS = ['가게', '행사', '이야기'];
function spotLocked_(fn) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { throw new Error('잠시 뒤 다시 해 주세요'); }
  try {
    var l = tripPropLoad('spots');
    if (!l && PropertiesService.getScriptProperties().getProperty('spots_n')) throw new Error('가 볼 곳을 읽지 못했어요');   // 못 읽은 채 덮어써서 상태를 잃지 않게
    l = fn(l || []);
    tripPropSave('spots', l);
    return l;
  } finally { lock.releaseLock(); }
}
function spotClean_(x) {
  var s = function (v, n) { return String(v == null ? '' : v).trim().slice(0, n); };
  var o = { id: s(x.id, 41), kind: s(x.kind, 10), area: s(x.area, 10), name: s(x.name, 60), addr: s(x.addr, 120), q: s(x.q, 60), hours: s(x.hours, 80), ig: s(x.ig, 30),
    src: s(x.src, 300), why: s(x.why, 300), angle: s(x.angle, 300), limit: s(x.limit, 60), check: s(x.check, 200) };
  if (!/^[\w-]{1,40}$/.test(o.id) || !o.name || SPOT_KINDS.indexOf(o.kind) < 0) throw new Error('가 볼 곳 모양이 아니에요: ' + (o.name || o.id));
  if (o.src && !/^https:\/\//.test(o.src)) throw new Error('링크는 https만 돼요: ' + o.name);
  if (!/^[A-Za-z0-9_.]*$/.test(o.ig)) throw new Error('인스타 아이디를 확인해 주세요: ' + o.name);
  if ([1, 2, 3].indexOf(x.top) >= 0) o.top = x.top;
  for (var k in o) if (o[k] === '') delete o[k];
  return o;
}
// 주소(없으면 q) → { ll: [위도, 경도], near: 1이면 동네까지만 맞음, at: 찾은 주소 }. 시·구처럼 너무 넓은 결과(대각선 6km 초과)는 버림
function spotFind_(x) {
  if (!x.addr && !x.q) return null;
  try {
    var g = Maps.newGeocoder().setLanguage('ko').setRegion('kr').geocode(x.addr || x.q), r = g && g.status === 'OK' && g.results[0];
    if (!r) return null;
    var p = r.geometry, v = p.viewport, f = function (n) { return Math.round(n * 1e5) / 1e5; };
    if (v && Math.sqrt(Math.pow((v.northeast.lat - v.southwest.lat) * 111, 2) + Math.pow((v.northeast.lng - v.southwest.lng) * 90, 2)) > 6) return null;
    return { ll: [f(p.location.lat), f(p.location.lng)], near: r.partial_match || p.location_type === 'APPROXIMATE' ? 1 : 0, at: r.formatted_address };
  } catch (e) { return null; }   // 위치를 못 찾아도 목록은 저장
}
function spotSave(items) {
  if (Object.prototype.toString.call(items) !== '[object Array]' || !items.length) throw new Error('가 볼 곳 목록이 아니에요');
  var add = items.map(spotClean_);   // 하나라도 이상하면 아무것도 넣지 않음
  var old = tripPropLoad('spots') || [], found = {};
  add.forEach(function (o) {   // 주소가 그대로면 찾아 둔 위치를 다시 씀. 구글에 묻는 동안은 잠그지 않음
    var p = old.filter(function (y) { return y.id === o.id && y.ll && y.addr === o.addr && y.q === o.q; })[0], g = p || spotFind_(o);
    if (!g) return;
    o.ll = g.ll; if (g.near) o.near = 1;
    if (g.at) found[o.id] = g.at + (g.near ? ' (대략)' : '');
  });
  var l = spotLocked_(function (l) {
    add.forEach(function (o) {
      for (var i = 0; i < l.length && l[i].id !== o.id; i++);
      if (l[i] && l[i].st) o.st = l[i].st;
      l[i] = o;
    });
    return l;
  });
  return { ok: 1, n: l.length, found: found };
}
function spotSet(id, st) {
  if (['', 'went', 'out'].indexOf(st || '') < 0) throw new Error('모르는 상태예요');
  return { ok: 1, spots: spotLocked_(function (l) {
    var x = l.filter(function (s) { return s.id === id; })[0];
    if (!x) throw new Error('없는 곳이에요');
    if (st) x.st = st; else delete x.st;
    return l;
  }) };
}

/* ---------------- 여행 출발 알림 (휴대폰 푸시) ----------------
 * 아침 8시 알림에 한 줄: 출발 3일 전부터 'D-n · 짐·예약·할 일 남은 것', 여행 중이면 'n일차 · 첫 일정'.
 * 출발 전날 저녁 8시: 따로 '🧳 내일 출발' 알림 (learnTick에서 1분마다 확인, 하루 한 번). */
function tripDaysBetween_(a, b) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }
function tripLeft_(t) {   // 아직 안 한 짐·예약 확인·할 일 개수
  var p = t.prep || {}, n = function (k) { return (p[k] || []).filter(function (x) { return !x.done; }).length; };
  return [['짐', n('pack')], ['예약 확인', n('book')], ['할 일', n('todo')]].filter(function (x) { return x[1]; }).map(function (x) { return x[0] + ' ' + x[1] + '개'; });
}
function tripFirst_(t, d) {   // 그날 시간이 적힌 첫 일정 (대안·틈새 빼고)
  var day = (t.days || []).filter(function (x) { return x.d === d; })[0], it = day && (day.items || []).filter(function (x) { return !x.alt && /^\d{1,2}:\d{2}/.test(x.t || ''); })[0];
  return it ? String(it.t).split('~')[0] + ' ' + it.name : '';
}
function tripMorningLine(today) {
  var T = (tripPropLoad('trips') || []).filter(function (t) { return t.start && t.end && today <= t.end && tripDaysBetween_(today, t.start) <= 3; })
    .sort(function (a, b) { return a.start < b.start ? -1 : 1; })[0];
  if (!T) return '';
  var dd = tripDaysBetween_(today, T.start), nm = (T.emoji || '🧳') + ' ' + T.title, left = tripLeft_(T);
  if (dd > 0) return nm + ' D-' + dd + (left.length ? ' · 아직 ' + left.join(', ') : ' · 준비 다 했어요');
  var f = tripFirst_(T, today);
  return nm + ' ' + (1 - dd) + '일차' + (f ? ' · 첫 일정 ' + f : '');
}
function tripEveningPush() {
  var tz = 'Asia/Seoul', now = new Date(), h = +Utilities.formatDate(now, tz, 'H'), m = +Utilities.formatDate(now, tz, 'm');
  if (h !== 20 || m > 9) return;
  var props = PropertiesService.getScriptProperties(), day = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  if (props.getProperty('trippushday') === day) return;
  props.setProperty('trippushday', day);
  var tm = Utilities.formatDate(new Date(now.getTime() + 864e5), tz, 'yyyy-MM-dd');
  var T = (tripPropLoad('trips') || []).filter(function (t) { return t.start === tm; })[0];
  if (!T || !pushSubs().length) return;
  var f = tripFirst_(T, tm), left = tripLeft_(T);
  props.setProperty('pushnow', JSON.stringify({ title: '🧳 내일 출발 · ' + T.title, body: (f ? '첫 일정 ' + f : '내일부터 ' + T.title) + '\n' + (left.length ? '아직 ' + left.join(', ') : '준비 다 했어요 ✓'), at: Date.now() }));
  sendPush();
}

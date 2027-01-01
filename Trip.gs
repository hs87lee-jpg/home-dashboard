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
  if (p.asks) return spotAsksFor_({ asks: tripAsks() });   // 맥 스튜디오: 남은 요청
  if (p.spotask) return spotAsk(p.spotask, p.kind); // 휴대폰: 🔎 근처 식물 가게·맛집 찾기 (kind=맛집, 없으면 가게)
  if (p.where) return spotWhere(p.where);           // 휴대폰: 내 위치(1km쯤으로 뭉갠 것) → 동네 이름. 저장하지 않음
  if (p.geo) return tripGeo_(p.geo);                // 휴대폰: 그날 일정 장소들의 위치 (도착 시간 기록용)
  if (p.spot) return spotSet(p.spot, p.st);         // 휴대폰: 🪴 가 볼 곳 하나의 상태 바꾸기
  var trips = tripPropLoad('trips');
  if (trips) return { trips: trips, asks: tripAsks(), found: tripPropLoad('trip_found') || [], spots: tripPropLoad('spots'), spotasks: spotAsks_() };
  var legacy = tripPropLoad('trip') || (typeof TRIP_DATA !== 'undefined' ? TRIP_DATA : null);
  return legacy ? { legacy: legacy } : { trips: [] };
}
function tripSave(x) {
  if (Object.prototype.toString.call(x) !== '[object Array]') throw new Error('여행 묶음이 아니에요');
  return spotLock_(function () { tripPropSave('trips', x); return { ok: 1 }; });
}
/* 도착 시간: 휴대폰이 장소 근처인지 스스로 재고 시각만 보냄 (내 위치는 보내지 않음). 그 일정의 at만 고치고, 이미 있거나 지운 것('')은 그대로 */
function tripArrive(b) {
  if (!/^\d{2}:\d{2}$/.test(b.at || '')) throw new Error('도착 시간이 이상해요');
  return spotLock_(function () {
    var L = tripPropLoad('trips'), t = (L || []).filter(function (x) { return x.id === b.trip; })[0], d = t && (t.days || []).filter(function (x) { return x.d === b.d; })[0],
      it = d && (d.items || []).filter(function (x) { return x.name === b.name && x.at === undefined; })[0];
    if (it) { it.at = b.at; tripPropSave('trips', L); }
    return { ok: 1 };
  });
}
function tripGeo_(d) {   // { 주소: [위도, 경도, 대략이면 1] }, 못 찾으면 0
  var out = {}, c = CacheService.getScriptCache();
  (tripPropLoad('trips') || []).forEach(function (t) { (t.days || []).forEach(function (x) { if (x.d === d) (x.items || []).forEach(function (it) {
    var a = it.addr || it.q; if (!a || it.ll || out[a] !== undefined) return;
    var k = 'tg_' + String(a).slice(0, 200), v = c.get(k);
    if (!v) { var f = spotFind_(it); v = JSON.stringify(f ? [f.ll[0], f.ll[1], f.near ? 1 : 0] : 0); c.put(k, v, f ? 21600 : 600); }
    out[a] = JSON.parse(v);
  }); }); });
  return { geo: out };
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

/* 🪴 가 볼 곳: 여행 날짜와 상관없는 가게(식물)·맛집·행사·이야기 목록 (속성 spots_*). 내용은 공개 저장소에 올리지 않아요.
 * 넣기 doPost {type:'spotsave', spots: [...]} — id로 합치고, 이미 누른 상태(st)는 그대로 둠.
 * 상태 ?type=trip&spot=id&st=went|out|(빈칸=되돌리기) — 잠그고 그 id 하나만 바꿈 */
var SPOT_KINDS = ['가게', '맛집', '행사', '이야기'];
function spotLock_(fn) {
  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) { throw new Error('잠시 뒤 다시 해 주세요'); }
  try { return fn(); } finally { lock.releaseLock(); }
}
function spotLocked_(fn) {
  return spotLock_(function () {
    var l = tripPropLoad('spots');
    if (!l && PropertiesService.getScriptProperties().getProperty('spots_n')) throw new Error('가 볼 곳을 읽지 못했어요');   // 못 읽은 채 덮어써서 상태를 잃지 않게
    l = fn(l || []);
    tripPropSave('spots', l);
    return l;
  });
}
/* 🔎 근처 식물 가게·맛집 찾기: 휴대폰이 지역을 남기면(spot_ask) → 맥이 5분마다 가져가 웹 검색 + 인스타 계정 조회로 찾아 →
 * doPost {type:'spotsave', ask, spots | error}. 이미 있는 가게(이름·인스타가 같으면, 뺀 곳도)는 다시 넣지 않음 */
function spotAsks_() { var old = Date.now() - 3 * 86400000; return (tripPropLoad('spot_ask') || []).filter(function (x) { return x.at > old; }); }
function spotAsksFor_(o) {
  var l = spotAsks_().filter(function (x) { return !x.done; });
  if (l.length) {   // 이미 아는 곳: 식물 가게는 have, 맛집은 haveEats
    var names = function (k) { return (tripPropLoad('spots') || []).filter(function (s) { return s.kind === k; }).map(function (s) { return s.name; }); };
    o.spotasks = l; o.have = names('가게'); o.haveEats = names('맛집');
  }
  return o;
}
function spotAsk(area, kind) {
  kind = kind || '가게';
  if (kind !== '가게' && kind !== '맛집') throw new Error('찾을 수 없는 종류예요');
  area = String(area).replace(/\s+/g, ' ').trim().slice(0, 30);
  if (area.length < 2) throw new Error('지역을 적어 주세요');
  return spotLock_(function () {
    var l = spotAsks_();
    if (!l.some(function (x) { return !x.done && x.area === area && (x.kind || '가게') === kind; })) l.push({ id: 'p' + Date.now().toString(36), area: area, kind: kind, at: Date.now() });
    l = l.slice(-12);
    tripPropSave('spot_ask', l);
    return { ok: 1, spotasks: l };
  });
}
function spotWhere(ll) {
  var m = /^(\d{2}\.\d{1,2}),(\d{3}\.\d{1,2})$/.exec(ll), g = m && Maps.newGeocoder().setLanguage('ko').setRegion('kr').reverseGeocode(+m[1], +m[2]), r = g && g.status === 'OK' && g.results[0];
  var t = r ? r.formatted_address.split(' ').filter(function (w) { return /[가-힣](시|도|군|구|읍|면|동)$/.test(w); }).slice(0, 3).join(' ') : '';
  if (!t) throw new Error('동네 이름을 찾지 못했어요. 직접 적어 주세요');
  return { area: t };
}
function spotSame_(a, b) {   // '가게'와 '가게 shop'처럼 한쪽 이름이 다른 쪽에 들어 있어도 같은 곳 (짧은 이름은 똑같을 때만)
  a = spotKey_(a); b = spotKey_(b);
  return a === b || (Math.min(a.length, b.length) >= 4 && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0));
}
function spotKey_(v) { return String(v || '').toLowerCase().replace(/[^0-9a-z가-힣]/g, ''); }
function spotClean_(x) {
  var s = function (v, n) { return String(v == null ? '' : v).trim().slice(0, n); };
  var o = { id: s(x.id, 41), kind: s(x.kind, 10), area: s(x.area, 10), name: s(x.name, 60), addr: s(x.addr, 120), q: s(x.q, 60), hours: s(x.hours, 80), book: s(x.book, 120), tel: s(x.tel, 20), ig: s(x.ig, 30),
    review: s(x.review, 300), src: s(x.src, 300), why: s(x.why, 300), angle: s(x.angle, 300), limit: s(x.limit, 60), check: s(x.check, 200), food: s(x.food, 20) };
  if (!/^[\w-]{1,40}$/.test(o.id) || !o.name || SPOT_KINDS.indexOf(o.kind) < 0) throw new Error('가 볼 곳 모양이 아니에요: ' + (o.name || o.id));
  if (o.src && !/^https:\/\//.test(o.src)) throw new Error('링크는 https만 돼요: ' + o.name);
  if (!/^[A-Za-z0-9_.]*$/.test(o.ig)) throw new Error('인스타 아이디를 확인해 주세요: ' + o.name);
  if ([1, 2, 3].indexOf(x.top) >= 0) o.top = x.top;
  if (x.mine) o.mine = 1;   // 🤤 인스타에 직접 저장한 맛집
  if (x.ll && x.ll[0] > 33 && x.ll[0] < 39 && x.ll[1] > 124 && x.ll[1] < 132) o.ll = [+x.ll[0], +x.ll[1]];   // 지도에서 확인한 위치를 알고 있으면 그대로
  if (x.by > 0 && x.by < 1000) o.by = Math.floor(x.by);   // 후기를 올린 사람 수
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
function spotSave(items, ask, error) {   // ask가 있으면 맥이 찾아 보낸 것
  if (Object.prototype.toString.call(items) !== '[object Array]' || (!items.length && !ask)) throw new Error('가 볼 곳 목록이 아니에요');
  if (ask && !spotAsks_().some(function (x) { return x.id === ask; })) throw new Error('없는 요청이에요');
  if (ask && !items.length) return spotAskDone_(ask, 0, error);
  var add = items.map(spotClean_);   // 하나라도 이상하면 아무것도 넣지 않음
  var old = tripPropLoad('spots') || [], found = {};
  add.forEach(function (o) {
    if (o.ll) return;   // 주소가 그대로면 찾아 둔 위치를 다시 씀. 구글에 묻는 동안은 잠그지 않음
    var p = old.filter(function (y) { return y.id === o.id && y.ll && y.addr === o.addr && y.q === o.q; })[0], g = p || (ask && !o.addr ? null : spotFind_(o));   // 맥이 찾았는데 주소를 모르면 엉뚱한 동네로 찍히지 않게 비워 둠
    if (!g) return;
    o.ll = g.ll; if (g.near) o.near = 1;
    if (g.at) found[o.id] = g.at + (g.near ? ' (대략)' : '');
  });
  var n = 0, l = spotLocked_(function (l) {
    add.forEach(function (o) {
      if (ask) {
        if (l.some(function (y) { return y.id === o.id || spotSame_(y.name, o.name) || (o.ig && y.ig && y.ig.toLowerCase() === o.ig.toLowerCase()); })) return;
        o.ask = ask; n++; delete o.top;
        var a = /부산|김해|서울|경남|경상남도/.exec(o.addr || o.q || ''); if (a) o.area = a[0] === '경상남도' || a[0] === '경남' ? (/김해/.test(o.addr || o.q) ? '김해' : '경남') : a[0];
      }
      for (var i = 0; i < l.length && l[i].id !== o.id; i++);
      if (o.mine && !l[i]) {   // 이미 추천에 있던 맛집이면 새로 만들지 않고 저장 표시만
        var same = l.filter(function (y) { return y.kind === o.kind && (!y.mine || y.addr === o.addr) && spotSame_(y.name, o.name); })[0];
        if (same) { same.mine = 1; if (!same.food && o.food) same.food = o.food; if (!same.addr && o.addr) { same.addr = o.addr; delete same.near; if (o.ll) same.ll = o.ll; if (o.near) same.near = 1; } return; }
      }
      if (l[i] && l[i].mine) o.mine = 1;
      if (l[i] && l[i].st) o.st = l[i].st;
      if (l[i] && l[i].ask) o.ask = l[i].ask;
      l[i] = o;
    });
    return l;
  });
  if (ask) return spotAskDone_(ask, n);
  return { ok: 1, n: l.length, found: found };
}
function spotAskDone_(id, n, error) {
  return spotLock_(function () {
    var l = spotAsks_();
    l.forEach(function (x) { if (x.id === id) { x.done = Date.now(); x.n = n; if (error) x.error = String(error).slice(0, 150); } });
    tripPropSave('spot_ask', l);
    return { ok: 1, n: n };
  });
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
function tripFirst_(t, d, from) {   // 그날 시간이 적힌 첫 일정 (대안·틈새 빼고). from이 있으면 그 시각(HH:mm) 뒤의 첫 일정
  var day = (t.days || []).filter(function (x) { return x.d === d; })[0], it = day && (day.items || []).filter(function (x) { return !x.alt && !x.went && /^\d{1,2}:\d{2}/.test(x.t || '') && (!from || x.t.replace(/^(\d):/, '0$1:').slice(0, 5) >= from); })[0];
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
/* 아이패드 메인: 2주 안에 떠나거나 지금 여행 중인 것 [{t 제목, s, e, left 남은 준비(숙소 예약 포함), next 첫 일정(여행 중이면 오늘 남은 것)}] */
function tripIpad() {
  var now = new Date(), today = Utilities.formatDate(now, 'Asia/Seoul', 'yyyy-MM-dd'), hm = Utilities.formatDate(now, 'Asia/Seoul', 'HH:mm');
  return (tripPropLoad('trips') || []).filter(function (t) { return t.start && t.end && today <= t.end && tripDaysBetween_(today, t.start) <= 14; })
    .sort(function (a, b) { return a.start < b.start ? -1 : 1; }).map(function (t) {
      var p = t.prep || {}, left = 0, on = today >= t.start;
      ['book', 'todo', 'pack'].forEach(function (k) { (p[k] || []).forEach(function (x) { if (!x.done) left++; }); });
      (t.days || []).forEach(function (x) { if (x.lodge && x.lodge.name && !x.lodge.booked) left++; });
      return { t: String(t.title || '여행').slice(0, 40), s: t.start, e: t.end, left: left, next: tripFirst_(t, on ? today : t.start, on ? hm : '') };
    });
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

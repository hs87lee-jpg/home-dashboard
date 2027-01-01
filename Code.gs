/**
 * 아이패드 홈 대시보드용 중계 스크립트 (캘린더 · 버스 · 날씨 브리핑 · 가족 공지)
 * 대시보드가 ?type=cal | bus | brief | notice | acknotice | setaway 등으로 요청하면 결과를 돌려줍니다.
 */

/* ===================== 설정 ===================== */
// 키는 코드에 적지 않고 스크립트 속성(프로젝트 설정 → 스크립트 속성)에만 둠: TOKEN, BUS_KEY, GEMINI_KEY
// 그래서 이 파일은 GitHub 것을 그대로 서버에 올려도 됨 (./deploy.sh)
var KEYS_ = PropertiesService.getScriptProperties();
var TOKEN = KEYS_.getProperty('TOKEN') || Utilities.getUuid();   // 대시보드 calToken과 똑같이. 속성이 없으면 매번 다른 값이라 아무 요청도 통과 못 함

// 캘린더
var DAYS_AHEAD = 14;
var INCLUDE_CALENDARS = ['가족 캘린더'];   // 대시보드에 보여 줄 캘린더 이름 (송국클럽하우스 캘린더는 제외)
var HOLIDAY_CALENDAR = '대한민국의 휴일';   // 달력에 빨간 날 표시용으로만 사용

function isFamily(cal) { return INCLUDE_CALENDARS.indexOf(cal.getName()) > -1; }
function isHolidayCal(cal) { return cal.getName() === HOLIDAY_CALENDAR; }

// 버스: 공공데이터포털 '부산광역시_부산버스정보시스템' 활용신청 후 받은 일반 인증키(Decoding)
var BUS_KEY = KEYS_.getProperty('BUS_KEY') || '';
// 정류장 목록 (버스 칸 안에서 밀어 넘기는 순서)
// - ars: 정류장 표지판의 5자리 정류소 번호
// - find: 번호가 없는 정류장(마을버스 등)은 이름으로 찾음. 같은 이름이 여러 개면
//         bstopid를 직접 적어야 함 → 편집기에서 listStops 실행해 후보 확인
// - lines: 보고 싶은 노선만 (비우면 전체)
var BUS_STOPS = [
  { ars: '05705', name: '송상현광장 · 부전역 방면', lines: [] },
  { ars: '05706', name: '송상현광장 · 양정역 방면', lines: [] },
  { find: '동의과학대학교', name: '동의과학대 · 양정하이츠아파트 방면', bstopid: '214060302', lines: [], showAll: true },
  { find: '동의과학대학교', name: '동의과학대 · 정우빌라 방면',        bstopid: '214060101', lines: [], showAll: true }
];

/* =============================================== */

function doGet(e) {
  var p = (e && e.parameter) || {};
  var cb = /^[A-Za-z_][A-Za-z0-9_]*$/.test(p.callback || '') ? p.callback : 'onData';
  if (p.type === 'memo') return p.token === TOKEN ? noticePage(p.token) : ContentService.createTextOutput('주소가 올바르지 않아요');
  if (p.token !== TOKEN) return p.fmt === 'text' ? ContentService.createTextOutput('연결 키가 맞지 않아요. 가족앱 전체 메뉴에서 주소를 다시 복사해 단축어에 붙여 주세요') : out(cb, { error: 'unauthorized' });   // 시리가 읽어 줄 말
  try {
    if (p.type === 'bus') return out(cb, getBus());
    if (p.type === 'year') return out(cb, getYearStats());
    if (p.type === 'brief') return out(cb, getBrief());
    if (p.type === 'briefaudio') return out(cb, getBriefAudio(p.kind));
    if (p.type === 'learned') return out(cb, getLearned());
    if (p.type === 'notice') {
      if (p.ipad === '1') try { ipadSeen(p); } catch (e) {}
      var ch = chimeInfo(), nr = { notices: noticeList(), away: getAway(), prep: prepList(), chime: ch ? ch.id : '', tennis: tennisState(), shop: shopList() };
      if (p.ipad === '1') try { nr.fr = frIpad(); } catch (fe) {}   // 아이패드 메인의 냉장고 칸 (Fridge.gs, 실패하면 칸을 숨김)
      if (p.ipad === '1') try { nr.trip = tripIpad(); } catch (te) {}   // 아이패드 메인의 여행 줄 (Trip.gs)
      return out(cb, nr);
    }
    if (p.type === 'ipadstat') return out(cb, ipadStat());
    if (p.type === 'shop') {
      if (p.voice) p.item = shopVoice_(p.item);   // 시리 단축어 (2-14)
      var sr = { shop: p.act ? shopDo(p.act, p) : shopList() };
      if (p.act === 'add') try { sr.have = frHave(p.item); } catch (he) {}   // 재고에 이미 있으면 알려 줌 (Fridge.gs)
      if (p.act === 'add' && p.by) try { shopPush_(p.by, p.item); } catch (pe) {}   // 다른 사람 휴대폰에 알림 (6-4)
      try { sr.prices = frPrices(sr.shop); } catch (pe) {}   // 지난 가격 (3-12)
      try { sr.zones = frZones(); } catch (ze) {}   // 매장 구역 순서 (휴대폰 장보기 탭이 구역순으로 묶음)
      sr.sets = shopSets_();   // 장보기 묶음 (3-10)
      if (p.fmt === 'text') return ContentService.createTextOutput(p.item ? p.item.split(',').join(', ') + ' 넣었어요' + (sr.have && sr.have.length ? '. ' + sr.have.map(function (h) { return h.msg; }).join('. ') : '') : '무엇을 넣을지 못 들었어요');   // 단축어가 읽어 줄 말
      return out(cb, sr);
    }
    if (p.type === 'tennis') return out(cb, p.act ? tennisDo(p.act, p.d, p.at) : tennisState());
    if (p.type === 'wxobs') return out(cb, wxObs());   // 어제·오늘 실측 날씨 (Weather.gs)
    if (p.type === 'fuel') return out(cb, fuelState());   // 고급휘발유 최저·최고 (Fuel.gs, 키·장소는 스크립트 속성)
    if (p.type === 'fuelnear') return out(cb, fuelNear(p.ll, p.far === '1'));   // 가족앱 '내 근처 고급유' (Fuel.gs)
    if (p.type === 'chimeaudio') return out(cb, getChimeAudio());
    if (p.type === 'chimeok') { PropertiesService.getScriptProperties().setProperty('chime_ipad', JSON.stringify({ id: String(p.id || ''), at: Utilities.formatDate(new Date(), 'Asia/Seoul', 'M/d HH:mm') })); return out(cb, { ok: 1 }); }   // 아이패드가 새 목소리를 받았다고 알림
    if (p.type === 'chimeai') return out(cb, makeChimeAI());
    if (p.type === 'ring') return out(cb, { notices: ringNotice(p.token, p.id, p.at) });
    if (p.type === 'pushnotice') return out(cb, pushNotice(p.token, p.id, p.ep));
    if (p.type === 'delprep') return out(cb, { prep: delPrep(p.id) });
    if (p.type === 'vapid') return out(cb, { pub: vapidKeys().pub, n: pushSubs().length });
    if (p.type === 'pushmsg') return out(cb, pushMsg());
    if (p.type === 'pushtest') return out(cb, sendPush(p.ep));
    if (p.type === 'pushhour') return out(cb, pushHour(p.ep, p.h));   // 이 휴대폰의 아침 알림 시간 (6-5)
    if (p.type === 'setaway') return out(cb, { notices: noticeList(), away: setAway(p) });
    if (p.type === 'addnotice') { var nl = addNotice(p.token, p.text, p.who, +p.days || 0, +p.ring || 0), pr = null;
      if (p.push === '1') { try { pr = pushNotice(p.token, nl[0].id, p.ep); } catch (e) { pr = { error: String(e) }; } }
      return out(cb, { notices: nl, push: pr }); }
    if (p.type === 'delnotice') return out(cb, { notices: removeNotice(p.token, p.id) });
    if (p.type === 'acknotice') return out(cb, { notices: ackNotice(p.id) });
    if (p.type === 'insta') return out(cb, instaRoute(p));   // Insta.gs
    if (p.type === 'trip') return out(cb, tripRoute(p));   // Trip.gs (일정 내용은 편집기의 TripData.gs에만)
    if (p.type === 'fridge' && p.act === 'say') return ContentService.createTextOutput(frSay());   // 시리 '냉장고 뭐 있어'
    if (p.type === 'fridge') { try { return out(cb, fridgeRoute(p)); } catch (fe) { return out(cb, { error: String(fe && fe.message || fe) }); } }   // Fridge.gs (냉장고 오류는 여기서 끝)
    if (p.type === 'write') { try { return out(cb, writeGet()); } catch (we) { return out(cb, { error: String(we && we.message || we) }); } }   // Write.gs (글쓰기 → 노션)
    return out(cb, getCalendar());
  } catch (err) {
    if (p.fmt === 'text') return ContentService.createTextOutput('장보기에 넣지 못했어요. ' + String(err && err.message || err));
    return out(cb, { error: String(err) });
  }
}

function out(cb, data) {
  return ContentService.createTextOutput(cb + '(' + JSON.stringify(data) + ');')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

/* ---------------- 캘린더 ---------------- */
function getCalendar() {
  var tz = 'Asia/Seoul', now = new Date();
  // 달력에서 지난달~두 달 뒤까지 넘겨 볼 수 있게
  var start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  var monthEnd = new Date(now.getFullYear(), now.getMonth() + 3, 1);
  var ahead = new Date(now.getTime() + DAYS_AHEAD * 86400000);
  var end = monthEnd > ahead ? monthEnd : ahead;
  var events = [], cals = CalendarApp.getAllCalendars();
  for (var i = 0; i < cals.length; i++) {
    var cal = cals[i], name = cal.getName();
    var mine = !isFamily(cal) && !isHolidayCal(cal) && cal.getId() === CalendarApp.getDefaultCalendar().getId();
    if (!isFamily(cal) && !isHolidayCal(cal) && !mine) continue;
    var isHoliday = isHolidayCal(cal);
    var list = mine ? cal.getEvents(start, end, { search: LETTER_TAG }) : cal.getEvents(start, end);   // 내 캘린더는 가정통신문 일정만
    for (var j = 0; j < list.length; j++) {
      var ev = list[j];
      var allDay = ev.isAllDayEvent(), stz = Session.getScriptTimeZone();
      events.push({
        title: ev.getTitle(),
        // 종일 일정은 프로젝트 시간대 기준 자정으로 오므로 그 시간대로 날짜만 읽음
        start: allDay ? Utilities.formatDate(ev.getAllDayStartDate(), stz, "yyyy-MM-dd'T'00:00")
                      : Utilities.formatDate(ev.getStartTime(), tz, "yyyy-MM-dd'T'HH:mm"),
        end: allDay ? Utilities.formatDate(ev.getAllDayEndDate(), stz, "yyyy-MM-dd'T'00:00")
                    : Utilities.formatDate(ev.getEndTime(), tz, "yyyy-MM-dd'T'HH:mm"),
        allDay: ev.isAllDayEvent(), holiday: isHoliday, color: cal.getColor(),
        // 구글 '대한민국의 휴일' 캘린더 설명에 '기념일'이라고 적힌 날(크리스마스 이브 등)은 쉬는 날이 아님
        pub: isHoliday ? !/기념일|Observance/i.test(ev.getDescription() || '') : false
      });
    }
  }
  events.sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
  return { updated: Utilities.formatDate(now, tz, 'HH:mm'), events: events, counts: dayCounts(now) };
}

// 히트맵용: 최근 12주 날짜별 일정 개수 (공휴일 캘린더 제외)
function dayCounts(now) {
  var tz = 'Asia/Seoul', counts = {};
  var from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 90);
  var to = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  var cals = CalendarApp.getAllCalendars();
  for (var i = 0; i < cals.length; i++) {
    var cal = cals[i];
    if (!isFamily(cal)) continue;
    var list = cal.getEvents(from, to);
    for (var j = 0; j < list.length; j++) {
      var ev = list[j];
      var d = ev.isAllDayEvent() ? Utilities.formatDate(ev.getAllDayStartDate(), Session.getScriptTimeZone(), 'yyyy-MM-dd')
                                 : Utilities.formatDate(ev.getStartTime(), tz, 'yyyy-MM-dd');
      counts[d] = (counts[d] || 0) + 1;
    }
  }
  return counts;
}

/* ---------------- 연말 결산 (올해 캘린더 통계) ---------------- */
function getYearStats() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('year_family');
  if (hit) return JSON.parse(hit);
  var tz = 'Asia/Seoul', now = new Date(), y = now.getFullYear();
  var start = new Date(y, 0, 1), end = new Date(y + 1, 0, 1);
  var byMonth = [0,0,0,0,0,0,0,0,0,0,0,0], byWeekday = [0,0,0,0,0,0,0];
  var slots = { 아침: 0, 오후: 0, 저녁: 0, 밤: 0 }, titles = {}, total = 0, allDay = 0;
  var cals = CalendarApp.getAllCalendars();
  for (var i = 0; i < cals.length; i++) {
    var cal = cals[i];
    if (!isFamily(cal)) continue;
    var list = cal.getEvents(start, end);
    for (var j = 0; j < list.length; j++) {
      var ev = list[j], t = ev.isAllDayEvent() ? ev.getAllDayStartDate() : ev.getStartTime();
      var m = +Utilities.formatDate(t, tz, 'M') - 1, wd = +Utilities.formatDate(t, tz, 'u') % 7, h = +Utilities.formatDate(t, tz, 'H');
      total++; byMonth[m]++; byWeekday[wd]++;
      if (ev.isAllDayEvent()) allDay++;
      else slots[h < 6 ? '밤' : h < 12 ? '아침' : h < 18 ? '오후' : '저녁']++;
      var key = ev.getTitle().replace(/\s+/g, ' ').trim();
      if (key) titles[key] = (titles[key] || 0) + 1;
    }
  }
  var top = Object.keys(titles).map(function (k) { return [k, titles[k]]; })
    .filter(function (x) { return x[1] > 1; })
    .sort(function (a, b) { return b[1] - a[1]; }).slice(0, 4);
  var result = { year: y, total: total, allDay: allDay, byMonth: byMonth, byWeekday: byWeekday, slots: slots, top: top,
                 updated: Utilities.formatDate(now, tz, 'M/d HH:mm') };
  cache.put('year_family', JSON.stringify(result), 21600);  // 6시간 캐시
  return result;
}

/* ---------------- 버스 (부산 BIMS) ---------------- */
var BIMS = 'https://apis.data.go.kr/6260000/BusanBIMS/';

// XML 응답의 <item>들을 {태그명: 값} 객체 배열로 변환
function bimsItems(op, params) {
  var q = 'serviceKey=' + encodeURIComponent(BUS_KEY);
  for (var k in params) q += '&' + k + '=' + encodeURIComponent(params[k]);
  var res = UrlFetchApp.fetch(BIMS + op + '?' + q, { muteHttpExceptions: true });
  var text = res.getContentText();
  if (res.getResponseCode() !== 200 || text.indexOf('<') < 0) {
    throw new Error('버스 API 오류: ' + text.slice(0, 120));
  }
  var root = XmlService.parse(text).getRootElement();
  if (root.getName() === 'OpenAPI_ServiceResponse') {   // 인증키 오류 등
    var h = root.getChild('cmmMsgHeader');
    throw new Error('버스 API: ' + (h ? h.getChildText('returnAuthMsg') || h.getChildText('errMsg') : text.slice(0, 120)));
  }
  var header = root.getChild('header');
  if (header && header.getChildText('resultCode') && header.getChildText('resultCode') !== '00') {
    throw new Error('버스 API: ' + header.getChildText('resultMsg'));
  }
  var body = root.getChild('body');
  var items = body && body.getChild('items') ? body.getChild('items').getChildren('item') : [];
  var arr = [];
  for (var i = 0; i < items.length; i++) {
    var o = {}, kids = items[i].getChildren();
    for (var j = 0; j < kids.length; j++) o[kids[j].getName()] = kids[j].getText();
    arr.push(o);
  }
  return arr;
}

// 정류장 설정 → 내부 정류소 ID (한 번 찾으면 저장해 둠)
function bstopIdFor(cfg) {
  if (cfg.bstopid) return cfg.bstopid;
  var key = 'bstop_' + (cfg.ars || cfg.find);
  var props = PropertiesService.getScriptProperties();
  var saved = props.getProperty(key);
  if (saved) return saved;
  var list = cfg.ars ? bimsItems('busStopList', { arsno: cfg.ars, pageNo: 1, numOfRows: 10 })
                     : bimsItems('busStopList', { bstopnm: cfg.find, pageNo: 1, numOfRows: 20 });
  if (!list.length) throw new Error('정류장을 찾지 못했어요');
  if (!cfg.ars && list.length > 1) throw new Error('같은 이름 정류장이 ' + list.length + '곳이라 확인이 필요해요');
  props.setProperty(key, list[0].bstopid);
  return list[0].bstopid;
}

/* 편집기에서 실행: 이름으로 정류장 후보(내부 ID·번호·좌표)를 로그로 보여 줌 */
function listStops() {
  var list = bimsItems('busStopList', { bstopnm: '동의과학대학교', pageNo: 1, numOfRows: 20 });
  Logger.log(JSON.stringify(list, null, 1));
}

// 노선의 평소 운행 정보(첫차·막차·배차 간격) — 하루 한 번만 조회
function lineSched(lineno) {
  var cache = CacheService.getScriptCache(), key = 'sched_' + lineno;
  var hit = cache.get(key);
  if (hit) return JSON.parse(hit);
  var res = null;
  try {
    var list = bimsItems('busInfo', { lineno: lineno, pageNo: 1, numOfRows: 10 });
    for (var i = 0; i < list.length; i++) if (list[i].buslinenum === lineno) res = list[i];
  } catch (e) {}
  var out = res ? { first: res.firsttime || '', last: res.endtime || '', peak: num(res.headwaypeak), norm: num(res.headwaynorm), holi: num(res.headwayholi) } : null;
  cache.put(key, JSON.stringify(out), 21600);
  return out;
}

// 오늘이 주말·공휴일인지 (공휴일은 '대한민국의 휴일' 캘린더 기준)
function isHolidayToday() {
  var now = new Date(), wd = +Utilities.formatDate(now, 'Asia/Seoul', 'u');
  if (wd >= 6) return true;
  var cals = CalendarApp.getCalendarsByName(HOLIDAY_CALENDAR);
  return cals.length > 0 && cals[0].getEventsForDay(now).length > 0;
}

// 지금 시각 기준 평소 배차 간격과 운행 여부
function schedNow(sc, holi) {
  if (!sc) return null;
  var hm = +Utilities.formatDate(new Date(), 'Asia/Seoul', 'HHmm');
  var h = Math.floor(hm / 100);
  var gap = holi ? (sc.holi || sc.norm) : ((h >= 7 && h < 9) || (h >= 17 && h < 19) ? (sc.peak || sc.norm) : (sc.norm || sc.peak));
  var f = sc.first ? +sc.first.replace(':', '') : null, l = sc.last ? +sc.last.replace(':', '') : null;
  var running = (f === null || hm >= f) && (l === null || hm <= l);
  return { gap: gap, first: sc.first, last: sc.last, running: running };
}

function num(v) { return /^\d+$/.test(String(v || '').trim()) ? +v : null; }

function getBus() {
  if (!BUS_KEY || !BUS_STOPS.length) return { error: 'Code.gs의 BUS_KEY와 BUS_STOPS를 채워 주세요' };
  var cache = CacheService.getScriptCache();
  cache.put('busCalled', String(Date.now()), 600);   // 아이패드가 불렀다는 표시 (서버 혼자 익히기와 겹치지 않게)
  var hit = cache.get('bus');
  if (hit) return JSON.parse(hit);

  var stops = [], holi = isHolidayToday();
  for (var s = 0; s < BUS_STOPS.length; s++) {
    var cfg = BUS_STOPS[s];
    var items, arr = [];
    try { items = bimsItems('stopArrByBstopid', { bstopid: bstopIdFor(cfg) }); }
    catch (e) { stops.push({ name: cfg.name, arrivals: [], error: String(e.message || e) }); continue; }
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (cfg.lines && cfg.lines.length && cfg.lines.indexOf(it.lineno) < 0) continue;
      // min2는 '운행대기' 같은 글자로 올 수 있어 숫자일 때만 사용
      arr.push({
        line: it.lineno, type: it.bustype || '',
        min1: num(it.min1), sta1: num(it.station1),
        min2: num(it.min2), sta2: num(it.station2),
        low1: it.lowplate1 === '1',
        sched: (cfg.showAll && num(it.min1) === null) ? schedNow(lineSched(it.lineno), holi) : null
      });
    }
    arr.sort(function (a, b) {
      var x = a.min1 === null ? 999 : a.min1, y = b.min1 === null ? 999 : b.min1;
      return x - y;
    });
    if (cfg.showAll) holdLive(cfg.name, arr);   // 마을버스 실시간 정보가 잠깐 끊겨도 직전 값으로 이어 보여 줌
    stops.push({ name: cfg.name || cfg.ars, arrivals: arr, showAll: !!cfg.showAll });
  }
  try { learnArrivals(stops); } catch (e) {}   // 마을버스 시간표 학습
  var result = { updated: Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH:mm'), stops: stops };
  cache.put('bus', JSON.stringify(result), 30);   // 30초 캐시
  return result;
}

// 마을버스 실시간 정보는 1~2분씩 빠질 때가 있어서, 최근 4분 안에 받은 값이 있으면 지난 시간만큼 빼서 이어 씀
function holdLive(stopName, arr) {
  var cache = CacheService.getScriptCache(), now = Date.now();
  for (var i = 0; i < arr.length; i++) {
    var a = arr[i], key = 'live_' + stopName + '|' + a.line;
    if (a.min1 !== null) { cache.put(key, JSON.stringify({ m: a.min1, s: a.sta1, t: now }), 600); continue; }
    var hit = cache.get(key);
    if (!hit) continue;
    var last = JSON.parse(hit), gone = (now - last.t) / 60000, left = Math.round(last.m - gone);
    if (gone <= 4 && left >= 0) { a.min1 = left; a.sta1 = null; a.est = true; a.sched = null; }
  }
  arr.sort(function (x, y) { return (x.min1 === null ? 999 : x.min1) - (y.min1 === null ? 999 : y.min1); });
}

/* ---------------- 마을버스 시간표 스스로 익히기 ----------------
 * 실시간 정보에서 버스가 정류장에 '곧 도착'(2분 이내)하는 순간을 기록해 두고,
 * 최근 4주 기록을 모아 요일 종류(평일·토·휴일)별 '평소 지나가는 시각'을 만듭니다.
 * 대시보드는 이 학습 시간표를 사진 시간표보다 먼저 사용합니다. */
var LEARN_DAYS = 28;
/* 버스 시간 익히기 기록(learn_*)은 사용자 속성에 둬요. 스크립트 속성은 편집기 화면에서 50개까지만 보여서 키·설정용으로 비워 둠.
 * 예전에 스크립트 속성에 있던 learn_*는 처음 부를 때 사용자 속성으로 옮겨요 (웹 앱·트리거 모두 같은 계정으로 실행). */
function learnProps_() {
  var up = PropertiesService.getUserProperties();
  if (up.getProperty('learn_moved')) return up;
  var sp = PropertiesService.getScriptProperties(), all = sp.getProperties(), mv = {}, n = 0;
  for (var k in all) if (k.indexOf('learn_') === 0) { mv[k] = all[k]; n++; }
  if (n) up.setProperties(mv);
  for (var k2 in mv) sp.deleteProperty(k2);
  up.setProperty('learn_moved', String(n));
  return up;
}

function dayType() {
  var now = new Date(), wd = +Utilities.formatDate(now, 'Asia/Seoul', 'u');
  var cals = CalendarApp.getCalendarsByName(HOLIDAY_CALENDAR);
  var holi = cals.length > 0 && cals[0].getEventsForDay(now).length > 0;
  return (wd === 7 || holi) ? 'hol' : wd === 6 ? 'sat' : 'wk';
}
function dayNo() { return Math.floor((Date.now() + 9 * 3600000) / 86400000); }

// getBus에서 호출: 2분 안에 도착하는 마을버스를 '지나간 시각'으로 기록
/* ---------------- 마을버스 시간 익히기: 아이패드가 쉬는 동안에도 서버가 직접 ----------------
 * 1분마다 실행(setupLearnTrigger로 한 번 설정). 아이패드가 최근 2분 안에 버스 정보를 불렀으면 건너뜀(중복 방지).
 * 마을버스가 다니지 않는 새벽(0~5시)에는 쉼. 동의과학대 두 정류장만 확인해서 가볍게. */
function learnTick() {
  try { morningPush(); } catch (e) {}   // 아침 8시 알림
  try { tripEveningPush(); } catch (e) {}   // 여행 출발 전날 저녁 8시 (Trip.gs)
  try { tennisPush(); } catch (e) {}   // 레슨 날 13:30에 아직 기록이 없으면
  try { frRegTick(); } catch (e) { console.error('매주 사는 것 실패: ' + e); }   // 그 요일 아침 6시 장보기에 (Fridge.gs)
  try { frWeeklyBackup(); } catch (e) { console.error('냉장고 백업 실패: ' + e); }   // 주 1회 새벽 4시 (Fridge.gs)
  var h = +Utilities.formatDate(new Date(), 'Asia/Seoul', 'H');
  if (h < 5) return;
  var cache = CacheService.getScriptCache(), last = +(cache.get('busCalled') || 0);
  if (Date.now() - last < 120000) return;
  var stops = [];
  for (var s = 0; s < BUS_STOPS.length; s++) {
    var cfg = BUS_STOPS[s];
    if (!cfg.showAll) continue;
    try {
      var items = bimsItems('stopArrByBstopid', { bstopid: bstopIdFor(cfg) }), arr = [];
      for (var i = 0; i < items.length; i++) {
        if (cfg.lines && cfg.lines.length && cfg.lines.indexOf(items[i].lineno) < 0) continue;
        arr.push({ line: items[i].lineno, min1: num(items[i].min1) });
      }
      stops.push({ name: cfg.name || cfg.ars, arrivals: arr, showAll: true });
    } catch (e) {}
  }
  if (stops.length) learnArrivals(stops);
}
function setupLearnTrigger() {
  var ts = ScriptApp.getProjectTriggers();
  for (var i = 0; i < ts.length; i++) if (ts[i].getHandlerFunction() === 'learnTick') ScriptApp.deleteTrigger(ts[i]);
  ScriptApp.newTrigger('learnTick').timeBased().everyMinutes(1).create();
  return '설정됨';
}

function learnArrivals(stops) {
  var cache = CacheService.getScriptCache(), toAdd = {};
  var nowMin = Math.floor(((Date.now() + 9 * 3600000) % 86400000) / 60000);
  var dt = null;
  for (var s = 0; s < stops.length; s++) {
    if (!stops[s].showAll) continue;
    for (var i = 0; i < stops[s].arrivals.length; i++) {
      var a = stops[s].arrivals[i];
      if (a.min1 === null || a.min1 > 2) continue;
      var k = stops[s].name + '|' + a.line;
      if (cache.get('seen_' + k)) continue;            // 같은 버스 중복 기록 방지
      cache.put('seen_' + k, '1', 360);
      if (!dt) dt = dayType();
      (toAdd[k + '|' + dt] = toAdd[k + '|' + dt] || []).push(nowMin + a.min1);
    }
  }
  var keys = Object.keys(toAdd);
  if (!keys.length) return;
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return;
  try {
    var props = learnProps_(), today = dayNo();
    for (var j = 0; j < keys.length; j++) {
      var pk = 'learn_' + keys[j], cur = props.getProperty(pk) || '', keep = [];
      var old = cur ? cur.split(',') : [];
      for (var o = 0; o < old.length; o++) if (today - parseInt(old[o].split('.')[0], 36) <= LEARN_DAYS) keep.push(old[o]);
      for (var m = 0; m < toAdd[keys[j]].length; m++) keep.push(today.toString(36) + '.' + toAdd[keys[j]][m].toString(36));
      props.setProperty(pk, keep.join(','));
    }
  } finally { lock.releaseLock(); }
}

// 기록을 모아 시간표 만들기: 3분 안에 모이는 기록끼리 묶고, 여러 날 반복된 시각만 남김
function getLearned() {
  var cache = CacheService.getScriptCache(), hit = cache.get('learned');
  if (hit) return JSON.parse(hit);
  var props = learnProps_().getProperties(), today = dayNo(), out = {}, stats = {};
  for (var pk in props) {
    if (pk.indexOf('learn_') !== 0 || pk === 'learn_moved') continue;
    var parts = pk.slice(6).split('|'), stop = parts[0], line = parts[1], dt = parts[2];
    var obs = props[pk].split(','), days = {}, mins = [];
    for (var i = 0; i < obs.length; i++) {
      var p = obs[i].split('.'), d = parseInt(p[0], 36), mm = parseInt(p[1], 36);
      if (today - d > LEARN_DAYS) continue;
      days[d] = 1; mins.push({ m: mm, d: d });
    }
    var D = Object.keys(days).length;
    (stats[stop + '|' + line] = stats[stop + '|' + line] || {})[dt] = D;
    if (D < (dt === 'wk' ? 3 : 2)) continue;            // 평일 3일, 주말·휴일 2일 이상 모여야 사용
    mins.sort(function (a, b) { return a.m - b.m; });
    var times = [], grp = [];
    function flush() {
      if (!grp.length) return;
      var gd = {}; for (var g = 0; g < grp.length; g++) gd[grp[g].d] = 1;
      if (Object.keys(gd).length >= Math.max(2, Math.ceil(D * 0.4))) {
        var mid = grp[Math.floor(grp.length / 2)].m;
        times.push(('0' + Math.floor(mid / 60)).slice(-2) + ':' + ('0' + mid % 60).slice(-2));
      }
      grp = [];
    }
    for (var k = 0; k < mins.length; k++) {
      if (grp.length && mins[k].m - grp[grp.length - 1].m > 3) flush();
      grp.push(mins[k]);
    }
    flush();
    if (times.length >= 5) (((out[stop] = out[stop] || {})[line] = out[stop][line] || {})[dt] = times.join(' '));
  }
  var result = { tables: out, days: stats };
  cache.put('learned', JSON.stringify(result), 3600);   // 1시간 캐시
  return result;
}

/* ---------------- 외출모드 (배터리·발열 줄이기) ----------------
 * wk: 평일, we: 주말·공휴일 외출 시간대 [시작시, 끝시] (끝이 작으면 다음 날까지)
 * ov: 직접 바꾼 것 { mode: 'away' | 'home', until: 이 시각(ms)까지 유지, 지나면 다시 자동 } */
var AWAY_DEFAULT = { wk: [[10, 16], [23, 6]], we: [[23, 6]], ov: null };

function getAway() {
  var raw = PropertiesService.getScriptProperties().getProperty('away');
  var a = raw ? JSON.parse(raw) : JSON.parse(JSON.stringify(AWAY_DEFAULT));
  if (a.ov && a.ov.until && a.ov.until < Date.now()) a.ov = null;
  return a;
}
function parseRanges(s) {   // "10-16,23-6" → [[10,16],[23,6]]
  var out = [], parts = String(s || '').split(',');
  for (var i = 0; i < parts.length && out.length < 4; i++) {
    var m = parts[i].match(/^\s*(\d{1,2})\s*-\s*(\d{1,2})\s*$/);
    if (!m) continue;
    var a = +m[1], b = +m[2];
    if (a >= 0 && a <= 23 && b >= 0 && b <= 24 && a !== b) out.push([a, b % 24]);
  }
  return out;
}
function setAway(p) {
  var a = getAway();
  if (p.mode === 'away' || p.mode === 'home') a.ov = { mode: p.mode, until: +p.until || 0, by: String(p.who || '').slice(0, 10), at: Utilities.formatDate(new Date(), 'Asia/Seoul', 'M/d HH:mm') };
  else if (p.mode === 'auto') a.ov = null;
  if (p.wk !== undefined) a.wk = parseRanges(p.wk);
  if (p.we !== undefined) a.we = parseRanges(p.we);
  PropertiesService.getScriptProperties().setProperty('away', JSON.stringify(a));
  return a;
}

/* ---------------- 가족 공지 (휴대폰에서 보내면 대시보드 맨 위에 표시) ----------------
 * 휴대폰에서 ?type=memo&token=... 주소를 열면 보내기 화면이 나옵니다. (홈 화면에 추가해 두면 편해요)
 * 공지는 1건만 띄우고(새로 보내면 바뀜), 정한 기간이 지나면 저절로 사라집니다. */
var NOTICE_MAX = 1;   // 공지는 1건만: 새로 보내면 이전 공지를 바꿈

function noticeList() {
  var raw = PropertiesService.getScriptProperties().getProperty('notices'), now = Date.now();
  var list = raw ? JSON.parse(raw) : [];
  return list.filter(function (n) { return !n.until || n.until > now; });
}
function saveNotices(list) { PropertiesService.getScriptProperties().setProperty('notices', JSON.stringify(list.slice(0, NOTICE_MAX))); }

// 대시보드용
function getNotices() { return { notices: noticeList() }; }

// 보내기 화면에서 호출 (토큰 확인)
function addNotice(token, text, who, days, ring) {
  if (token !== TOKEN) throw new Error('권한이 없어요');
  text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 60);
  if (!text) throw new Error('내용을 적어 주세요');
  var now = new Date(), until = 0;
  if (days > 0) {   // 오늘까지(1) / N일 동안: 그날 밤 12시에 끝남
    var end = new Date(Utilities.formatDate(now, 'Asia/Seoul', "yyyy-MM-dd'T'00:00:00") + '+09:00');
    until = end.getTime() + days * 86400000;
  }
  var list = noticeList();
  list.unshift({ id: String(now.getTime()), text: text, who: String(who || '').trim().slice(0, 10),
                 at: Utilities.formatDate(now, 'Asia/Seoul', 'M/d HH:mm'), until: until, ring: ring > 0 ? ring : 0 });   // ring: 아이패드가 소리로 알릴 시각
  saveNotices(list);
  return noticeList();
}
function removeNotice(token, id) {
  if (token !== TOKEN) throw new Error('권한이 없어요');
  saveNotices(noticeList().filter(function (n) { return n.id !== id; }));
  return noticeList();
}
// 아이패드에서 '확인'을 누르면 확인한 시각을 남김 (보낸 사람 휴대폰에 표시)
function ackNotice(id) {
  var list = noticeList();
  for (var i = 0; i < list.length; i++) if (list[i].id === id && !list[i].ack) list[i].ack = Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH:mm');
  saveNotices(list);
  return noticeList();
}
function listNotices(token) { if (token !== TOKEN) throw new Error('권한이 없어요'); return noticeList(); }

function noticePage(token) {
  var html = HtmlService.createHtmlOutput(NOTICE_HTML.replace('__TOKEN__', JSON.stringify(token)))
    .setTitle('대시보드 공지 보내기');
  html.addMetaTag('viewport', 'width=device-width, initial-scale=1');
  return html;
}

var NOTICE_HTML = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>' +
  'body{margin:0;padding:20px 18px 40px;background:#EDF1F6;color:#1B2433;font:16px/1.5 -apple-system,"Apple SD Gothic Neo",sans-serif}' +
  'h1{font-size:22px;margin:4px 0 4px}p.sub{margin:0 0 18px;color:#5E6A7D;font-size:14px}' +
  '.card{background:#fff;border-radius:14px;padding:16px;margin-bottom:16px}' +
  'textarea,input{width:100%;box-sizing:border-box;border:0;background:#EDF1F6;border-radius:10px;padding:12px;font:inherit;color:inherit}' +
  'textarea{height:84px;resize:none}label{display:block;font-size:13px;color:#5E6A7D;margin:12px 0 6px}' +
  '.days{display:flex;gap:8px}.days button{flex:1;border:0;border-radius:10px;padding:10px 0;background:#EDF1F6;font:inherit;color:#1B2433}' +
  '.days button.on{background:#1B2433;color:#fff}' +
  '.send{width:100%;margin-top:16px;border:0;border-radius:12px;padding:14px;background:#2F6FE0;color:#fff;font:600 17px/1 inherit}' +
  '.n{display:flex;align-items:center;padding:10px 0}.n+.n{border-top:1px solid rgba(27,36,51,.08)}' +
  '.n div{flex:1}.n small{display:block;color:#5E6A7D;font-size:12px}.n button{border:0;background:none;color:#D23F3F;font:inherit;padding:6px}' +
  '.msg{color:#5E6A7D;font-size:14px;min-height:20px;margin-top:10px}.cnt{float:right;color:#5E6A7D}' +
  '</style></head><body>' +
  '<h1>대시보드 공지 보내기</h1><p class="sub">보내면 거실 아이패드 맨 위에 바로 떠요. 공지는 1건만 보이고, 새로 보내면 바뀌어요.</p>' +
  '<div class="card"><textarea id="t" maxlength="60" placeholder="예: 오늘 저녁은 외식해요"></textarea>' +
  '<label>보내는 사람 <span class="cnt" id="c">0/60</span></label><input id="w" maxlength="10" placeholder="예: 엄마">' +
  '<label>보여 줄 기간</label><div class="days"><button data-d="1" class="on">오늘만</button><button data-d="3">3일</button><button data-d="7">일주일</button><button data-d="0">지울 때까지</button></div>' +
  '<button class="send" id="s">보내기</button><div class="msg" id="m"></div></div>' +
  '<div class="card"><b>지금 떠 있는 공지</b><div id="l"></div></div>' +
  '<script>var TOKEN=__TOKEN__,days=1;' +
  'var w=document.getElementById("w");try{w.value=localStorage.getItem("who")||""}catch(e){}' +
  'document.getElementById("t").oninput=function(){document.getElementById("c").textContent=this.value.length+"/60"};' +
  '[].forEach.call(document.querySelectorAll(".days button"),function(b){b.onclick=function(){[].forEach.call(document.querySelectorAll(".days button"),function(x){x.className=""});b.className="on";days=+b.getAttribute("data-d")}});' +
  'function esc(s){return String(s).replace(/[&<>]/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;"}[c]})}' +
  'function show(list){var h="";list.forEach(function(n){h+="<div class=n><div>"+esc(n.text)+"<small>"+(n.who?esc(n.who)+" · ":"")+n.at+(n.until?"":" · 지울 때까지")+"</small></div><button data-id=\\""+n.id+"\\">지우기</button></div>"});' +
  'var l=document.getElementById("l");l.innerHTML=h||"<div class=msg>없어요</div>";[].forEach.call(l.querySelectorAll("button"),function(b){b.onclick=function(){google.script.run.withSuccessHandler(show).removeNotice(TOKEN,b.getAttribute("data-id"))}})}' +
  'document.getElementById("s").onclick=function(){var t=document.getElementById("t"),m=document.getElementById("m");if(!t.value.trim()){m.textContent="내용을 적어 주세요";return}' +
  'try{localStorage.setItem("who",w.value)}catch(e){}m.textContent="보내는 중…";' +
  'google.script.run.withSuccessHandler(function(list){t.value="";document.getElementById("c").textContent="0/60";m.textContent="보냈어요. 1분 안에 아이패드에 떠요.";show(list)})' +
  '.withFailureHandler(function(e){m.textContent="보내지 못했어요: "+e.message}).addNotice(TOKEN,t.value,w.value,days)};' +
  'google.script.run.withSuccessHandler(show).listNotices(TOKEN);</script></body></html>';

/* ---------------- 날씨 음성 브리핑 (Gemini TTS): 오늘 / 이번 주 ----------------
 * 매일 아침 6시에 그날의 최신 예보로 두 가지를 새로 만듭니다.
 *  - 오늘 브리핑: 오늘 하루 (시간대별 기온, 비 오는 시간, 미세먼지, 옷차림, 내일 미리보기)
 *  - 이번 주 브리핑: 오늘부터 (다음) 일요일까지
 * 예보는 날마다 바뀌므로 매일 다시 만들어 늘 최신 내용을 듣게 합니다. */
var GEMINI_KEY = KEYS_.getProperty('GEMINI_KEY') || '';   // 구글 AI Studio에서 받은 키
var TTS_MODELS = ['gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts', 'gemini-2.5-flash-preview-tts'];
var TTS_VOICE = 'Kore';
var WX_LAT = 35.17, WX_LON = 129.06;

function deg(t) { return t < 0 ? '영하 ' + (-t) + '도' : t + '도'; }
function isWet(c) { return (c >= 51 && c <= 67) || (c >= 71 && c <= 77) || (c >= 80 && c <= 86) || c >= 95; }
function wxKo(c) {
  if (c === 0) return '맑아요';
  if (c <= 2) return '구름이 조금 껴요';
  if (c === 3) return '흐려요';
  if (c === 45 || c === 48) return '안개가 껴요';
  if (c >= 51 && c <= 57) return '이슬비가 조금 내려요';
  if (c >= 61 && c <= 67) return c >= 63 ? '비가 와요' : '약한 비가 와요';
  if (c >= 71 && c <= 77) return '눈이 와요';
  if (c >= 80 && c <= 82) return '소나기가 내려요';
  if (c === 85 || c === 86) return '눈이 와요';
  if (c >= 95) return '천둥 번개를 동반한 비가 와요';
  return '흐려요';
}
function hourKo(h) { return (h === 0 || h === 24) ? '밤 12시' : h < 12 ? '오전 ' + h + '시' : h === 12 ? '낮 12시' : '오후 ' + (h - 12) + '시'; }
function forecast(days) {
  var u = 'https://api.open-meteo.com/v1/forecast?latitude=' + WX_LAT + '&longitude=' + WX_LON +
          '&hourly=temperature_2m,apparent_temperature,precipitation_probability,weather_code' +
          '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max' +
          '&timezone=Asia%2FSeoul&forecast_days=' + days;
  return JSON.parse(UrlFetchApp.fetch(u).getContentText());
}

// 오늘 하루 원고
function dayBriefingText() {
  var f = forecast(2), h = f.hourly, d = f.daily, now = new Date();
  var hr = +Utilities.formatDate(now, 'Asia/Seoul', 'H');
  var WK = ['일', '월', '화', '수', '목', '금', '토'];
  var p = d.time[0].split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]);
  var L = [(hr < 11 ? '좋은 아침이에요. ' : '안녕하세요. ') + (+p[1]) + '월 ' + (+p[2]) + '일 ' + WK[dt.getDay()] + '요일, 오늘 부산 날씨예요.'];
  var hi = Math.round(d.temperature_2m_max[0]), lo = Math.round(d.temperature_2m_min[0]);
  var t8 = Math.round(h.temperature_2m[8]), a8 = Math.round(h.apparent_temperature[8]), t21 = Math.round(h.temperature_2m[21]);
  L.push('오늘은 대체로 ' + wxKo(d.weather_code[0]) + '.');
  L.push('아침 8시 기온은 ' + deg(t8) + (a8 <= t8 - 3 ? ', 바람 때문에 체감 온도는 ' + deg(a8) + '예요.' : '예요.') +
         ' 낮 최고 기온은 ' + deg(hi) + ', 밤 9시쯤엔 ' + deg(t21) + '까지 내려가요.');
  // 비 오는 시간대 (6시~23시, 확률 50% 이상)
  var wet = [], maxPop = 0;
  // 낮에 만들면 지금 이후 시간만 봄
  for (var i = Math.max(6, hr); i <= 23; i++) { var pp = h.precipitation_probability[i] || 0; if (pp > maxPop) maxPop = pp; if (pp >= 50) wet.push(i); }
  if (wet.length) {
    var s = wet[0], e = wet[wet.length - 1];
    L.push('비 소식이 있어요. ' + (s === e ? hourKo(s) + '쯤' : hourKo(s) + '부터 ' + hourKo(e + 1) + ' 사이') +
           ', 확률은 최대 ' + Math.round(maxPop / 10) * 10 + '퍼센트예요. 우산 꼭 챙기세요.');
  } else if (maxPop >= 30) L.push('비 올 확률은 최대 ' + Math.round(maxPop / 10) * 10 + '퍼센트라, 작은 우산이 있으면 든든해요.');
  else L.push('비 소식은 없어요.');
  try {
    var aq = JSON.parse(UrlFetchApp.fetch('https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + WX_LAT + '&longitude=' + WX_LON +
             '&hourly=pm10,pm2_5&timezone=Asia%2FSeoul&forecast_days=1').getContentText()).hourly;
    var p10 = 0, p25 = 0, n = 0;
    for (var k = 8; k <= 20; k++) if (aq.pm10[k] !== null) { p10 += aq.pm10[k]; p25 += aq.pm2_5[k]; n++; }
    if (n) {
      p10 /= n; p25 /= n;
      var g = Math.max(p10 <= 30 ? 0 : p10 <= 80 ? 1 : p10 <= 150 ? 2 : 3, p25 <= 15 ? 0 : p25 <= 35 ? 1 : p25 <= 75 ? 2 : 3);
      L.push('미세먼지는 ' + ['좋음', '보통', '나쁨', '매우 나쁨'][g] + (g >= 2 ? '이에요. 외출할 땐 마스크를 챙기세요.' : '이에요.'));
    }
  } catch (e) {}
  L.push('옷차림은 ' + (hi <= 5 ? '두꺼운 패딩을' : hi <= 11 ? '코트나 두꺼운 외투를' : hi <= 16 ? '가벼운 겉옷을' : hi <= 22 ? '얇은 겉옷 하나를' : '가벼운 옷차림을') + ' 추천해요.');
  L.push('내일은 ' + wxKo(d.weather_code[1]) + '. 기온은 ' + deg(Math.round(d.temperature_2m_min[1])) + '에서 ' + deg(Math.round(d.temperature_2m_max[1])) + '예요.');
  L.push('오늘도 좋은 하루 보내세요.');
  return { kind: 'day', title: '오늘', text: L.join('\n') };
}

// 오늘부터 (다음) 일요일까지 원고
function weekBriefingText() {
  var now = new Date(), wdn = +Utilities.formatDate(now, 'Asia/Seoul', 'u') % 7;   // 0=일
  var n = wdn === 0 ? 8 : 8 - wdn;                                                  // 일요일이면 다음 주 일요일까지
  var d = forecast(Math.min(n, 16)).daily;
  var WK = ['일', '월', '화', '수', '목', '금', '토'];
  var L = ['안녕하세요, 오늘부터 ' + (wdn === 0 ? '다음 주' : '이번 주') + ' 일요일까지 부산 날씨를 알려 드릴게요.'], rainy = [], coldest = null;
  for (var i = 0; i < n && i < d.time.length; i++) {
    var p = d.time[i].split('-'), dt = new Date(+p[0], +p[1] - 1, +p[2]);
    var wd = WK[dt.getDay()] + '요일';
    var day = i === 0 ? '오늘 ' + (+p[1]) + '월 ' + (+p[2]) + '일' : i === 1 ? '내일 ' + wd : (+p[2]) + '일 ' + wd;
    var c = d.weather_code[i], hi = Math.round(d.temperature_2m_max[i]), lo = Math.round(d.temperature_2m_min[i]);
    var pop = d.precipitation_probability_max[i] || 0, wind = d.wind_speed_10m_max[i] || 0;
    var s = day + '은 ' + wxKo(c) + '. 기온은 ' + deg(lo) + '에서 ' + deg(hi) + '예요.';
    if (isWet(c) && pop >= 60) s += ' 비 올 확률은 ' + Math.round(pop / 10) * 10 + '퍼센트예요.';
    if (wind >= 24) s += ' 바람이 조금 강해요.';
    L.push(s);
    if (isWet(c) && pop >= 50) rainy.push(i === 0 ? '오늘' : i === 1 ? '내일' : wd);
    if (i > 0 && (!coldest || lo < coldest.lo)) coldest = { wd: i === 1 ? '내일' : wd, lo: lo };
  }
  var tail = [];
  if (rainy.length) tail.push(rainy.join(', ') + '에는 우산을 챙기세요');
  if (coldest && coldest.lo <= 3) tail.push('가장 추운 날은 ' + coldest.wd + '로, 아침 기온이 ' + deg(coldest.lo) + '까지 내려가요');
  L.push((tail.length ? '정리하면, ' + tail.join('. 그리고 ') + '. ' : '') + '건강한 한 주 보내세요.');
  return { kind: 'week', title: '이번 주', text: L.join('\n') };
}

// Gemini로 음성 만들기 → WAV 바이트
function ttsWav(text) {
  var prompt = text;   // 지시문을 붙이면 그것까지 읽어 버려서 원고만 보냄
  var lastErr = '';
  for (var m = 0; m < TTS_MODELS.length; m++) {
    var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + TTS_MODELS[m] + ':generateContent', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-goog-api-key': GEMINI_KEY },
      payload: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseModalities: ['AUDIO'],
          speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: TTS_VOICE } } } }
      })
    });
    var code = res.getResponseCode(), body = res.getContentText();
    if (code !== 200) { lastErr = TTS_MODELS[m] + ' ' + code + ' ' + body.slice(0, 300); continue; }
    var part = JSON.parse(body).candidates[0].content.parts[0].inlineData;
    var mm = /rate=(\d+)/.exec(part.mimeType || ''), rate = mm ? +mm[1] : 24000;
    return { bytes: pcmToWav(cleanTail(Utilities.base64Decode(part.data), rate), rate), model: TTS_MODELS[m] };
  }
  throw new Error('음성 생성 실패: ' + lastErr);
}

// 끝부분 잡음(치지직) 없애기: 말소리가 끝난 지점 0.25초 뒤에서 자르고 0.15초 동안 소리를 줄임
function cleanTail(pcm, rate) {
  var n = Math.floor(pcm.length / 2), win = Math.floor(rate * 0.02), rms = [], mx = 0;
  for (var w = 0; w * win < n; w++) {
    var sum = 0, cnt = 0;
    for (var i = w * win; i < Math.min(n, (w + 1) * win); i++) { var v = (pcm[2 * i + 1] << 8) | (pcm[2 * i] & 255); sum += v * v; cnt++; }
    var r = Math.sqrt(sum / cnt); rms.push(r); if (r > mx) mx = r;
  }
  var last = rms.length - 1;
  while (last > 0 && rms[last] < mx * 0.12) last--;
  var end = Math.min(n, (last + 1) * win + Math.floor(rate * 0.25)), fade = Math.floor(rate * 0.15);
  var out = pcm.slice(0, end * 2);
  for (var j = Math.max(0, end - fade); j < end; j++) {
    var g = (end - j) / fade, s = Math.round(((out[2 * j + 1] << 8) | (out[2 * j] & 255)) * g), lo = s & 255;
    out[2 * j] = lo > 127 ? lo - 256 : lo; out[2 * j + 1] = s >> 8;
  }
  return out;
}

function pcmToWav(pcm, rate) {
  var len = pcm.length, h = [];
  function str(s) { for (var i = 0; i < s.length; i++) h.push(s.charCodeAt(i)); }
  function u32(n) { h.push(n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >>> 24) & 255); }
  function u16(n) { h.push(n & 255, (n >> 8) & 255); }
  str('RIFF'); u32(36 + len); str('WAVE'); str('fmt '); u32(16); u16(1); u16(1);
  u32(rate); u32(rate * 2); u16(2); u16(16); str('data'); u32(len);
  for (var k = 0; k < h.length; k++) if (h[k] > 127) h[k] -= 256;   // Apps Script 바이트는 -128~127
  return h.concat(pcm);
}

function briefFolder() {
  var it = DriveApp.getFoldersByName('홈 대시보드');
  return it.hasNext() ? it.next() : DriveApp.createFolder('홈 대시보드');
}

// 원고 → 음성 → 드라이브 저장 (같은 종류의 지난 파일은 휴지통으로: 늘 종류별 1개만 남음)
function makeBriefing(kind) {
  var b = kind === 'week' ? weekBriefingText() : dayBriefingText(), props = PropertiesService.getScriptProperties();
  var info = { kind: b.kind, title: b.title, text: b.text, updated: Utilities.formatDate(new Date(), 'Asia/Seoul', 'M/d HH:mm'),
               date: Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), id: '', model: '', error: '' };
  // 음성 만들기가 오래 걸리거나 멈춰도 원고는 먼저 최신으로 (아이패드는 음성이 없으면 기본 음성으로 읽음)
  props.setProperty('brief_info_' + b.kind, JSON.stringify(info));
  try {
    var audio = ttsWav(b.text);
    var old = props.getProperty('brief_id_' + b.kind);
    if (old) { try { DriveApp.getFileById(old).setTrashed(true); } catch (e) {} }
    var f = briefFolder().createFile(Utilities.newBlob(audio.bytes, 'audio/wav', (b.kind === 'week' ? '이번 주' : '오늘') + ' 날씨 브리핑.wav'));
    info.id = f.getId(); info.model = audio.model;
    props.setProperty('brief_id_' + b.kind, info.id);
  } catch (e) { info.error = String(e.message || e); }   // 실패하면 아이패드 기본 음성으로 원고를 읽음
  props.setProperty('brief_info_' + b.kind, JSON.stringify(info));
  Logger.log(JSON.stringify(info));
  return info;
}

// 낮 12시·저녁 6시: 오늘 브리핑만 최신 예보로 다시 (화면 날씨와 어긋나지 않게)
function refreshDayBriefing() { try { return makeBriefing('day'); } catch (e) { briefErr('day', e); } }
function briefErr(kind, e) { PropertiesService.getScriptProperties().setProperty('brief_err', Utilities.formatDate(new Date(), 'Asia/Seoul', 'M/d HH:mm') + ' ' + kind + ' ' + String(e && e.message || e).slice(0, 300)); }

// 매일 아침 실행: 오늘 + 이번 주 브리핑 새로 만들기
function makeDailyBriefings() {
  // 예전 주간 전용 파일 정리 (처음 한 번)
  var props = PropertiesService.getScriptProperties(), oldId = props.getProperty('brief_id');
  if (oldId) { try { DriveApp.getFileById(oldId).setTrashed(true); } catch (e) {} props.deleteProperty('brief_id'); props.deleteProperty('brief_info'); }
  var out = {};
  try { out.day = makeBriefing('day'); } catch (e) { briefErr('day', e); }   // 하나가 실패해도 다른 하나는 만들기
  try { out.week = makeBriefing('week'); } catch (e) { briefErr('week', e); }
  return out;
}

// 음성 파일을 base64로 (드라이브 링크는 브라우저에서 바로 재생되지 않아서)
function getBriefAudio(kind) {
  var id = PropertiesService.getScriptProperties().getProperty('brief_id_' + (kind === 'week' ? 'week' : 'day'));
  if (!id) return { error: 'no audio' };
  return { kind: kind, id: id, data: Utilities.base64Encode(DriveApp.getFileById(id).getBlob().getBytes()) };
}

// 저장된 브리핑이 오늘 것이 아니면(예약 실행이 실패한 날) 원고만 바로 만들어 줌 → 지난 날 브리핑을 읽는 일이 없게
function getBrief() {
  var props = PropertiesService.getScriptProperties(), today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'), out = {};
  ['day', 'week'].forEach(function (k) {
    var raw = props.getProperty('brief_info_' + k), info = raw ? JSON.parse(raw) : null;
    if (info && (info.date === today || (!info.date && String(info.updated).split(' ')[0] === Utilities.formatDate(new Date(), 'Asia/Seoul', 'M/d')))) { out[k] = info; return; }
    var cache = CacheService.getScriptCache(), hit = cache.get('brief_tmp_' + k + today);
    if (hit) { out[k] = JSON.parse(hit); return; }
    try {
      var b = k === 'week' ? weekBriefingText() : dayBriefingText();
      out[k] = { kind: b.kind, title: b.title, text: b.text, updated: Utilities.formatDate(new Date(), 'Asia/Seoul', 'M/d HH:mm'), date: today, id: '', model: '', error: 'text only' };
      cache.put('brief_tmp_' + k + today, JSON.stringify(out[k]), 600);
    } catch (e) { out[k] = null; }
  });
  out.err = props.getProperty('brief_err') || '';
  return out;
}

// 편집기에서 테스트용: 오늘 브리핑만 다시 만들기
function makeDayBriefingNow() { return makeBriefing('day'); }

// 한 번만 실행: 매일 6시(오늘+주간), 12시·18시(오늘) 자동 생성 예약 + 지금 바로 만들어 보기
function setupBriefings() {
  var ts = ScriptApp.getProjectTriggers();
  for (var i = 0; i < ts.length; i++) {
    var fn = ts[i].getHandlerFunction();
    if (fn === 'makeBriefing' || fn === 'makeDailyBriefings' || fn === 'refreshDayBriefing') ScriptApp.deleteTrigger(ts[i]);
  }
  ScriptApp.newTrigger('makeDailyBriefings').timeBased().everyDays(1).atHour(6).inTimezone('Asia/Seoul').create();
  ScriptApp.newTrigger('refreshDayBriefing').timeBased().everyDays(1).atHour(12).inTimezone('Asia/Seoul').create();
  ScriptApp.newTrigger('refreshDayBriefing').timeBased().everyDays(1).atHour(18).inTimezone('Asia/Seoul').create();
  return makeDailyBriefings();
}

/* 설정 확인용: 편집기에서 이 함수를 실행하면 로그에 결과가 나와요 */
function testAll() {
  Logger.log(JSON.stringify(getYearStats()).slice(0, 600));
  Logger.log(JSON.stringify(getCalendar()).slice(0, 600));
  Logger.log(JSON.stringify(getBus()).slice(0, 1500));
}
function testSubway() {
  var urls = [
    'http://data.humetro.busan.kr/voc/api/open_api_process.tnn?serviceKey=' + BUS_KEY + '&act=json&scode=120&day=1&updown=0',
    'https://apis.data.go.kr/6260000/BusanSubwayTimetable/getTimetable?serviceKey=' + BUS_KEY + '&scode=120&day=1&updown=0&resultType=json'
  ];
  urls.forEach(function (u) {
    try { var r = UrlFetchApp.fetch(u, { muteHttpExceptions: true }); Logger.log(r.getResponseCode() + ' ' + u.split('?')[0] + ' :: ' + r.getContentText().slice(0, 400)); }
    catch (e) { Logger.log('ERR ' + u.split('?')[0] + ' ' + e); }
  });
}
function testCal() {
  CalendarApp.getAllCalendars().forEach(function (c) { Logger.log(c.getName() + ' | owned=' + c.isOwnedByMe() + ' | hidden=' + c.isHidden() + ' | id=' + c.getId().slice(0, 12)); });
}
function testPush() {
  var fakes = ['https://web.push.apple.com/QTEST_invalid_device_token', 'https://fcm.googleapis.com/fcm/send/fake123:APA91bFAKE'];
  fakes.forEach(function (f) { addPushSub(f, 'test'); });
  fakes.forEach(function (f) { Logger.log(f.slice(8, 30) + ' ' + JSON.stringify(sendPush(f))); delPushSub(f); });
}

/* ---------------- 가정통신문 → 아이 준비물 (공지 보내기 화면에서 사진 올림) ----------------
 * 사진은 읽기만 하고 저장하지 않음. 정리된 항목만 'kidprep'에 남김.
 * 일정(행사)이 있는 항목만 가족 캘린더에 '지안 ...' 일정으로 넣음. */
var KID_NAME = '지안';
var KID_CLASS = '만 4세';   // 가정통신문에서 이 연령(반) 내용만 뽑음
var LETTER_TAG = '(가정통신문에서 추가)';
var LETTER_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
function doPost(e) {
  var p = {};
  try { p = JSON.parse(e.postData.contents); } catch (err) { return jsonOut({ error: '요청을 읽지 못했어요' }); }
  if (p.token !== TOKEN) return jsonOut({ error: 'unauthorized' });
  try {
    if (p.type === 'readletter') return jsonOut(readLetter(p.image, p.mime));
    if (p.type === 'fridgeread') return jsonOut(frReadAi(p));     // 냉장고 앱 사진·주문내역·영수증 읽기 (Fridge.gs)
    if (p.type === 'fridgesave') return jsonOut(frSaveAi(p));
    if (p.type === 'subscribe') return jsonOut(addPushSub(p.endpoint, p.who));
    if (p.type === 'setchime') return jsonOut(setChimeMine(p.data, p.mime));
    if (p.type === 'unsubscribe') return jsonOut(delPushSub(p.endpoint));
    if (p.type === 'saveprep') { var sv = savePrep(p.items || []); return jsonOut({ prep: sv.prep, cal: sv.cal }); }
    if (p.type === 'tripsave') return jsonOut(tripSave(p.trip));   // Trip.gs (휴대폰에서 고친 여행 일정)
    if (p.type === 'spotsave') return jsonOut(spotSave(p.spots, p.ask, p.error));   // Trip.gs (🪴 가 볼 곳 넣기)
    if (p.type === 'triparrive') return jsonOut(tripArrive(p));   // Trip.gs (장소에 도착한 시각)
    if (p.type === 'tripfound') return jsonOut(tripFound(p));     // Trip.gs (맥 스튜디오가 찾은 여행 추천)
    if (p.type === 'insta' || p.picks) return jsonOut(instaPost(p));   // 맥 스튜디오의 인스타 반응할 글 (Insta.gs)
    if (p.type === 'write') { try { return jsonOut(writePost(p)); } catch (we) { return jsonOut({ error: String(we && we.message || we) }); } }   // Write.gs
    return jsonOut({ error: '알 수 없는 요청' });
  } catch (err) { return jsonOut({ error: String(err) }); }
}
function jsonOut(d) { return ContentService.createTextOutput(JSON.stringify(d)).setMimeType(ContentService.MimeType.JSON); }

function readLetter(b64, mime) {
  if (!b64) throw new Error('사진이 없어요');
  var today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd (E)');
  var prompt = '유치원 가정통신문/일정표 사진이에요. 오늘은 ' + today + '. 아이가 챙기거나 부모가 해야 할 것을 날짜별로 뽑아 주세요.\n' +
    '- kind: 행사·수업·견학처럼 그날 일정이면 "event", 동의서·회비·신청처럼 기한까지 낼 것이면 "due"\n' +
    '- date: YYYY-MM-DD (연도가 없으면 오늘 이후 가장 가까운 날). 모르면 ""\n' +
    '- time: 시작 시각 HH:MM, 없으면 ""\n' +
    '- title: 짧게 (예: "가을 소풍", "참여수업 동의서 제출")\n' +
    '- prep: 챙길 준비물을 짧은 낱말로 (예: ["도시락","물통","돗자리"]). 없으면 []\n' +
    '- note: 꼭 알아야 할 한 줄(복장, 등원 시간 변경 등), 없으면 ""\n' +
    '- 아이는 ' + KID_CLASS + ' 반이에요. 연령·반별로 내용이 나뉘어 있으면 ' + KID_CLASS + ' 내용과 전체(모든 연령) 대상 내용만 넣고, 다른 연령(만 3세, 만 5세 등) 내용은 빼 주세요.\n' +
    '사진에 없는 내용은 지어내지 마세요. 매일 하는 일반 안내는 빼 주세요.';
  var schema = { type: 'OBJECT', properties: { items: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
    kind: { type: 'STRING', enum: ['event', 'due'] }, date: { type: 'STRING' }, time: { type: 'STRING' }, title: { type: 'STRING' },
    prep: { type: 'ARRAY', items: { type: 'STRING' } }, note: { type: 'STRING' } }, required: ['kind', 'date', 'title', 'prep'] } } }, required: ['items'] };
  var lastErr = '';
  for (var m = 0; m < LETTER_MODELS.length; m++) {
    var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + LETTER_MODELS[m] + ':generateContent', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-goog-api-key': GEMINI_KEY },
      payload: JSON.stringify({ contents: [{ parts: [{ inlineData: { mimeType: mime || 'image/jpeg', data: b64 } }, { text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.1, thinkingConfig: { thinkingLevel: 'minimal' } } })
    });
    var code = res.getResponseCode(), body = res.getContentText();
    if (code !== 200) { lastErr += LETTER_MODELS[m] + ' ' + code + ' ' + body.slice(0, 160) + ' | '; continue; }
    var txt = JSON.parse(body).candidates[0].content.parts[0].text;
    var items = (JSON.parse(txt).items || []).map(function (it) {
      return { kind: it.kind === 'due' ? 'due' : 'event', date: /^\d{4}-\d\d-\d\d$/.test(it.date || '') ? it.date : '',
               time: /^\d\d?:\d\d$/.test(it.time || '') ? it.time : '', title: String(it.title || '').slice(0, 40),
               prep: (it.prep || []).map(String).slice(0, 12), note: String(it.note || '').slice(0, 60) };
    });
    return { items: items, model: LETTER_MODELS[m] };
  }
  throw new Error('사진 읽기 실패: ' + lastErr);
}

function prepList() {
  var raw = PropertiesService.getScriptProperties().getProperty('kidprep'), list = raw ? JSON.parse(raw) : [];
  var today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  return list.filter(function (x) { return !x.done && x.date >= today; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
}
function famCal() {
  for (var i = 0; i < INCLUDE_CALENDARS.length; i++) { var c = CalendarApp.getCalendarsByName(INCLUDE_CALENDARS[i]); if (c.length) return c[0]; }
  return CalendarApp.getDefaultCalendar();
}
// 확인한 항목 저장: 일정(event)이고 '캘린더에 넣기'면 가족 캘린더에도 '지안 제목'으로 추가
function savePrep(items) {
  var list = prepList(), cal = null, now = Date.now(), calRes = { fam: 0, mine: 0, fail: 0 };
  for (var i = 0; i < items.length && i < 20; i++) {
    var it = items[i];
    if (!/^\d{4}-\d\d-\d\d$/.test(it.date || '') || !String(it.title || '').trim()) continue;
    var x = { id: String(now + i), kind: it.kind === 'due' ? 'due' : 'event', date: it.date, time: /^\d\d?:\d\d$/.test(it.time || '') ? it.time : '',
              title: String(it.title).trim().slice(0, 40), prep: (it.prep || []).map(function (s) { return String(s).trim(); }).filter(String).slice(0, 12),
              note: String(it.note || '').slice(0, 60) };
    if (x.kind === 'event' && it.cal) {
      // 가족 캘린더에 쓰기 권한이 없으면(공유받은 캘린더) 내 캘린더에 넣음 → 대시보드는 표시로 찾아서 함께 보여 줌
      var desc = (x.prep.length ? '준비물: ' + x.prep.join(', ') + '\n' : '') + (x.note ? x.note + '\n' : '') + LETTER_TAG;
      var cals = [famCal(), CalendarApp.getDefaultCalendar()], done = false;
      for (var c = 0; c < cals.length && !done; c++) {
        try {
          var ev;
          if (x.time) { var st = new Date(x.date + 'T' + ('0' + x.time).slice(-5) + ':00+09:00'); ev = cals[c].createEvent(KID_NAME + ' ' + x.title, st, new Date(st.getTime() + 3600000), { description: desc }); }
          else ev = cals[c].createAllDayEvent(KID_NAME + ' ' + x.title, new Date(x.date + 'T00:00:00+09:00'), { description: desc });
          x.ev = ev.getId(); done = true; calRes[c === 0 ? 'fam' : 'mine']++;
        } catch (err) {}
      }
      if (!done) calRes.fail++;
    }
    list.push(x);   // 일정·준비물·제출할 것 모두 준비물 칸에
  }
  PropertiesService.getScriptProperties().setProperty('kidprep', JSON.stringify(list.slice(-40)));
  return { prep: prepList(), cal: calRes };
}
function delPrep(id) {
  var raw = PropertiesService.getScriptProperties().getProperty('kidprep'), list = raw ? JSON.parse(raw) : [];
  list = list.filter(function (x) { return x.id !== id; });
  PropertiesService.getScriptProperties().setProperty('kidprep', JSON.stringify(list));
  return prepList();
}

/* ---------------- 지안 테니스 레슨 횟수 (4회권) ----------------
 * 기록: 'pay'(새 4회권, base=그 전에 이미 쓴 횟수), 'came'(다녀옴, 날짜), 'skip'(빠짐, 날짜). 마지막 pay 뒤의 came 수 + base = 쓴 횟수.
 * 레슨은 보통 토요일 12시. 다른 날 가도 그 날짜로 'came'을 남기면 됨. */
var TENNIS_SIZE = 4, TENNIS_DOW = 6, TENNIS_TIME = '12:00';
function tennisLog() {
  var raw = PropertiesService.getScriptProperties().getProperty('tennis');
  if (raw) return JSON.parse(raw);
  // 처음: 12/12(토)에 4회차까지 다녀옴 (앞의 3회는 날짜 모름)
  return [{ k: 'pay', d: '', base: 3, size: TENNIS_SIZE, at: 1 }, { k: 'came', d: '2026-12-12', at: 2 }];   // at은 고정 (기록 줄을 골라 고칠 때 씀)
}
function tennisState(log) {
  log = log || tennisLog();
  var lp = -1;
  for (var i = log.length - 1; i >= 0; i--) if (log[i].k === 'pay') { lp = i; break; }
  var size = lp >= 0 ? (log[lp].size || TENNIS_SIZE) : TENNIS_SIZE, used = lp >= 0 ? (log[lp].base || 0) : 0, came = [];
  for (var j = lp + 1; j < log.length; j++) if (log[j].k === 'came') { used++; came.push(log[j].d); }
  var c = 0, rows = log.map(function (x) {   // 기록마다 몇 회차였는지
    if (x.k === 'pay') c = x.base || 0; else if (x.k === 'came') c++;
    return { k: x.k, d: x.d, no: x.k === 'came' ? c : 0, base: x.k === 'pay' ? (x.base || 0) : 0, pc: x.pc ? 1 : 0, at: x.at || 0 };
  });
  return { size: size, used: used, left: size - used, paid: lp >= 0 ? log[lp].d : '', dow: TENNIS_DOW, time: TENNIS_TIME, log: rows.slice(-8).reverse() };
}
function tennisDo(act, d, at) {
  var log = tennisLog(), today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
  var T0 = Date.now(); log.forEach(function (x) { if (+x.at >= T0) T0 = +x.at + 1; });   // 기록마다 다른 시각 (줄을 골라 고칠 때 씀)
  d = /^\d{4}-\d{2}-\d{2}$/.test(d || '') ? d : today;
  if (act === 'came' || act === 'skip' || act === 'paycame') {   // paycame: 4회를 다 쓴 뒤 '결제하고 다녀왔어요' = 새 4회권 + 1회차
    log = log.filter(function (x) { return !((x.k === 'came' || x.k === 'skip') && x.d === d); });   // 같은 날은 하나만
    if (act === 'paycame') log.push({ k: 'pay', d: d, base: 0, size: TENNIS_SIZE, at: T0++ });
    log.push(act === 'paycame' ? { k: 'came', d: d, pc: 1, at: T0 } : { k: act, d: d, at: T0 });
  } else if (act === 'pay') log.push({ k: 'pay', d: d, base: 0, size: TENNIS_SIZE, at: T0 });
  else if (act === 'undo' && log.length > 1) { if (log.pop().pc && log.length > 1) log.pop(); }   // '결제하고 다녀옴'은 둘 다 지움
  else if (act === 'del' || act === 'move') {   // 기록 줄을 눌러 지우기 · 날짜 바꾸기 (at = 그 기록의 저장 시각)
    var i = -1; for (var j = 1; j < log.length; j++) if (String(log[j].at) === String(at)) i = j;   // 맨 앞(처음 넣은 기준)은 못 건드림
    if (i < 0) throw new Error('그 기록을 찾지 못했어요. 새로 고쳐 주세요');
    var pair = log[i].pc ? i - 1 : (log[i + 1] && log[i + 1].pc && log[i].k === 'pay' ? i + 1 : -1);   // 결제하고 다녀옴은 한 묶음
    var S = pair > -1 ? [i, pair] : [i];
    if (act === 'del') log = log.filter(function (x, k) { return S.indexOf(k) < 0; });
    else {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d || '')) throw new Error('날짜가 이상해요');
      S.forEach(function (k) { log[k].d = d; });
      if (S.some(function (k) { return log[k].k !== 'pay'; })) log = log.filter(function (x, k) { return S.indexOf(k) > -1 || !((x.k === 'came' || x.k === 'skip') && x.d === d); });   // 같은 날은 하나만
    }
  }
  if (log.length > 60) log = log.slice(-60);
  PropertiesService.getScriptProperties().setProperty('tennis', JSON.stringify(log));
  return tennisState(log);
}

// 레슨 날 13:30~13:39 첫 실행에 하루 한 번: 오늘 다녀옴·빠짐 기록이 없으면 '다녀왔어요?' 알림 (누르면 가족앱 지안 탭)
function tennisPush() {
  var tz = 'Asia/Seoul', now = new Date(), H = +Utilities.formatDate(now, tz, 'H'), M = +Utilities.formatDate(now, tz, 'm');
  if (+Utilities.formatDate(now, tz, 'u') % 7 !== TENNIS_DOW || H !== 13 || M < 30 || M > 39) return;
  var props = PropertiesService.getScriptProperties(), day = Utilities.formatDate(now, tz, 'yyyy-MM-dd');
  if (props.getProperty('tnpushday') === day) return;
  props.setProperty('tnpushday', day);
  var log = tennisLog(), ts = tennisState(log);
  if (log.some(function (x) { return (x.k === 'came' || x.k === 'skip') && x.d === day; }) || !pushSubs().length) return;
  props.setProperty('pushnow', JSON.stringify({ title: '🎾 지안 테니스 다녀왔어요?', body: ts.left > 0 ? '눌러서 ' + (ts.used + 1) + '회차를 기록해요' : '4회를 다 썼어요 · 결제하고 다녀왔는지 기록해요', url: 'notice.html#tab=jian', at: Date.now() }));
  sendPush();
}

/* ---------------- 아이패드 연결 확인 (휴대폰 '공지 보내기' 맨 위에 표시) ----------------
 * 아이패드가 공지를 받아 갈 때(켜짐 1분·절전 3분마다) ipad=1 을 붙여 보냄 → 마지막 연결 시각을 남김 */
function ipadSeen(p) {
  var v = JSON.stringify({ at: Date.now(), aw: p.aw === '1', v: String(p.v || '').slice(0, 20) });
  CacheService.getScriptCache().put('ipad_seen', v, 21600);
  var pr = PropertiesService.getScriptProperties(), old = pr.getProperty('ipad_seen');
  if (!old || Date.now() - JSON.parse(old).at > 10 * 60000 || JSON.parse(old).aw !== (p.aw === '1')) pr.setProperty('ipad_seen', v);   // 오래 꺼져도 마지막 시각이 남게 (10분에 한 번만 저장)
}
function ipadStat() {
  var v = CacheService.getScriptCache().get('ipad_seen') || PropertiesService.getScriptProperties().getProperty('ipad_seen');
  var o = v ? JSON.parse(v) : null;
  return { seen: o ? o.at : 0, aw: o ? o.aw : false, v: o ? o.v : '', now: Date.now() };
}

/* ---------------- 장보기 목록 (메인 화면 + 휴대폰 + 냉장고 앱) ----------------
 * [{id, t, at, done, by?, src?, z?}] — 산 것은 done 시각을 남겨 줄을 긋고, 12시간 뒤 저절로 지움
 * by 넣은 사람, src 들어온 곳(다먹음·메뉴·냉장고앱), z 매장 구역(Fridge.gs 품목사전), q 수량·메모("2모, 부침용"). 없어도 예전처럼 동작 */
function shopList() {
  var raw = PropertiesService.getScriptProperties().getProperty('shop'), L = raw ? JSON.parse(raw) : [], now = Date.now();
  return L.filter(function (x) { return !x.done || now - x.done < 12 * 3600000; });
}
function shopSave(L) { PropertiesService.getScriptProperties().setProperty('shop', JSON.stringify(L.slice(-40))); return L; }
function shopDo(act, p) {
  var lock = LockService.getScriptLock(); try { lock.waitLock(8000); } catch (e) {}   // 두 사람이 동시에 넣어도 하나가 사라지지 않게
  try { return shopDo_(act, p); } finally { try { lock.releaseLock(); } catch (e) {} }
}
var SHOP_STORES = ['마트', '쿠팡', '컬리'];
function shopWhere_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('shopwhere') || '{}'); } catch (e) { return {}; } }
// 시리 받아쓰기: "우유랑 계란 그리고 두부 넣어줘" → "우유,계란,두부"
function shopVoice_(t) {
  var L = String(t || '').replace(/[.!?]/g, ' ').replace(/\s*(장보기에|장보기)\s*/g, ' ').replace(/\s*(좀\s*)?(넣어\s*줘|넣어\s*주세요|추가해\s*줘|추가해\s*주세요|추가|사야\s*해|사\s*와)\s*$/, '')
    .split(/\s*,\s*|\s+그리고\s+|(?:이랑|랑|하고)\s+/).map(function (x) { return x.trim(); }).filter(String);
  if (L.length === 1 && / /.test(L[0])) try {   // "우유 계란 두부"처럼 띄어서만 말하면: 낱말이 모두 품목사전에 있을 때만 나눔 ("통 삼겹살"은 그대로)
    var W = L[0].split(/\s+/), D = {};
    frDict().forEach(function (d) { D[d.n] = 1; String(d.a || '').split(',').forEach(function (a) { if (a.trim()) D[a.trim()] = 1; }); });
    if (W.every(function (w) { return D[w]; })) L = W;
  } catch (e) {}
  return L.join(',');
}
function shopSets_() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('shopsets') || '[]'); } catch (e) { return []; } }
function shopDo_(act, p) {
  var L = shopList();
  if (act === 'setsave') {   // 묶음 만들기·고치기 (3-10): n 이름, item "두부,애호박", 빈 item이면 지움
    var n = String(p.n || '').replace(/\s+/g, ' ').trim().slice(0, 20), it = String(p.item || '').split(/[,\n]/).map(function (x) { return x.replace(/\s+/g, ' ').trim().slice(0, 30); }).filter(String).slice(0, 30);
    if (!n) throw new Error('묶음 이름이 없어요');
    var S = shopSets_().filter(function (x) { return x.n !== n; });
    if (it.length) S.push({ n: n, i: it.join(',') });
    PropertiesService.getScriptProperties().setProperty('shopsets', JSON.stringify(S.slice(-20)));
    return L;
  }
  if (act === 'add') {
    String(p.item || '').split(/[,\n]/).forEach(function (t) {
      t = t.replace(/\s+/g, ' ').trim().slice(0, 30);
      if (!t) return;
      var same = L.filter(function (x) { return x.t === t; })[0];
      if (same) { same.done = 0; same.at = Date.now(); return; }
      var n = { id: String(Date.now()) + Math.floor(Math.random() * 1000), t: t, at: Date.now(), done: 0 };
      if (p.by) n.by = String(p.by).slice(0, 10);
      if (p.src) n.src = String(p.src).slice(0, 10);
      try { var z = frZone(t); if (z) n.z = z; } catch (e) {}   // 냉장고 시트가 없어도 장보기는 그대로
      var wh = shopWhere_()[t]; if (wh) n.s = wh;   // 지난번에 고른 가게 (3-9)
      L.push(n);
    });
  } else if (act === 'chk') L.forEach(function (x) {
    if (x.id !== p.id) return;
    x.done = x.done ? 0 : Date.now();
    try { frOnShopChk(x, p); } catch (e) {}   // 산 것 → 냉장고 앱 '장 본 것' (Fridge.gs)
  });
  else if (act === 'store') L.forEach(function (x) {   // 어디서 살지 (3-9): 마트·쿠팡·컬리, 빈 값 = 아무 데나. 품목 이름별로 기억
    if (x.id !== p.id) return;
    var s = SHOP_STORES.indexOf(p.s) > -1 ? p.s : '', m = shopWhere_();
    if (s) { x.s = s; m[x.t] = s; } else { delete x.s; delete m[x.t]; }
    var k = Object.keys(m); if (k.length > 200) delete m[k[0]];
    PropertiesService.getScriptProperties().setProperty('shopwhere', JSON.stringify(m));
  });
  else if (act === 'memo') L.forEach(function (x) { if (x.id === p.id) { var q = String(p.q || '').replace(/\s+/g, ' ').trim().slice(0, 30); if (q) x.q = q; else delete x.q; } });
  else if (act === 'del') L = L.filter(function (x) { return x.id !== p.id; });
  else if (act === 'clr') L = L.filter(function (x) { return !x.done; });
  return shopSave(L);
}

/* ---------------- 아침 알림 (웹 푸시, 기본 8시) ----------------
 * 휴대폰 홈 화면에 추가한 '공지 보내기' 앱에서 알림을 켜면 구독 주소가 저장됨.
 * 매일 그 휴대폰이 고른 시각(learnTick이 1분마다 확인)에 내용 없는 푸시를 보내면, 휴대폰이 type=pushmsg로 오늘 공지·일정·준비물을 받아 알림으로 띄움.
 * VAPID 서명(ES256, P-256)은 Apps Script에 없어서 아래에서 직접 계산. 키는 처음 한 번 만들어 스크립트 속성에 저장. */
var PUSH_HOUR = 8, PUSH_HOURS = [0, 6, 7, 8, 9, 10],   // 0 = 아침 알림 안 받기 (공지·장보기 알림은 그대로)
    PUSH_SUB = 'mailto:hs87lee@gmail.com';
var EC = (function () {
  var B = BigInt, p = B('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff'),
      n = B('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551'), Z = B(0), O = B(1), T = B(2), TH = B(3),
      G = [B('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), B('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')];
  function md(a, m) { a = a % m; return a < Z ? a + m : a; }
  function inv(a, m) { var lm = O, hm = Z, lo = md(a, m), hi = m; while (lo > O) { var r = hi / lo, nm = hm - lm * r, nw = hi - lo * r; hm = lm; hi = lo; lm = nm; lo = nw; } return md(lm, m); }
  function add(P, Q) {
    if (!P) return Q; if (!Q) return P;
    var l;
    if (P[0] === Q[0]) { if (md(P[1] + Q[1], p) === Z) return null; l = md((TH * P[0] * P[0] - TH) * inv(T * P[1], p), p); }
    else l = md((Q[1] - P[1]) * inv(Q[0] - P[0], p), p);
    var x = md(l * l - P[0] - Q[0], p);
    return [x, md(l * (P[0] - x) - P[1], p)];
  }
  function mul(k, P) { var R = null; while (k > Z) { if (k & O) R = add(R, P); P = add(P, P); k >>= O; } return R; }
  function toBig(bytes) { var h = '0x0'; for (var i = 0; i < bytes.length; i++) h += ('0' + (bytes[i] & 255).toString(16)).slice(-2); return B(h); }
  function toBytes(x) { var h = x.toString(16); while (h.length < 64) h = '0' + h; var o = []; for (var i = 0; i < 64; i += 2) o.push(parseInt(h.substr(i, 2), 16)); return o; }
  function randBig() { var b = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid() + Date.now()); return md(toBig(b), n - O) + O; }
  return {
    gen: function () { var d = randBig(), Q = mul(d, G); return { d: d.toString(16), pub: [4].concat(toBytes(Q[0]), toBytes(Q[1])) }; },
    sign: function (hash, dHex) {
      var d = B('0x' + dHex), e = toBig(hash);
      while (true) {
        var k = randBig(), R = mul(k, G), r = md(R[0], n);
        if (r === Z) continue;
        var s = md(inv(k, n) * (e + r * d), n);
        if (s === Z) continue;
        return toBytes(r).concat(toBytes(s));
      }
    }
  };
})();
function b64u(bytes) { return Utilities.base64EncodeWebSafe(bytes.map(function (x) { return x > 127 ? x - 256 : x; })).replace(/=+$/, ''); }
function vapidKeys() {
  var props = PropertiesService.getScriptProperties(), raw = props.getProperty('vapid');
  if (raw) return JSON.parse(raw);
  var k = EC.gen(), v = { d: k.d, pub: b64u(k.pub) };
  props.setProperty('vapid', JSON.stringify(v));
  return v;
}
function vapidHeader(endpoint) {
  var v = vapidKeys(), aud = endpoint.match(/^https:\/\/[^\/]+/)[0];
  var enc = function (o) { return Utilities.base64EncodeWebSafe(JSON.stringify(o), Utilities.Charset.UTF_8).replace(/=+$/, ''); };
  var input = enc({ typ: 'JWT', alg: 'ES256' }) + '.' + enc({ aud: aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: PUSH_SUB });
  var sig = EC.sign(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, input, Utilities.Charset.UTF_8), v.d);
  return 'vapid t=' + input + '.' + b64u(sig) + ', k=' + v.pub;
}
function pushSubs() { var raw = PropertiesService.getScriptProperties().getProperty('pushsubs'); return raw ? JSON.parse(raw) : []; }
function savePushSubs(l) { PropertiesService.getScriptProperties().setProperty('pushsubs', JSON.stringify(l.slice(-20))); }
function addPushSub(endpoint, who) {
  if (!/^https:\/\//.test(endpoint || '')) throw new Error('구독 주소가 올바르지 않아요');
  var old = pushSubs().filter(function (s) { return s.endpoint === endpoint; })[0], l = pushSubs().filter(function (s) { return s.endpoint !== endpoint; });
  l.push({ endpoint: endpoint, who: String(who || '').slice(0, 10), at: Utilities.formatDate(new Date(), 'Asia/Seoul', 'M/d HH:mm'), h: subHour_(old || {}) });
  savePushSubs(l);
  return { n: l.length };
}
function delPushSub(endpoint) { var l = pushSubs().filter(function (s) { return s.endpoint !== endpoint; }); savePushSubs(l); return { n: l.length }; }
function subHour_(s) { return s.h == null ? PUSH_HOUR : s.h; }
function pushHour(endpoint, h) {   // h가 없으면 지금 값만 알려 줌
  var l = pushSubs(), s = l.filter(function (x) { return x.endpoint === endpoint; })[0];
  if (!s) throw new Error('이 휴대폰의 알림이 끊겼어요. 끄고 다시 켜 주세요');
  if (h !== undefined) {
    if (PUSH_HOURS.map(String).indexOf(h) < 0) throw new Error('고를 수 없는 시간이에요');
    s.h = +h; savePushSubs(l);
  }
  return { h: subHour_(s) };
}
// 내용 없는 푸시 보내기 (only: 이 주소에만). 없어진 구독(404·410)은 지움
function sendPush(only) {
  var l = pushSubs(), dead = [], res = [], why = [];
  for (var i = 0; i < l.length; i++) {
    if (only && l[i].endpoint !== only) continue;
    var code = 0, rs;
    try {
      rs = UrlFetchApp.fetch(l[i].endpoint, { method: 'post', payload: '', contentType: 'application/octet-stream', muteHttpExceptions: true,
        headers: { Authorization: vapidHeader(l[i].endpoint), TTL: '43200', Urgency: 'high' } });
      code = rs.getResponseCode();
      if (code >= 300) why.push(rs.getContentText().slice(0, 120));
    } catch (e) { code = -1; why.push(String(e).slice(0, 120)); }
    res.push(code);
    if (code === 404 || code === 410) dead.push(l[i].endpoint);
  }
  if (dead.length) savePushSubs(pushSubs().filter(function (s) { return dead.indexOf(s.endpoint) < 0; }));   // 보내는 동안 바뀐 설정을 덮어쓰지 않게 다시 읽음
  return { sent: res, why: why };
}
// 휴대폰이 알림을 받으면 불러가는 내용: 공지 + 오늘 일정 + 지안이 준비물
function pushMsg() {
  var pn = PropertiesService.getScriptProperties().getProperty('pushnow');   // 방금 보낸 공지 알림이면 그 내용
  if (pn) { pn = JSON.parse(pn); if (Date.now() - pn.at < 15 * 60000) return { title: pn.title, body: pn.body, url: pn.url || '' }; }
  var tz = 'Asia/Seoul', now = new Date(), today = Utilities.formatDate(now, tz, 'yyyy-MM-dd'), L = [];
  var nt = noticeList();
  L.push(nt.length ? '📢 ' + nt[0].text + (nt[0].who ? ' (' + nt[0].who + ')' : '') : '📢 오늘 공지는 없어요');
  try {
    var cal = famCal(), evs = cal.getEventsForDay(now), parts = [];
    for (var i = 0; i < evs.length && parts.length < 3; i++)
      parts.push((evs[i].isAllDayEvent() ? '' : Utilities.formatDate(evs[i].getStartTime(), tz, 'HH:mm') + ' ') + evs[i].getTitle());
    L.push(parts.length ? '📅 ' + parts.join(', ') + (evs.length > 3 ? ' 외 ' + (evs.length - 3) + '개' : '') : '📅 오늘 가족 일정 없음');
  } catch (e) {}
  var pr = prepList().filter(function (x) { return x.date === today; });
  try {   // 레슨 날(토) 아침: 몇 회차인지, 다 썼으면 결제 알림
    var ts = tennisState();
    if (+Utilities.formatDate(now, tz, 'u') % 7 === ts.dow) L.push(ts.left > 0 ? '🎾 ' + ts.time + ' 테니스 · ' + (ts.used + 1) + '/' + ts.size + '회차' : '🎾 ' + ts.time + ' 테니스 · 4회 다 써서 결제가 필요해요');
  } catch (e) {}
  try { var ig = instaLine(); if (ig) L.push(ig); } catch (e) {}   // Insta.gs
  try { var fl = frMorningLine(); if (fl) L.push(fl); } catch (e) {}   // Fridge.gs (6-3)
  try { var tl = tripMorningLine(today); if (tl) L.push(tl); } catch (e) {}   // Trip.gs: 출발 D-3부터 · 여행 중 n일차
  if (pr.length) L.push('🎒 지안: ' + pr.map(function (x) { return x.title + (x.prep.length ? '(' + x.prep.join(', ') + ')' : ''); }).join(' / '));
  var wd = ['일', '월', '화', '수', '목', '금', '토'][+Utilities.formatDate(now, tz, 'u') % 7];
  return { title: Utilities.formatDate(now, tz, 'M월 d일') + ' ' + wd + '요일 아침 알림', body: L.join('\n') };
}
// learnTick에서 1분마다: 정각(0~9분 사이 첫 실행)에 그 시각을 고른 휴대폰에만, 시각마다 하루 한 번
function morningPush() {
  var tz = 'Asia/Seoul', now = new Date(), h = +Utilities.formatDate(now, tz, 'H'), m = +Utilities.formatDate(now, tz, 'm');
  if (m > 9) return;
  var l = pushSubs().filter(function (s) { return h && subHour_(s) === h; });
  if (!l.length) return;
  var props = PropertiesService.getScriptProperties(), day = Utilities.formatDate(now, tz, 'yyyy-MM-dd') + ' ' + h;
  if (props.getProperty('pushday') === day) return;
  props.setProperty('pushday', day);
  props.deleteProperty('pushnow');   // 아침 알림은 공지 알림 내용이 아니라 아침 요약으로
  l.forEach(function (s) { sendPush(s.endpoint); });
}

/* ---------------- 공지 알림 소리 ('공지를 확인해 주세요') ----------------
 * 공지마다 ring(울릴 시각, ms)을 두면 아이패드가 그 시각에 '띵동' + 저장된 목소리를 틀어 줌.
 * 목소리는 한 번 만들어 드라이브에 저장: 기본은 AI(브리핑과 같은 목소리), 휴대폰에서 내 목소리로 녹음해 바꿀 수 있음. */
var CHIME_TEXT = '공지를 확인해 주세요.';
function chimeInfo() { var raw = PropertiesService.getScriptProperties().getProperty('chime'); return raw ? JSON.parse(raw) : null; }
function saveChime(bytes, mime, kind) {
  var props = PropertiesService.getScriptProperties(), old = chimeInfo();
  var f = briefFolder().createFile(Utilities.newBlob(bytes, mime, '공지 알림 목소리' + (kind === 'my' ? ' (녹음)' : '') + (mime === 'audio/wav' ? '.wav' : '.m4a')));
  if (old && old.id) { try { DriveApp.getFileById(old.id).setTrashed(true); } catch (e) {} }
  var info = { id: f.getId(), mime: mime, kind: kind, at: Utilities.formatDate(new Date(), 'Asia/Seoul', 'M/d HH:mm') };
  props.setProperty('chime', JSON.stringify(info));
  return info;
}
function makeChimeAI() { var a = ttsWav(CHIME_TEXT); return saveChime(a.bytes, 'audio/wav', 'ai'); }   // 편집기에서 한 번 실행해도 됨
function getChimeAudio() {
  var c = chimeInfo() || makeChimeAI();
  var ip = PropertiesService.getScriptProperties().getProperty('chime_ipad');
  return { id: c.id, mime: c.mime, kind: c.kind, at: c.at, ipad: ip ? JSON.parse(ip) : null, data: Utilities.base64Encode(DriveApp.getFileById(c.id).getBlob().getBytes()) };
}
function setChimeMine(b64, mime) {
  if (!b64 || b64.length > 1400000) throw new Error('녹음이 너무 길어요 (5초 안으로)');
  return saveChime(Utilities.base64Decode(b64), /^audio\/[\w.+-]+$/.test(mime || '') ? mime : 'audio/mp4', 'my');
}
// 이미 올라간 공지를 지금(또는 at 시각에) 울리기
function ringNotice(token, id, at) {
  if (token !== TOKEN) throw new Error('권한이 없어요');
  var list = noticeList();
  for (var i = 0; i < list.length; i++) if (list[i].id === id) list[i].ring = +at > 0 ? +at : Date.now();
  saveNotices(list);
  return noticeList();
}

// 장보기에 누가 넣으면 다른 사람 휴대폰에 알림 (6-4). 냉장고 앱 설정 '장보기알림'으로 끄기. 같은 사람은 3분에 한 번만
// shortcut: 알림 켠 휴대폰의 이름(공지 '보내는 사람')과 넣은 사람 이름이 같아야 본인을 뺌, 이름이 다르면 본인도 받음
function shopPush_(by, item) {
  if (!frShopPushOn()) return;
  var props = PropertiesService.getScriptProperties(), k = 'shoppush_' + by, last = +props.getProperty(k) || 0;
  if (Date.now() - last < 3 * 60000) return;
  var l = pushSubs().filter(function (s) { return s.who !== by; });
  if (!l.length) return;
  props.setProperty(k, String(Date.now()));
  props.setProperty('pushnow', JSON.stringify({ title: '🛒 장보기 · ' + by, body: String(item).split(/[,\n]/).map(function (t) { return t.trim(); }).filter(String).join(', ').slice(0, 80) + ' 넣었어요', at: Date.now() }));
  l.forEach(function (s) { sendPush(s.endpoint); });
}

// 공지를 가족 휴대폰(알림 켠 공지 앱)에도 알림으로: 휴대폰은 type=pushmsg로 이 내용을 받아 띄움 (15분 동안 유효)
function pushNotice(token, id, except) {
  if (token !== TOKEN) throw new Error('권한이 없어요');
  var n = noticeList().filter(function (x) { return x.id === id; })[0];
  if (!n) throw new Error('공지를 찾지 못했어요');
  PropertiesService.getScriptProperties().setProperty('pushnow', JSON.stringify({ title: '📢 새 공지' + (n.who ? ' · ' + n.who : ''), body: n.text, at: Date.now() }));
  var l = pushSubs(), sent = 0, fail = 0;
  for (var i = 0; i < l.length; i++) {
    if (except && l[i].endpoint === except) continue;
    var r = sendPush(l[i].endpoint);
    if (r.sent[0] >= 200 && r.sent[0] < 300) sent++; else fail++;
  }
  return { sent: sent, fail: fail, total: l.length };
}

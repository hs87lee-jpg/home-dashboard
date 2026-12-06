/**
 * 아이패드 홈 대시보드용 중계 스크립트 (캘린더 · 버스 · 뉴스)
 * 대시보드가 ?type=cal | bus | news 로 요청하면 결과를 돌려줍니다.
 */

/* ===================== 설정 ===================== */
var TOKEN = 'change-me-1234';     // 대시보드 calToken과 똑같이. 꼭 바꾸세요.

// 캘린더
var DAYS_AHEAD = 14;
var INCLUDE_CALENDARS = ['가족 캘린더'];   // 대시보드에 보여 줄 캘린더 이름 (송국클럽하우스 캘린더는 제외)
var HOLIDAY_CALENDAR = '대한민국의 휴일';   // 달력에 빨간 날 표시용으로만 사용

function isFamily(cal) { return INCLUDE_CALENDARS.indexOf(cal.getName()) > -1; }
function isHolidayCal(cal) { return cal.getName() === HOLIDAY_CALENDAR; }

// 버스: 공공데이터포털 '부산광역시_부산버스정보시스템' 활용신청 후 받은 일반 인증키(Decoding)
var BUS_KEY = '';
// 정류장 목록 (버스 칸 안에서 밀어 넘기는 순서)
// - ars: 정류장 표지판의 5자리 정류소 번호
// - find: 번호가 없는 정류장(마을버스 등)은 이름으로 찾음. 같은 이름이 여러 개면
//         bstopid를 직접 적어야 함 → 편집기에서 listStops 실행해 후보 확인
// - lines: 보고 싶은 노선만 (비우면 전체)
var BUS_STOPS = [
  { find: '동의과학대학교', name: '동의과학대 · 양정하이츠아파트 방면', bstopid: '214060302', lines: [], showAll: true },
  { find: '동의과학대학교', name: '동의과학대 · 정우빌라 방면',        bstopid: '214060101', lines: [], showAll: true },
  { ars: '05705', name: '송상현광장 · 부전역 방면', lines: [] },
  { ars: '05706', name: '송상현광장 · 양정역 방면', lines: [] }
];

// 뉴스: Google 뉴스 RSS (한국어 경제). 검색어 피드도 추가할 수 있어요.
var NEWS_FEEDS = [
  { name: '경제', url: 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=ko&gl=KR&ceid=KR:ko' },
  { name: '경제 검색', url: 'https://news.google.com/rss/search?q=' + encodeURIComponent('경제 when:1d') + '&hl=ko&gl=KR&ceid=KR:ko' }
];
var NEWS_PER_FEED = 10;
/* =============================================== */

function doGet(e) {
  var p = (e && e.parameter) || {};
  var cb = /^[A-Za-z_][A-Za-z0-9_]*$/.test(p.callback || '') ? p.callback : 'onData';
  if (p.token !== TOKEN) return out(cb, { error: 'unauthorized' });
  try {
    if (p.type === 'bus') return out(cb, getBus());
    if (p.type === 'news') return out(cb, getNews());
    if (p.type === 'year') return out(cb, getYearStats());
    return out(cb, getCalendar());
  } catch (err) {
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
  var start = new Date(now.getFullYear(), now.getMonth(), 1);
  var monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  var ahead = new Date(now.getTime() + DAYS_AHEAD * 86400000);
  var end = monthEnd > ahead ? monthEnd : ahead;
  var events = [], cals = CalendarApp.getAllCalendars();
  for (var i = 0; i < cals.length; i++) {
    var cal = cals[i], name = cal.getName();
    if (!isFamily(cal) && !isHolidayCal(cal)) continue;
    var isHoliday = isHolidayCal(cal);
    var list = cal.getEvents(start, end);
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
        allDay: ev.isAllDayEvent(), holiday: isHoliday, color: cal.getColor()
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
    stops.push({ name: cfg.name || cfg.ars, arrivals: arr, showAll: !!cfg.showAll });
  }
  var result = { updated: Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH:mm'), stops: stops };
  cache.put('bus', JSON.stringify(result), 30);   // 30초 캐시
  return result;
}

/* ---------------- 뉴스 (RSS) ---------------- */
function getNews() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('news');
  if (hit) return JSON.parse(hit);

  var feeds = [];
  for (var f = 0; f < NEWS_FEEDS.length; f++) {
    var items = [];
    try {
      var xml = UrlFetchApp.fetch(NEWS_FEEDS[f].url, { muteHttpExceptions: true }).getContentText();
      var channel = XmlService.parse(xml).getRootElement().getChild('channel');
      var list = channel.getChildren('item');
      for (var i = 0; i < list.length && items.length < NEWS_PER_FEED; i++) {
        var title = list[i].getChildText('title') || '';
        var source = list[i].getChildText('source') || '';
        // Google 뉴스 제목 끝의 " - 언론사" 떼기
        if (source && title.slice(-(source.length + 3)) === ' - ' + source) title = title.slice(0, -(source.length + 3));
        var pub = list[i].getChildText('pubDate');
        items.push({
          title: title, source: source,
          time: pub ? Utilities.formatDate(new Date(pub), 'Asia/Seoul', 'HH:mm') : ''
        });
      }
    } catch (err) { /* 피드 하나가 실패해도 나머지는 보여 줌 */ }
    feeds.push({ name: NEWS_FEEDS[f].name, items: items });
  }
  var result = { feeds: feeds };
  cache.put('news', JSON.stringify(result), 600);  // 10분 캐시
  return result;
}

/* 설정 확인용: 편집기에서 이 함수를 실행하면 로그에 결과가 나와요 */
function testAll() {
  Logger.log(JSON.stringify(getYearStats()).slice(0, 600));
  Logger.log(JSON.stringify(getBus()).slice(0, 1500));
  Logger.log(JSON.stringify(getNews()).slice(0, 800));
}

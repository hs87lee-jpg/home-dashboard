/* 우리집 냉장고 (fridge.html) — 재고는 구글 시트, 장보기는 기존 shop 속성을 같이 씀
 * 시트 ID: 스크립트 속성 FRIDGE_SHEET_ID. 처음 한 번 편집기에서 setupFridgeSheet 실행.
 * 화면 → ?type=fridge&act=…  (Code.gs doGet이 토큰 확인 후 fridgeRoute로)
 *   (없음)  목록: {items, inbox, dict, soon, today}
 *   add     items=이름,이름…  → 품목사전으로 위치·기한 채움 · dates=[{u,s}](JSON, items와 같은 순서) 포장의 소비기한 u·유통기한 s
 *   update  id, base, f={name,loc,qty,use(소비기한),sell(유통기한),src,memo}(JSON) · 예전 화면의 exp는 use로
 * 기한: 시트 '소비기한'·'유통기한'(맨 끝 열)을 따로 둠. 알림·정렬·요약은 소비기한, 없으면 유통기한(조금 이르게 알림)
 *   qty     id, base, d=+1|-1   (0이 되면 다먹음, askShop)
 *   eat     id, base, shop=1이면 장보기에 넣음 / toss id, base / oops id, base (잘못 넣음: 상태 '취소', 통계·주기에서 빠짐)
 *   inin    ids=… (장 본 것 → 재고) / inskip ids=… (재고 아님)
 *   say     (fmt=text) 시리가 읽을 냉장고 요약 · regular n, d=1,4, old  매주 사는 것 (d 비우면 지움)
 *   barcode code=숫자 → {code, name, raw, from:'사전'|'공공'|'OFF'|'', why}  (아래 2-12·2-13)
 *   stats   통계 (아래 8-2~8-5)
 *   backup  지금 백업 (자동은 주 1회 새벽 4시, frWeeklyBackup)
 *   undolist / undo id   최근 동작 10개 되돌리기 · dict n, f   품목사전 고치기 · set k, v   설정 (아래 P0.5)
 * 충돌: base(화면이 알던 updatedAt)가 시트 값과 다르면 저장하지 않고 {conflict:1, row} */

var FR_HEAD = {
  '재고': ['id', '이름', '카테고리', '위치', '수량', '단위', '구매일', '소비기한', '기한출처', '상태', '메모', 'updatedAt', 'updatedBy', '유통기한'],
  '장본것': ['id', '이름', '체크시각', '사람', '처리', 'shopId'],
  '품목사전': ['이름', '별칭', '카테고리', '기본위치', '기본보관일수', '매장구역', '재고아님', '자주씀', '바코드', '개봉후일수'],
  '기록': ['일시', '품목', '동작', '사람', '가격', '재고id'],
  '메뉴': ['일시', '추천메뉴', '쓴재료', '선택'],
  '설정': ['키', '값']
};
// 이름, 별칭, 카테고리, 위치, 보관일수, 매장구역, 재고아님, 자주씀
var FR_DICT = [
  ['우유', '', '유제품', '냉장', 10, '유제품', 0, 1], ['계란', '달걀', '유제품', '냉장', 21, '유제품', 0, 1],
  ['두부', '', '반찬', '냉장', 5, '채소', 0, 1], ['요거트', '요구르트', '유제품', '냉장', 14, '유제품', 0, 1],
  ['치즈', '', '유제품', '냉장', 30, '유제품', 0, 0], ['버터', '', '유제품', '냉장', 60, '유제품', 0, 0],
  ['대파', '쪽파', '채소', '냉장', 10, '채소', 0, 1], ['양파', '', '채소', '실온', 30, '채소', 0, 1],
  ['애호박', '호박', '채소', '냉장', 7, '채소', 0, 0], ['콩나물', '숙주', '채소', '냉장', 3, '채소', 0, 1],
  ['당근', '', '채소', '냉장', 21, '채소', 0, 0], ['감자', '', '채소', '실온', 30, '채소', 0, 0],
  ['버섯', '팽이,새송이,표고', '채소', '냉장', 7, '채소', 0, 0], ['양배추', '', '채소', '냉장', 14, '채소', 0, 0],
  ['오이', '', '채소', '냉장', 7, '채소', 0, 0], ['상추', '깻잎', '채소', '냉장', 5, '채소', 0, 0],
  ['시금치', '', '채소', '냉장', 4, '채소', 0, 0], ['마늘', '다진마늘', '채소', '냉장', 30, '채소', 0, 0],
  ['사과', '', '과일', '냉장', 21, '채소', 0, 0], ['바나나', '', '과일', '실온', 5, '채소', 0, 0],
  ['귤', '', '과일', '실온', 14, '채소', 0, 0], ['딸기', '', '과일', '냉장', 3, '채소', 0, 0],
  ['닭가슴살', '', '정육', '냉장', 2, '정육', 0, 0], ['닭고기', '닭', '정육', '냉장', 2, '정육', 0, 0],
  ['돼지고기', '삼겹살,앞다리,목살', '정육', '냉장', 3, '정육', 0, 0], ['소고기', '국거리,불고기', '정육', '냉장', 3, '정육', 0, 0],
  ['생선', '고등어,연어', '정육', '냉장', 2, '정육', 0, 0], ['어묵', '오뎅', '반찬', '냉장', 7, '정육', 0, 0],
  ['햄', '스팸,소시지', '정육', '냉장', 14, '정육', 0, 0], ['김치', '', '반찬', '냉장', 60, '반찬', 0, 1],
  ['만두', '교자', '냉동식품', '냉동', 180, '냉동', 0, 0], ['밥', '즉석밥,햇반', '간식', '실온', 180, '생활', 0, 0],
  ['식빵', '빵', '간식', '실온', 4, '생활', 0, 0], ['된장', '', '소스', '냉장', 180, '생활', 0, 0],
  ['고추장', '', '소스', '냉장', 180, '생활', 0, 0], ['주스', '', '음료', '냉장', 10, '유제품', 0, 0],
  ['휴지', '화장지', '생활', '실온', '', '생활', 1, 0], ['키친타월', '', '생활', '실온', '', '생활', 1, 0],
  ['세제', '주방세제', '생활', '실온', '', '생활', 1, 0], ['물티슈', '', '생활', '실온', '', '생활', 1, 0]
];

var FR_BOOK = null;   // 한 요청 안에서는 한 번만 열기
function frBook() {
  if (FR_BOOK) return FR_BOOK;
  var id = PropertiesService.getScriptProperties().getProperty('FRIDGE_SHEET_ID');
  if (!id) throw new Error('스크립트 속성 FRIDGE_SHEET_ID가 없어요');
  return (FR_BOOK = SpreadsheetApp.openById(id));
}
// 편집기에서 한 번 실행. 없는 탭만 만들어서 여러 번 실행해도 안전
function setupFridgeSheet() {
  var b = frBook();
  Object.keys(FR_HEAD).forEach(function (n) {
    if (b.getSheetByName(n)) return;
    var sh = b.insertSheet(n), h = FR_HEAD[n];
    sh.getRange(1, 1, 1, h.length).setValues([h]); sh.setFrozenRows(1);
    if (n === '재고') sh.getRange('G:H').setNumberFormat('@');   // 날짜를 글자로 (시간대 문제 방지)
    if (n === '품목사전') sh.getRange(2, 1, FR_DICT.length, 10).setValues(FR_DICT.map(function (r) { return [r[0], r[1], r[2], r[3], r[4], r[5], !!r[6], !!r[7], '', FR_OPEN[r[0]] || '']; }));
    if (n === '설정') sh.getRange(2, 1, 1, 2).setValues([['임박기준일', 3]]);
  });
  var s1 = b.getSheetByName('Sheet1') || b.getSheetByName('시트1');
  if (s1 && b.getSheets().length > 1 && s1.getLastRow() === 0) b.deleteSheet(s1);
}

function frToday() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'); }
function frPlus(ymd, n) { var d = new Date(ymd + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function frYmd(v) {   // 사람이 시트를 고쳐 날짜가 Date로 바뀌어도 읽음. 못 읽으면 ''
  if (v instanceof Date) return isNaN(v) ? '' : Utilities.formatDate(v, 'Asia/Seoul', 'yyyy-MM-dd');
  v = String(v || '').trim().replace(/[./]/g, '-');
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '';
}
function frRead(name) {   // [{…열, _r: 시트 행 번호}]
  var sh = frBook().getSheetByName(name), v = sh.getDataRange().getValues(), h = v[0], out = [];
  if (FR_HEAD[name] && h.length < FR_HEAD[name].length) h = frAddCols(sh, name, v);   // 예전 시트에 새 열 (한 번만)
  for (var i = 1; i < v.length; i++) { var o = { _r: i + 1 }; for (var j = 0; j < h.length; j++) o[h[j]] = v[i][j]; out.push(o); }
  return out;
}
function frWrite(name, o) {   // o._r가 있으면 그 행을, 없으면 맨 아래에 새 행
  var sh = frBook().getSheetByName(name), h = FR_HEAD[name], row = h.map(function (k) { return o[k] == null ? '' : k === '바코드' && o[k] !== '' ? "'" + o[k] : o[k]; });   // 바코드 앞 ' = 글자로 저장 (앞자리 0 유지)
  if (o._r) sh.getRange(o._r, 1, 1, h.length).setValues([row]); else sh.appendRow(row);
}
function frLog(item, act, by, id, price) { frWrite('기록', { '일시': Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'), '품목': item, '동작': act, '사람': by || '', '가격': price > 0 ? price : '', '재고id': id || '' });
  if (/^(넣음|잘못넣음|되돌림)/.test(act)) CacheService.getScriptCache().remove('fr_buys'); }

function frDict() {
  var c = CacheService.getScriptCache(), hit = c.get('fr_dict');
  if (hit) return JSON.parse(hit);
  var d = frRead('품목사전').filter(function (x) { return x['이름']; }).map(function (x) {
    return { n: String(x['이름']), a: String(x['별칭'] || ''), c: x['카테고리'] || '', l: x['기본위치'] || '냉장', days: +x['기본보관일수'] || 0,
      z: x['매장구역'] || '', no: x['재고아님'] === true || x['재고아님'] === 'TRUE', f: x['자주씀'] === true || x['자주씀'] === 'TRUE', o: +x['개봉후일수'] || 0, b: frCodes(x).join(',') };
  });
  c.put('fr_dict', JSON.stringify(d), 600);
  return d;
}
// "풀무원 두부 300g" → 두부. 이름·별칭이 정확히 같으면 그것, 아니면 들어 있는 것 중 가장 긴 것
function frMatch(t, dict) {
  t = String(t || '').replace(/\s+/g, '');
  var best = null, bl = 0;
  (dict || frDict()).forEach(function (d) {
    [d.n].concat(d.a ? d.a.split(',') : []).forEach(function (w) {
      w = w.replace(/\s+/g, ''); if (!w) return;
      var L = w === t ? 999 : t.indexOf(w) > -1 ? w.length : 0;
      if (L > bl) { bl = L; best = d; }
    });
  });
  return best;
}
// 장보기 add가 구역을 채울 때 (Code.gs shopDo_)
function frZone(t) { var d = frMatch(t); return d ? d.z : ''; }
// 장보기 체크/해제 때 (Code.gs shopDo_, 장보기 잠금 안에서 불림)
function frOnShopChk(x, p) {
  if (x.done) {
    if (p.src === '냉장고앱') return;          // 냉장고 앱이 넣으면서 체크한 것: 이미 재고에 있음
    var d = frMatch(x.t); if (d && d.no) return;   // 휴지·세제 등
    frWrite('장본것', { id: Utilities.getUuid().slice(0, 8), '이름': x.t, '체크시각': Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'), '사람': p.by || '', '처리': '대기', shopId: x.id });
  } else {
    var sh = frBook().getSheetByName('장본것');
    frRead('장본것').filter(function (r) { return String(r.shopId) === String(x.id) && r['처리'] === '대기'; })
      .reverse().forEach(function (r) { sh.deleteRow(r._r); });
  }
}

function frExp(r) { return frYmd(r['소비기한']) || frYmd(r['유통기한']); }   // 알림·정렬에 쓰는 날짜
function frItem(r) {
  var u = frYmd(r['소비기한']), s = frYmd(r['유통기한']);
  return { id: String(r.id), name: String(r['이름']), cat: r['카테고리'] || '', loc: r['위치'] || '냉장', qty: r['수량'] === '' ? 1 : +r['수량'],
    unit: r['단위'] || '', exp: u || s, use: u, sell: s, onlySell: !u && !!s ? 1 : 0, src: r['기한출처'] || '', memo: r['메모'] || '', up: +r.updatedAt || 0, by: r.updatedBy || '' };
}
function frList() {
  var soon = 3;
  try { frRead('설정').forEach(function (r) { if (r['키'] === '임박기준일' && +r['값'] >= 0) soon = +r['값']; }); } catch (e) {}
  return {
    items: frRead('재고').filter(function (r) { return r.id && r['이름'] && r['상태'] === '있음'; }).map(frItem),   // 깨진 행은 건너뜀
    inbox: frRead('장본것').filter(function (r) { return r.id && r['처리'] === '대기'; }).map(function (r) { return { id: String(r.id), name: String(r['이름']), by: r['사람'] || '' }; }),
    dict: frDict().map(function (d) { return { n: d.n, a: d.a, c: d.c, l: d.l, days: d.days, z: d.z, f: d.f, no: d.no, o: d.o, b: d.b }; }),
    soon: soon, today: frToday(), ai: frAiOn() && !!GEMINI_KEY, cats: frOrder('카테고리순서', FR_CATS), zones: frZones(),
    due: frDue(), shopPush: frShopPushOn(), fav: frMeals_('fr_fav', []), plan: frMeals_('fr_plan', {}),
    backup: (frMeals_('fr_backups', [])[0] || {}).day || '', regular: frMeals_('shopregular', []), regLast: frMeals_('shopreglast', null)
  };
}
/* 5-5 주간 식단 · 5-6 즐겨찾는 메뉴: 스크립트 속성 fr_fav [{name,ing,steps,min}], fr_plan {날짜: 메뉴} */
function frMeals_(k, dflt) { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty(k) || 'null') || dflt; } catch (e) { return dflt; } }
function frMenuClean_(m) {
  m = typeof m === 'string' ? JSON.parse(m) : m;
  var s = function (a, n, w) { return (a || []).map(function (x) { return String(x).trim().slice(0, w); }).filter(String).slice(0, n); };
  if (!String(m.name || '').trim()) throw new Error('메뉴 이름이 없어요');
  return { name: String(m.name).trim().slice(0, 30), ing: s(m.ing, 12, 20), steps: s(m.steps, 5, 60), min: Math.round(+m.min || 0) };
}
/* 10-8 백업: 시트 사본을 드라이브 '홈 대시보드' 폴더에. 시트에 없는 장보기·식단·즐겨찾는 메뉴는 사본의 '앱저장값' 탭에.
 * 최근 8개만 두고 오래된 것은 휴지통으로. 되살리는 법은 README */
var FR_BACKUPS = 8;
function frBackup() {
  var props = PropertiesService.getScriptProperties(), live = props.getProperty('FRIDGE_SHEET_ID'), day = frToday();
  var f = DriveApp.getFileById(live).makeCopy('우리집 냉장고 백업 ' + day, briefFolder());
  try {
    var rows = ['shop', 'shopsets', 'shopwhere', 'fr_fav', 'fr_plan'].map(function (k) { return [k, props.getProperty(k) || '']; });
    SpreadsheetApp.openById(f.getId()).insertSheet('앱저장값').getRange(1, 1, rows.length, 2).setValues(rows);
  } catch (e) { f.setTrashed(true); throw e; }   // 반쪽짜리 사본은 남기지 않음
  var old = frMeals_('fr_backups', []), keep = [{ id: f.getId(), day: day }].concat(old.filter(function (b) { return b.day !== day; })).slice(0, FR_BACKUPS);   // 같은 날 다시 하면 바꿔치기
  props.setProperty('fr_backups', JSON.stringify(keep));
  old.forEach(function (b) {
    if (b.id === live || keep.some(function (k) { return k.id === b.id; })) return;   // 백업을 되살려 쓰는 중이면 안 지움
    try { DriveApp.getFileById(b.id).setTrashed(true); } catch (e) {}
  });
  return day;
}
function frWeeklyBackup() {   // learnTick이 1분마다 부름. 실패하면 다음 날 새벽에 다시
  if (Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH') !== '04') return;
  var last = (frMeals_('fr_backups', [])[0] || {}).day, c = CacheService.getScriptCache();
  if ((last && frPlus(last, 7) > frToday()) || c.get('fr_bk')) return;
  c.put('fr_bk', '1', 3600);
  frBackup();
}
/* 시리 '냉장고 뭐 있어' (단축어가 type=fridge&act=say&fmt=text를 읽어 줌) */
function frSay() {
  var L = frList(), g = { over: [], today: [], soon: [] };
  L.items.forEach(function (x) {
    if (!x.exp) return;
    var n = Math.round((Date.parse(x.exp) - Date.parse(L.today)) / 864e5);
    (n < 0 ? g.over : n === 0 ? g.today : n <= L.soon ? g.soon : []).push(x.name);
  });
  if (!L.items.length) return '냉장고에 적힌 게 없어요';
  var s = [], j = function (a) { return a.slice(0, 5).join(', ') + (a.length > 5 ? ' 외 ' + (a.length - 5) + '개' : ''); };
  if (g.over.length) s.push('기한 지난 것 ' + j(g.over));
  if (g.today.length) s.push('오늘까지 ' + j(g.today));
  if (g.soon.length) s.push(L.soon + '일 안에 ' + j(g.soon));
  return (s.length ? s.join('. ') + '. ' : '급하게 먹을 건 없어요. ') + '모두 ' + L.items.length + '가지 있어요';
}
/* 3-11 매주 사는 것: 스크립트 속성 shopregular [{t, d:[0~6 일~토]}]. 그 요일 아침 6시에 장보기에 넣음(learnTick).
 * 냉장고에 넉넉히 있으면(기한이 임박 기준일보다 남음) 건너뛰고, 한 일은 shopreglast에 남겨 설정 화면에 보여 줌 */
function frRegSet(p) {
  var t = String(p.n || '').replace(/\s+/g, ' ').trim().slice(0, 30), old = String(p.old || t);   // n: 품목 (t는 화면이 캐시 막기로 씀)
  var d = String(p.d || '').split(',').filter(String).map(Number).filter(function (x, i, a) { return x >= 0 && x <= 6 && a.indexOf(x) === i; }).sort();
  var R = frMeals_('shopregular', []).filter(function (x) { return x.t !== old && x.t !== t; });
  if (t && d.length) R.push({ t: t, d: d });
  PropertiesService.getScriptProperties().setProperty('shopregular', JSON.stringify(R.slice(0, 30)));
  return { regular: R };
}
function frRegTick() {   // learnTick이 1분마다 부름
  var props = PropertiesService.getScriptProperties(), day = frToday();
  if (+Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH') < 6 || props.getProperty('shopregday') === day) return;
  props.setProperty('shopregday', day);
  var dow = new Date(day + 'T00:00:00Z').getUTCDay(), want = frMeals_('shopregular', []).filter(function (x) { return x.d.indexOf(dow) > -1; }).map(function (x) { return x.t; });
  if (!want.length) return;
  var soon = frList().soon, have = {}, add = [], skip = [];
  try { frHave(want.join(',')).forEach(function (h) { if (h.n == null || h.n > soon) have[h.t] = 1; }); } catch (e) {}
  want.forEach(function (t) { (have[t] ? skip : add).push(t); });
  if (add.length) shopDo('add', { item: add.join(','), src: '매주' });
  props.setProperty('shopreglast', JSON.stringify({ day: day, add: add, skip: skip }));
}
function frNew(name, by, dict, dt) {   // dt = {u 소비기한, s 유통기한}: 포장에서 본 날짜가 있으면 사전 어림 대신 그것
  var d = frMatch(name, dict), today = frToday(), now = Date.now(), u = frYmd(dt && dt.u), s = frYmd(dt && dt.s), own = u || s;
  var o = { id: Utilities.getUuid().slice(0, 8), '이름': name, '카테고리': d ? d.c : '', '위치': d ? d.l : '냉장', '수량': 1, '구매일': today,
    '소비기한': own ? u : d && d.days ? frPlus(today, d.days) : '', '유통기한': s, '기한출처': own ? '직접' : d && d.days ? '사전' : '', '상태': '있음', updatedAt: now, updatedBy: by || '' };
  frWrite('재고', o); frLog(name, '넣음', by, o.id);
  return frItem(o);
}
function frFind(id) { var r = frRead('재고').filter(function (x) { return String(x.id) === String(id); })[0]; if (!r) throw new Error('없는 품목이에요'); return r; }

function fridgeRoute(p) {
  if (!p.act) return frList();
  if (p.act === 'menu') return frMenu(p);
  if (p.act === 'menupick') { frWrite('메뉴', { '일시': Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm'), '추천메뉴': String(p.name || '').slice(0, 30), '쓴재료': String(p.use || '').slice(0, 100), '선택': String(p.by || '').slice(0, 10) }); return { ok: 1 }; }
  if (p.act === 'set') return frSet(p.k, p.v);
  if (p.act === 'barcode') return frBarcode(p.code);
  if (p.act === 'stats') return frStats();
  if (p.act === 'backup') return { backup: frBackup() };
  if (p.act === 'regular') return frRegSet(p);
  if (p.act === 'undolist') return { undo: frUndoGet().reverse().map(function (e) { return { id: e.id, at: e.at, by: e.by, label: e.label }; }) };
  var lock = LockService.getScriptLock(); try { lock.waitLock(10000); } catch (e) { return { error: '잠시 뒤 다시 해 주세요' }; }
  try { return frDo(p); } finally { try { lock.releaseLock(); } catch (e) {} }
}
function frDo(p) {
  var by = String(p.by || '').slice(0, 10), now = Date.now(), dict = frDict();
  if (p.act === 'add') {
    var dts = []; try { dts = JSON.parse(p.dates || '[]') || []; } catch (e) {}
    var ad = String(p.items || '').split(/[,\n]/).map(function (t) { return t.replace(/\s+/g, ' ').trim().slice(0, 30); })
      .filter(String).slice(0, 30).map(function (t, i) { return frNew(t, by, dict, dts[i]); });
    frUndoAdded(ad, by, []);
    return { added: ad };
  }
  if (p.act === 'inin' || p.act === 'inskip') {
    var ids = String(p.ids || '').split(','), added = [], done = [], names = [];
    frRead('장본것').forEach(function (r) {
      if (ids.indexOf(String(r.id)) < 0 || r['처리'] !== '대기') return;
      if (p.act === 'inin') added.push(frNew(String(r['이름']), by, dict));
      r['처리'] = p.act === 'inin' ? '재고로' : '재고아님'; frWrite('장본것', r); done.push(String(r.id)); names.push(String(r['이름']));
    });
    if (p.act === 'inin') frUndoAdded(added, by, done);
    else if (done.length) frUndoPush('inskip', names.join(', ') + ' 재고 아님', by, [], done);
    return { added: added };
  }
  if (p.act === 'undo') return frUndo(p.id, by);
  if (p.act === 'dict') return frDictSet(p);
  if (p.act === 'fav') {   // 5-6: m(JSON) 저장·고치기(같은 이름), del=이름 지우기
    var F = frMeals_('fr_fav', []), nm = p.del || frMenuClean_(p.m).name;
    F = F.filter(function (x) { return x.name !== nm; });
    if (!p.del) F.unshift(frMenuClean_(p.m));
    PropertiesService.getScriptProperties().setProperty('fr_fav', JSON.stringify(F.slice(0, 30)));
    return { ok: 1 };
  }
  if (p.act === 'plan') {   // 5-5: d 날짜에 m(JSON), m 없으면 그날 비움. 1주 넘게 지난 날은 지움
    if (!/^\d{4}-\d{2}-\d{2}$/.test(p.d || '')) throw new Error('날짜가 이상해요');
    var P = frMeals_('fr_plan', {}), old = frPlus(frToday(), -7);
    if (p.m) P[p.d] = frMenuClean_(p.m); else delete P[p.d];
    for (var d in P) if (d < old) delete P[d];
    PropertiesService.getScriptProperties().setProperty('fr_plan', JSON.stringify(P));
    return { ok: 1 };
  }
  var r = frFind(p.id);
  if (String(+r.updatedAt || 0) !== String(+p.base || 0)) return { conflict: 1, row: frItem(r), gone: r['상태'] !== '있음' ? 1 : 0 };
  var out = {}, snap = frSnap(r);
  if (p.act === 'update') {
    var f = JSON.parse(p.f || '{}');
    if (f.name) r['이름'] = String(f.name).slice(0, 30);
    if (/^(냉장|냉동|실온)$/.test(f.loc)) r['위치'] = f.loc;
    if (f.qty != null && +f.qty >= 0) r['수량'] = +f.qty;
    if (f.use == null && f.exp != null) f.use = f.exp;   // 예전 화면(대기열에 남은 요청)
    if (f.use != null) r['소비기한'] = frYmd(f.use);
    if (f.sell != null) r['유통기한'] = frYmd(f.sell);
    if (f.use != null || f.sell != null) r['기한출처'] = frExp(r) ? (FR_SRC.indexOf(f.src) > -1 ? f.src : '직접') : '';
    if (f.memo != null) r['메모'] = String(f.memo).slice(0, 60);
    frLog(r['이름'], '수정', by, r.id);
  } else if (p.act === 'qty') {
    r['수량'] = Math.max(0, (r['수량'] === '' ? 1 : +r['수량']) + (+p.d || 0));
    if (r['수량'] === 0) { r['상태'] = '다먹음'; out.askShop = 1; frLog(r['이름'], '다먹음', by, r.id); }
  } else if (p.act === 'eat' || p.act === 'toss') {
    r['상태'] = p.act === 'eat' ? '다먹음' : '버림';
    frLog(r['이름'], r['상태'], by, r.id);
    if (p.act === 'eat' && p.shop) out.shop = shopDo_('add', { item: String(r['이름']), by: by, src: '다먹음' });   // 장보기 잠금은 이미 잡고 있음(같은 스크립트 잠금)
  } else if (p.act === 'oops') {
    r['상태'] = '취소'; frLog(r['이름'], '잘못넣음', by, r.id);
  } else if (p.act === 'open') {   // 1-14: 뜯으면 기한이 '오늘 + 개봉 후 일수'로 (원래 기한이 더 빠르면 그대로)
    var om = frMatch(String(r['이름']), dict), od = +p.days > 0 ? Math.min(60, Math.round(+p.days)) : om && om.o;
    if (!od) throw new Error('개봉 후 며칠 먹을 수 있는지 품목사전에 적어 주세요');
    var oe = frPlus(frToday(), od), ce = frExp(r);
    r['소비기한'] = !ce || ce > oe ? oe : ce;   // 유통기한만 있었으면 그 날짜를 소비기한으로 옮겨 적음
    r['기한출처'] = '개봉'; frLog(r['이름'], '개봉', by, r.id);
  } else throw new Error('알 수 없는 요청');
  r.updatedAt = now; r.updatedBy = by;
  frWrite('재고', r);
  frUndoPush(p.act, String(r['이름']) + ' ' + (p.act === 'qty' ? '수량 ' + r['수량'] : { update: '고침', eat: '다 먹음', toss: '버림', open: '개봉', oops: '잘못 넣음' }[p.act]), by, [{ id: String(r.id), before: snap, up: now }]);
  out.row = frItem(r); out.gone = r['상태'] !== '있음' ? 1 : 0;
  return out;
}

/* ---------------- P1: AI 입력 · 메뉴 추천 ----------------
 * POST {type:'fridgeread', kind:order|photo|receipt, images:[base64 jpeg…]} → {items:[{raw,name,ai,qty,unit,loc,exp,src,no,shop}]}  저장 안 함
 * POST {type:'fridgesave', rows:[…위 항목, 사람이 고친 값], by} → 재고에 넣고, 맞는 장보기는 체크(받은편지함 안 감), 고친 이름은 별칭으로 배움
 * GET  type=fridge&act=menu&only=1&kid=1 → {menus:[{name,min,use,steps,missing:[{n,opt}]}]} / act=menupick name,use / act=set k,v
 * 사진은 읽기만 하고 저장하지 않음. GEMINI_KEY·LETTER_MODELS는 Code.gs 것을 같이 씀 */
var FR_KIND = { order: '온라인 장보기(쿠팡·컬리 등) 주문내역 화면 캡처', photo: '장바구니나 냉장고 칸을 찍은 사진', receipt: '마트 영수증 사진', pack: '상품 하나의 포장을 찍은 사진(그 상품 하나만)' };
var FR_SRC = ['포장', '사전', 'AI', '직접', '추정', '개봉'];
function frSetting(k, d) { var v = d; try { frRead('설정').forEach(function (r) { if (r['키'] === k) v = r['값']; }); } catch (e) {} return v; }
function frAiOn() { var v = frSetting('AI사용', true); return !(v === false || v === 'FALSE' || v === 0 || v === '0'); }
function frAiCheck() {
  if (!GEMINI_KEY) throw new Error('서버에 GEMINI_KEY가 없어요');
  if (!frAiOn()) throw new Error('AI 사용이 꺼져 있어요');
}
function frGemini(parts, schema) {
  var lastErr = '';
  for (var m = 0; m < LETTER_MODELS.length; m++) {
    var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + LETTER_MODELS[m] + ':generateContent', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true, headers: { 'x-goog-api-key': GEMINI_KEY },
      payload: JSON.stringify({ contents: [{ parts: parts }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: schema, temperature: 0.2, thinkingConfig: { thinkingLevel: 'minimal' } } })
    });
    var code = res.getResponseCode(), body = res.getContentText();
    if (code !== 200) { lastErr += LETTER_MODELS[m] + ' ' + code + ' ' + body.slice(0, 160) + ' | '; continue; }
    return JSON.parse(JSON.parse(body).candidates[0].content.parts[0].text);
  }
  throw new Error('AI 읽기 실패: ' + lastErr);
}
function frSquash(s) { return String(s || '').replace(/\s+/g, ''); }
function frExact(raw, dict) {   // 전에 사람이 고쳐 준 이름(별칭)과 똑같은 것
  var t = frSquash(raw); if (!t) return null;
  return dict.filter(function (d) { return d.a && d.a.split(',').some(function (w) { return frSquash(w) === t; }); })[0] || null;
}
function frShopFor(name, shop, dict) {   // 아직 안 산 장보기 중 같은 품목
  var m = frMatch(name, dict), t = frSquash(name);
  var x = shop.filter(function (s) { if (s.done) return false; var sm = frMatch(s.t, dict), st = frSquash(s.t);
    return (m && sm && sm.n === m.n) || st === t || (st.length > 1 && t.indexOf(st) > -1); })[0];
  return x ? x.id : '';
}
function frReadAi(p) {
  frAiCheck();
  var imgs = (p.images || []).slice(0, 4); if (!imgs.length) throw new Error('사진이 없어요');
  var dict = frDict(), today = frToday();
  var prompt = (FR_KIND[p.kind] || FR_KIND.photo) + '이에요(' + imgs.length + '장). 오늘은 ' + today + '. 집에 들어온 물건을 뽑아 주세요.\n' +
    '- raw: 화면·포장에 적힌 상품명 그대로 짧게 (예: "서울우유 1L")\n' +
    '- name: 집에서 부르는 짧은 이름 (예: "우유", "두부", "만두"). 우리 집 품목 이름 중 같은 것이 있으면 그 이름: ' + dict.map(function (d) { return d.n; }).join(', ') + '\n' +
    '- qty: 개수(숫자), unit: 단위(개·모·단·봉·팩·통·구 등)\n- loc: 냉장·냉동·실온 중 보관할 곳\n' +
    '- use: 포장에 "소비기한"(또는 "까지 드세요")으로 적힌 날짜 YYYY-MM-DD, 없으면 ""\n- sell: 포장에 "유통기한"으로 적힌 날짜 YYYY-MM-DD, 없으면 "". 글자 없이 날짜만 있으면 use에. 두 날짜를 서로 옮겨 적지 마세요\n- days: use·sell이 모두 없을 때 오늘부터 먹을 수 있는 날 수 어림 (모르면 0)\n' +
    '- food: 먹거리면 true, 휴지·세제 같은 생활용품이면 false\n- price: 그 줄의 결제 금액(원, 숫자). 할인 뒤 금액이 보이면 그것, 안 보이면 0\n' +
    '이름·주소·전화번호·결제 정보는 읽지도 넣지도 마세요. 배송비·할인·쿠폰·합계 줄은 빼요. 여러 장에 같은 상품이 겹치면 한 번만. 영수증 줄임말은 흔한 상품명으로 풀어요. 보이지 않는 것은 지어내지 마세요.';
  var schema = { type: 'OBJECT', properties: { items: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
    raw: { type: 'STRING' }, name: { type: 'STRING' }, qty: { type: 'NUMBER' }, unit: { type: 'STRING' }, loc: { type: 'STRING', enum: ['냉장', '냉동', '실온'] },
    use: { type: 'STRING' }, sell: { type: 'STRING' }, days: { type: 'NUMBER' }, food: { type: 'BOOLEAN' }, price: { type: 'NUMBER' } }, required: ['raw', 'name', 'qty', 'loc', 'food'] } } }, required: ['items'] };
  var parts = imgs.map(function (b) { return { inlineData: { mimeType: 'image/jpeg', data: b } }; }).concat([{ text: prompt }]);
  var shop = shopList();
  var items = (frGemini(parts, schema).items || []).slice(0, 40).map(function (it) {
    var raw = String(it.raw || '').trim().slice(0, 40), ai = String(it.name || raw).trim().slice(0, 30);
    var m = frExact(raw, dict) || frMatch(ai, dict) || frMatch(raw, dict), today2 = today;
    var ok = function (v) { v = frYmd(v); return v && v >= frPlus(today2, -1) ? v : ''; };   // 어제보다 앞이면 잘못 읽은 것
    var name = m ? m.n : ai, use = ok(it.use || it.exp), sell = ok(it.sell), exp = use || sell, src = '';
    if (exp) src = '포장';
    else if (m && m.days) { exp = use = frPlus(today2, m.days); src = '사전'; }
    else if (+it.days > 0) { exp = use = frPlus(today2, Math.min(730, Math.round(+it.days))); src = 'AI'; }
    else exp = '';
    var no = m ? m.no : it.food === false;
    return { raw: raw, name: name, ai: name, qty: Math.max(1, Math.round(+it.qty || 1)), unit: String(it.unit || '').slice(0, 4),
      loc: m && m.l ? m.l : (/^(냉장|냉동|실온)$/.test(it.loc) ? it.loc : '냉장'), exp: exp, use: use, sell: sell, src: src, no: !!no, price: Math.max(0, Math.round(+it.price || 0)), shop: no ? '' : frShopFor(name, shop, dict) };
  });
  return { items: items };
}
function frLearn(raw, name, loc) {   // AI가 읽은 이름을 사람이 고치면 그 상품명을 별칭으로
  raw = String(raw || '').trim(); if (!raw || frSquash(raw) === frSquash(name)) return;
  if (frDict().some(function (d) { return frSquash(d.n) === frSquash(raw); })) return;   // 읽은 이름이 이미 사전 이름이면 이번만 다르게 부른 것
  var rows = frRead('품목사전'), r = rows.filter(function (x) { return String(x['이름']) === name; })[0];
  if (r) {
    var a = String(r['별칭'] || '').split(',').filter(String);
    if (a.some(function (w) { return frSquash(w) === frSquash(raw); })) return;
    r['별칭'] = a.concat([raw]).join(','); frWrite('품목사전', r);
  } else frWrite('품목사전', { '이름': name, '별칭': raw, '기본위치': loc || '냉장', '재고아님': false, '자주씀': false });
  CacheService.getScriptCache().remove('fr_dict');
}
/* ---------- 2-12 바코드 스캔 · 2-13 바코드 기억 ----------
 * 품목사전 '바코드' 열에 쉼표로 여러 개. 처음 보는 번호는 식품안전나라 C005(바코드연계제품정보), 거기 없으면 Open Food Facts(무료, 키 없음)에서 이름만 찾음.
 * 스크립트 속성 FOOD_KEY가 없으면 뒤엣것만 봄. 둘 다 못 찾으면 화면이 포장 사진·직접 입력으로 넘어감. 서버로 오는 건 번호뿐 */
function frCode(v) {   // 숫자 8·13자리(12자리 UPC-A는 앞에 0), 확인 숫자까지 맞아야 함. 아니면 ''
  v = String(v == null ? '' : v).replace(/[\s-]/g, ''); if (/^\d{12}$/.test(v)) v = '0' + v;
  if (!/^(\d{8}|\d{13})$/.test(v)) return '';
  for (var s = 0, i = 0; i < v.length; i++) s += +v[v.length - 1 - i] * (i % 2 ? 3 : 1);
  return s % 10 ? '' : v;
}
function frCodes(r) { return String(r['바코드'] == null ? '' : r['바코드']).split(',').map(frCode).filter(String); }
function frBarcode(code) {
  code = frCode(code); if (!code) throw new Error('바코드 번호가 맞지 않아요');
  var dict = frDict(), hit = dict.filter(function (d) { return (d.b || '').split(',').indexOf(code) > -1; })[0];
  if (hit) return { code: code, name: hit.n, raw: '', from: '사전' };
  var key = PropertiesService.getScriptProperties().getProperty('FOOD_KEY'), why = key ? 'fail' : 'nokey';
  var found = function (nm, from) { var raw = String(nm).replace(/\s+/g, ' ').trim().slice(0, 40), m = frExact(raw, dict) || frMatch(raw, dict); return { code: code, name: m ? m.n : raw.slice(0, 30), raw: raw, from: from }; };
  if (key) try {   // 이 서비스는 http만 됨
    var j = JSON.parse(UrlFetchApp.fetch('http://openapi.foodsafetykorea.go.kr/api/' + encodeURIComponent(key) + '/C005/json/1/5/BAR_CD=' + code, { muteHttpExceptions: true }).getContentText());
    var rc = ((j.C005 || j).RESULT || {}).CODE, L = (j.C005 || {}).row || [];
    var x = L.filter(function (r) { return r.PRDLST_NM && !r.END_DT; })[0] || L.filter(function (r) { return r.PRDLST_NM; })[0];   // 생산 중단 안 된 것 먼저
    if (x) return found(x.PRDLST_NM, '공공');
    if (rc === 'INFO-200') why = 'none';
  } catch (e) {}   // 주소에 키가 있어 오류 글은 내보내지 않음
  try {
    var o = JSON.parse(UrlFetchApp.fetch('https://world.openfoodfacts.org/api/v2/product/' + code + '.json?fields=product_name,product_name_ko', { muteHttpExceptions: true }).getContentText()).product || {};
    var nm = String(o.product_name_ko || o.product_name || '').trim(); if (nm) return found(nm, 'OFF');
  } catch (e) {}
  return { code: code, name: '', raw: '', from: '', why: why };
}
function frBarLearn(code, name, loc) {   // 저장한 이름의 사전 행에 바코드를 남김. 다른 행에 있던 같은 번호는 옮김
  code = frCode(code); if (!code) return;
  var rows = frRead('품목사전'), dict = frDict(), al = frExact(name, dict), to = rows.filter(function (r) { return String(r['이름']) === name; })[0] ||
    (al && rows.filter(function (r) { return String(r['이름']) === al.n; })[0]);
  rows.forEach(function (r) {
    var L = frCodes(r); if (r === to || L.indexOf(code) < 0) return;
    r['바코드'] = L.filter(function (c) { return c !== code; }).join(','); frWrite('품목사전', r);
  });
  if (!to) {   // 새 품목: 비슷한 품목("서울우유" → 우유)의 분류·보관일수를 물려받음
    var m = frMatch(name, dict) || {};
    to = { '이름': name, '카테고리': m.c || '', '기본위치': loc, '기본보관일수': m.days || '', '매장구역': m.z || '', '재고아님': !!m.no, '자주씀': false, '개봉후일수': m.o || '' };
  }
  var has = frCodes(to);
  if (has.indexOf(code) < 0) { to['바코드'] = has.concat([code]).join(','); frWrite('품목사전', to); }
  CacheService.getScriptCache().remove('fr_dict');
}
function frSaveAi(p) {
  var lock = LockService.getScriptLock(); try { lock.waitLock(10000); } catch (e) { return { error: '잠시 뒤 다시 해 주세요' }; }
  try {
    var by = String(p.by || '').slice(0, 10), today = frToday(), now = Date.now(), added = [], chk = {};
    (p.rows || []).slice(0, 40).forEach(function (x, i) {
      var name = String(x.name || '').replace(/\s+/g, ' ').trim().slice(0, 30); if (!name) return;
      var loc = /^(냉장|냉동|실온)$/.test(x.loc) ? x.loc : '냉장', use = frYmd(x.use != null ? x.use : x.exp), sell = frYmd(x.sell), exp = use || sell;
      var m = frMatch(name);
      var o = { id: Utilities.getUuid().slice(0, 8), '이름': name, '카테고리': m ? m.c : '', '위치': loc, '수량': Math.max(1, Math.round(+x.qty || 1)), '단위': String(x.unit || '').slice(0, 4),
        '구매일': today, '소비기한': use, '유통기한': sell, '기한출처': exp ? (FR_SRC.indexOf(x.src) > -1 ? x.src : '직접') : '', '상태': '있음', updatedAt: now + i, updatedBy: by };
      frWrite('재고', o); frLog(name, x.code ? '넣음(바코드)' : '넣음(AI)', by, o.id, Math.round(+x.price || 0)); added.push(frItem(o));
      if (x.code) frBarLearn(x.code, name, loc);   // 별칭보다 먼저: 새 품목 행이 분류·보관일수를 물려받게
      if (x.ai && x.ai !== name) frLearn(x.raw, name, loc);
      if (x.shop) chk[x.shop] = 1;
    });
    frUndoAdded(added, by, []);
    var n = 0;
    if (Object.keys(chk).length) {   // 냉장고 앱이 체크: 이미 재고에 넣었으니 '장 본 것'에는 넣지 않음
      var L = shopList(); L.forEach(function (s) { if (chk[s.id] && !s.done) { s.done = Date.now(); s.src = s.src || '냉장고앱'; n++; } }); shopSave(L);
    }
    return { added: added, checked: n };
  } finally { try { lock.releaseLock(); } catch (e) {} }
}
function frMenu(p) {
  frAiCheck();
  var L = frList(), have = L.items.filter(function (x) { return !x.exp || x.exp >= L.today; });
  if (!have.length) throw new Error('재고가 없어요');
  var day = function (x) { if (!x.exp) return '기한 없음'; var n = Math.round((Date.parse(x.exp) - Date.parse(L.today)) / 864e5); return n === 0 ? '오늘까지' : 'D-' + n; };
  have.sort(function (a, b) { return (a.exp || '9') < (b.exp || '9') ? -1 : 1; });
  var prompt = '우리 집 냉장고 재고예요 (곧 먹어야 할 순): ' + have.map(function (x) { return x.name + '(' + day(x) + ', ' + x.qty + (x.unit || '개') + ')'; }).join(', ') + '\n' +
    '간장·소금·설탕·식용유·참기름·후추·다진마늘은 늘 있다고 봐요. 오늘 저녁 집밥 메뉴 3개를 추천해 주세요. 기한이 가까운 재료를 먼저 쓰는 메뉴를 앞에.\n' +
    (p.only ? '재고에 있는 재료만으로 만들 수 있는 메뉴만 (missing은 빈 배열).\n' : '없는 재료는 메뉴마다 2개까지, 빼도 되는 것은 opt=true.\n') +
    (p.kid ? '5살 아이도 같이 먹어요: 맵지 않게(고춧가루·고추장·청양고추 없이), 아이가 먹기 쉽게.\n' : '') +
    '- name: 메뉴 이름\n- min: 걸리는 시간(분)\n- use: 쓰는 재고 이름 (위 이름 그대로)\n- steps: 만드는 순서 3~4줄, 한 줄은 짧게\n- missing: 재고에 없는 재료 {n, opt}';
  var schema = { type: 'OBJECT', properties: { menus: { type: 'ARRAY', items: { type: 'OBJECT', properties: {
    name: { type: 'STRING' }, min: { type: 'NUMBER' }, use: { type: 'ARRAY', items: { type: 'STRING' } }, steps: { type: 'ARRAY', items: { type: 'STRING' } },
    missing: { type: 'ARRAY', items: { type: 'OBJECT', properties: { n: { type: 'STRING' }, opt: { type: 'BOOLEAN' } }, required: ['n'] } } }, required: ['name', 'use', 'steps'] } } }, required: ['menus'] };
  var names = have.map(function (x) { return x.name; });
  return { menus: (frGemini([{ text: prompt }], schema).menus || []).slice(0, 3).map(function (m) {
    return { name: String(m.name || '').slice(0, 30), min: Math.round(+m.min || 0), use: (m.use || []).map(String).filter(function (u) { return names.indexOf(u) > -1; }),
      steps: (m.steps || []).map(function (s) { return String(s).slice(0, 60); }).slice(0, 5),
      missing: p.only ? [] : (m.missing || []).slice(0, 3).map(function (x) { return { n: String(x.n || '').slice(0, 20), opt: !!x.opt }; }).filter(function (x) { return x.n; }) };
  }) };
}
function frSet(k, v) {
  if (['AI사용', '임박기준일', '카테고리순서', '구역순서', '장보기알림'].indexOf(k) < 0) throw new Error('바꿀 수 없는 설정이에요');
  var r = frRead('설정').filter(function (x) { return x['키'] === k; })[0] || { '키': k };
  r['값'] = k === 'AI사용' || k === '장보기알림' ? String(v) === '1' : k === '임박기준일' ? Math.max(0, Math.min(14, +v || 0))
    : String(v || '').split(',').map(function (s) { return s.trim().slice(0, 10); }).filter(String).slice(0, 20).join(',');
  frWrite('설정', r);
  return { ok: 1 };
}
// 장보기에 넣을 때 재고에 이미 있으면 알려 줌 (3-6): "두부 · 냉장에 1모 있어요 (D-4)"
function frHave(items) {
  var L = frList(), dict = frDict(), out = [];
  String(items || '').split(/[,\n]/).forEach(function (t) {
    t = t.trim(); if (!t) return;
    var m = frMatch(t, dict), st = frSquash(t);
    var hit = L.items.filter(function (x) { var xm = frMatch(x.name, dict); return (m && xm && xm.n === m.n) || frSquash(x.name) === st; });
    if (!hit.length) return;
    hit.sort(function (a, b) { return (a.exp || '9') < (b.exp || '9') ? -1 : 1; });
    var x = hit[0], n = x.exp ? Math.round((Date.parse(x.exp) - Date.parse(L.today)) / 864e5) : null;
    out.push({ t: t, n: n, msg: t + ' · ' + x.loc + '에 ' + x.qty + (x.unit || '개') + ' 있어요' + (n == null ? '' : n < 0 ? ' (기한 지남)' : n === 0 ? ' (오늘까지)' : ' (D-' + n + ')') + (hit.length > 1 ? ' 외 ' + (hit.length - 1) : '') });
  });
  return out;
}

/* ---------------- P0.5: 되돌리기 · 품목사전 관리 · 순서 바꾸기 ----------------
 * 되돌리기: 재고를 바꾼 동작마다 바꾸기 전 행을 스크립트 속성 fr_undo에 10개까지 남김.
 *   undo는 그 뒤에 아무도 안 고친 품목만 되돌림(updatedAt 비교) — 다른 사람 수정을 덮지 않음.
 *   shortcut: 다 먹음+장보기를 되돌려도 장보기에 넣은 줄은 남음(장보기에서 지우면 됨) */
var FR_CATS = ['채소', '과일', '정육', '유제품', '반찬', '냉동식품', '소스', '음료', '간식', '생활'];
var FR_ZONES = ['채소', '정육', '유제품', '반찬', '냉동', '생활'];
function frOrder(k, d) { var v = String(frSetting(k, '') || '').split(',').filter(String); return v.length ? v : d; }
function frZones() { return frOrder('구역순서', FR_ZONES); }   // Code.gs 장보기 응답에도 씀
function frSnap(r) { var o = {}; FR_HEAD['재고'].forEach(function (k) { o[k] = r[k] instanceof Date ? frYmd(r[k]) : r[k]; }); return o; }
function frUndoGet() { var v = PropertiesService.getScriptProperties().getProperty('fr_undo'); return v ? JSON.parse(v) : []; }
function frUndoPush(kind, label, by, rows, inbox) {
  var L = frUndoGet(), last = L[L.length - 1], now = Date.now();
  if (kind === 'qty' && last && last.kind === 'qty' && last.rows[0].id === rows[0].id && last.by === by && now - last.t < 120000) {
    last.rows[0].up = rows[0].up; last.label = label; last.t = now;   // −1 −1 −1 은 한 줄로
  } else L.push({ id: String(now) + Math.floor(Math.random() * 1000), t: now, at: Utilities.formatDate(new Date(), 'Asia/Seoul', 'M/d HH:mm'), by: by, kind: kind, label: label.slice(0, 60), rows: rows, inbox: inbox || [] });
  L = L.slice(-10);
  while (L.length > 1 && JSON.stringify(L).length > 8500) L.shift();   // 속성 한 칸 9KB 한도
  PropertiesService.getScriptProperties().setProperty('fr_undo', JSON.stringify(L));
}
function frUndoAdded(added, by, inbox) {
  if (added.length) frUndoPush('add', added.map(function (x) { return x.name; }).join(', ') + ' 넣음', by, added.map(function (x) { return { id: x.id, before: null, up: x.up }; }), inbox);
}
function frGa(w) { var c = w.charCodeAt(w.length - 1) - 44032; return w + (c >= 0 && c < 11172 && c % 28 ? '이' : '가'); }   // 상석이 · 현주가
function frUndo(id, by) {
  var L = frUndoGet(), e = L.filter(function (x) { return x.id === String(id); })[0];
  if (!e) throw new Error('이미 되돌렸거나 오래된 동작이에요');
  var all = frRead('재고'), now = Date.now();
  var pairs = e.rows.map(function (u) {
    var r = all.filter(function (x) { return String(x.id) === u.id; })[0];
    if (!r || String(+r.updatedAt || 0) !== String(u.up)) throw new Error('그 뒤에 ' + frGa(r && r.updatedBy || '누군가') + ' 또 고쳐서 되돌릴 수 없어요');
    return [u, r];
  });
  pairs.forEach(function (x) {
    var u = x[0], r = x[1];
    if (u.before) Object.keys(u.before).forEach(function (k) { r[k] = u.before[k]; }); else r['상태'] = '취소';   // 넣은 것은 빼기
    r.updatedAt = now; r.updatedBy = by; frWrite('재고', r);
  });
  if (e.inbox.length) frRead('장본것').forEach(function (r) { if (e.inbox.indexOf(String(r.id)) > -1) { r['처리'] = '대기'; frWrite('장본것', r); } });
  frLog(e.label, '되돌림', by, '');
  PropertiesService.getScriptProperties().setProperty('fr_undo', JSON.stringify(L.filter(function (x) { return x !== e; })));
  return { ok: 1, label: e.label };
}
// 품목사전 고치기·새로 넣기. n = 원래 이름(없으면 새 품목)
function frDictSet(p) {
  var f = JSON.parse(p.f || '{}'), name = String(f.n || '').replace(/\s+/g, ' ').trim().slice(0, 20);
  if (!name) throw new Error('이름을 적어 주세요');
  var rows = frRead('품목사전'), old = String(p.n || '');
  var r = old ? rows.filter(function (x) { return String(x['이름']) === old; })[0] : null;
  if (name !== old && rows.some(function (x) { return String(x['이름']) === name; })) throw new Error('이미 있는 이름이에요');
  r = r || {};
  r['이름'] = name;
  r['별칭'] = String(f.a || '').split(',').map(function (s) { return s.trim(); }).filter(String).join(',').slice(0, 100);
  r['카테고리'] = String(f.c || '').slice(0, 10);
  r['기본위치'] = /^(냉장|냉동|실온)$/.test(f.l) ? f.l : '냉장';
  r['기본보관일수'] = +f.days > 0 ? Math.min(730, Math.round(+f.days)) : '';
  r['매장구역'] = String(f.z || '').slice(0, 10);
  r['재고아님'] = !!f.no; r['자주씀'] = !!f.f;
  r['개봉후일수'] = +f.o > 0 ? Math.min(60, Math.round(+f.o)) : '';
  frWrite('품목사전', r);
  CacheService.getScriptCache().remove('fr_dict');
  return { dict: frList().dict };
}

/* ---------- P2: 기록으로 계산 (지난 가격 3-12 · 살 때가 됐어요 4-5 · 아침 알림 6-3 · 장보기 알림 6-4) ---------- */
function frBuys() {   // 품목사전 이름별 넣은 날짜·가격 (오래된 순). 6시간 캐시
  var c = CacheService.getScriptCache(), hit = c.get('fr_buys');
  if (hit) return JSON.parse(hit);
  var dict = frDict(), by = {};
  frLogs().forEach(function (r) {
    if (r.act !== '넣음') return;
    var m = frMatch(r.n, dict), n = m ? m.n : r.n, d = r.d;
    var b = by[n] = by[n] || { d: [], p: 0, pd: '' };
    if (b.d[b.d.length - 1] !== d) b.d.push(d);   // 같은 날 여러 번 넣은 건 한 번
    if (r.won) { b.p = r.won; b.pd = d; }
  });
  var j = JSON.stringify(by); if (j.length < 90000) c.put('fr_buys', j, 21600);   // 캐시 한 칸 100KB 제한
  return by;
}
// 4-5: 4주 넘게 3번 이상 산 품목이 평균 주기만큼 지났고, 재고·장보기에 없으면 제안 (최대 5개)
function frDue() {
  try {
    var by = frBuys(), today = frToday(), dict = frDict(), out = [];
    var have = frRead('재고').filter(function (r) { return r['상태'] === '있음'; }).map(function (r) { var m = frMatch(String(r['이름']), dict); return m ? m.n : String(r['이름']); });
    var shop = shopList().filter(function (s) { return !s.done; }).map(function (s) { var m = frMatch(s.t, dict); return m ? m.n : s.t; });
    Object.keys(by).forEach(function (n) {
      var d = by[n].d; if (d.length < 3) return;
      var span = (Date.parse(d[d.length - 1]) - Date.parse(d[0])) / 864e5; if (span < 28) return;
      var every = Math.round(span / (d.length - 1)), since = Math.round((Date.parse(today) - Date.parse(d[d.length - 1])) / 864e5);
      if (since >= every && have.indexOf(n) < 0 && shop.indexOf(n) < 0) out.push({ n: n, every: every, since: since });
    });
    return out.sort(function (a, b) { return b.since / b.every - a.since / a.every; }).slice(0, 5);
  } catch (e) { return []; }
}
/* 8-2~8-5 통계: 최근 6개월. 버린 것 · 자주 사는 것과 주기 · 월별 식비(영수증·주문내역 가격 합계, 재고아님 품목은 뺌) */
function frLogs() {   // 기록에서 되돌린 것을 뺀 넣음·버림 [{d, act, n, won}] (되돌려도 기록 줄은 남아 있어 재고의 지금 상태로 확인)
  var st = {}, seen = {}, out = [];
  frRead('재고').forEach(function (r) { st[r.id] = r['상태']; });
  frRead('기록').forEach(function (r) {
    var act = /^넣음/.test(r['동작'] || '') ? '넣음' : r['동작'], id = String(r['재고id'] || '');
    if ((act !== '넣음' && act !== '버림') || !r['품목']) return;
    if (id && st[id] && (act === '넣음' ? st[id] === '취소' : st[id] !== '버림')) return;
    if (id && seen[act + id]) return; seen[act + id] = 1;   // 버림 → 되돌림 → 버림은 한 번
    out.push({ d: r['일시'] instanceof Date ? Utilities.formatDate(r['일시'], 'Asia/Seoul', 'yyyy-MM-dd') : String(r['일시']).slice(0, 10), act: act, n: String(r['품목']), won: +r['가격'] > 0 ? +r['가격'] : 0 });
  });
  return out.filter(function (r) { return /^\d{4}-\d{2}-\d{2}$/.test(r.d); }).sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; });
}
function frStats() {
  var L = frLogs(), dict = frDict(), today = frToday(), mon = frPlus(today, -((new Date(today + 'T00:00:00Z').getUTCDay() + 6) % 7)), M = [], by = {}, week = 0, map = {};
  for (var i = 5; i >= 0; i--) { var t = new Date(Date.UTC(+today.slice(0, 4), +today.slice(5, 7) - 1 - i, 1)).toISOString().slice(0, 7); M.push({ m: t, won: 0, toss: 0 }); }
  var from = M[0].m, since = L.length ? L[0].d : '';
  L.forEach(function (r) {
    var m = map[r.n] = map[r.n] || frMatch(r.n, dict) || { n: r.n }, b = by[m.n] = by[m.n] || { n: m.n, days: [], toss: 0, last: '' }, x = M.filter(function (y) { return y.m === r.d.slice(0, 7); })[0];
    if (!x) return;
    if (r.act === '버림') { x.toss++; b.toss++; b.last = r.d; if (r.d >= mon) week++; return; }
    if (!m.no) x.won += r.won;
    if (b.days[b.days.length - 1] !== r.d) b.days.push(r.d);   // 같은 날 여러 번 넣은 건 한 번 산 것
  });
  var all = Object.keys(by).map(function (k) { return by[k]; });
  return { since: since, week: week, months: M.filter(function (x) { return since && x.m >= since.slice(0, 7); }),   // 기록이 없던 달은 0으로 보이지 않게 뺌
    toss: all.filter(function (b) { return b.toss; }).sort(function (a, b) { return b.toss - a.toss || (a.last < b.last ? 1 : -1); }).slice(0, 8).map(function (b) { return { n: b.n, c: b.toss, last: b.last, buy: b.days.length }; }),
    buys: all.filter(function (b) { return b.days.length > 1; }).sort(function (a, b) { return b.days.length - a.days.length; }).slice(0, 10).map(function (b) {
      var d = b.days, span = Math.round((Date.parse(d[d.length - 1]) - Date.parse(d[0])) / 864e5);
      return { n: b.n, c: d.length, last: d[d.length - 1], every: d.length > 2 && span >= 28 ? Math.round(span / (d.length - 1)) : 0 };   // 주기는 '살 때가 됐어요'와 같은 기준(3번 이상, 4주 이상)
    }) };
}
// 3-12: 장보기 품목별 최근 산 가격 {장보기 글자: '3,980원 · 12/10'}
function frPrices(L) {
  try {
    var by = frBuys(), dict = frDict(), out = {};
    L.forEach(function (s) { var m = frMatch(s.t, dict), b = by[m ? m.n : s.t]; if (b && b.p) out[s.t] = String(b.p).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원 · ' + +b.pd.slice(5, 7) + '/' + +b.pd.slice(8, 10); });
    return out;
  } catch (e) { return {}; }
}
// 6-3: 아침 8시 알림 한 줄 (지났거나 오늘까지인 것이 있을 때만)
function frMorningLine() {
  var today = frToday(), L = frRead('재고').filter(function (r) { var e = frExp(r); return r['상태'] === '있음' && e && e <= today; });
  return L.length ? '🧊 오늘까지 먹을 것 ' + L.length + '개 (' + L.slice(0, 3).map(function (r) { return r['이름']; }).join(', ') + (L.length > 3 ? ' 외' : '') + ')' : '';
}
function frShopPushOn() { var v = frSetting('장보기알림', true); return !(v === false || v === 'FALSE' || v === 0 || v === '0'); }
// 7-1·7-3·7-5: 아이패드 메인용 작은 요약 (5분 캐시, 오래된 아이패드가 시트를 기다리지 않게)
function frIpad() {
  var c = CacheService.getScriptCache(), hit = c.get('fr_ipad');
  if (hit) return JSON.parse(hit);
  var L = frList(), t = Date.parse(L.today), soon = [];
  L.items.forEach(function (x) { if (!x.exp) return; var d = Math.round((Date.parse(x.exp) - t) / 864e5); if (d <= L.soon) soon.push({ n: x.name, d: d }); });
  soon.sort(function (a, b) { return a.d - b.d; });
  var dow = (new Date(t).getUTCDay() + 6) % 7, mon = frPlus(L.today, -dow), toss = 0;   // 이번 주 월요일부터
  frLogs().forEach(function (r) { if (r.act === '버림' && r.d >= mon) toss++; });
  var out = { soon: soon.slice(0, 5), more: Math.max(0, soon.length - 5), toss: toss, at: Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH:mm') };
  c.put('fr_ipad', JSON.stringify(out), 300);
  return out;
}

/* ---------- 후보 1-14: 개봉 후 일수 ---------- */
var FR_OPEN = { '우유': 3, '두부': 2, '순두부': 1, '요거트': 5, '생크림': 3, '주스': 5, '햄': 3, '소시지': 3, '치즈': 7, '어묵': 3 };
function frAddCols(sh, name, v) {   // 머리줄에 빠진 열 이름을 채우고, 품목사전이면 개봉 후 일수 기본값도
  var H = FR_HEAD[name], h = v[0].slice();
  sh.getRange(1, 1, 1, H.length).setValues([H]);
  if (name === '품목사전') {
    var c = H.indexOf('개봉후일수');
    for (var i = 1; i < v.length; i++) if (FR_OPEN[v[i][0]]) { sh.getRange(i + 1, c + 1).setValue(FR_OPEN[v[i][0]]); v[i][c] = FR_OPEN[v[i][0]]; }
    CacheService.getScriptCache().remove('fr_dict');
  }
  for (var j = 1; j < v.length; j++) while (v[j].length < H.length) v[j].push('');
  return H;
}

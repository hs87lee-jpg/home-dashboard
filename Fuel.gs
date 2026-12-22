/**
 * 고급휘발유 최저·최고 (오피넷 '반경내 주유소' + '시도별 평균')
 * 키와 장소는 공개 저장소에 두지 않고 스크립트 속성에만 넣어요.
 *   FUEL_KEY    오피넷 인증키 (opinet.co.kr → 오픈 API → 인증키 발급)
 *   FUEL_SPOTS  '집|부산 ○○구 ○○로 00;회사|부산 ○○구 ○○로 00'  (주소 대신 '집|35.1,129.0' 위도,경도도 됨)
 *   FUEL_RADIUS (선택) 반경 m, 기본 3000, 오피넷 최대 5000
 * doGet: if (p.type === 'fuel') return out(cb, fuelState());
 * 응답 {at, prod, spots:[{name, n, top:[{p,nm,d}] 싼 순서 3곳, min, max(예전 화면용)}], avg:{p,diff}} · 키·장소가 없으면 {need:'key'|'spots'}
 * 3시간 캐시. 오피넷이 실패하면 마지막으로 받은 값에 stale:1을 붙여 돌려줘요.
 */
var FUEL_PROD = 'B034';   // 고급휘발유 (B027 보통휘발유, D047 경유)

function fuelState() {
  var props = PropertiesService.getScriptProperties(), keep = PropertiesService.getUserProperties();   // 키·장소는 스크립트 속성, 저장값(좌표·마지막 가격)은 사용자 속성
  var key = props.getProperty('FUEL_KEY'), spots = props.getProperty('FUEL_SPOTS');
  if (!key) return { need: 'key' };
  if (!spots) return { need: 'spots' };
  var cache = CacheService.getScriptCache(), hit = cache.get('fuel');
  if (hit) return JSON.parse(hit);
  var r;
  try { r = fuelFetch_(key, spots, props, keep); } catch (e) { r = { err: String(e && e.message || e).slice(0, 200) }; }
  if (r.err || !r.spots || !r.spots.length) {
    var last = keep.getProperty('fuel_last');
    if (last) { var o = JSON.parse(last); o.stale = 1; o.err = r.err || '가격을 못 받았어요'; cache.put('fuel', JSON.stringify(o), 900); return o; }
    cache.put('fuel', JSON.stringify(r), 900);
    return r;
  }
  keep.setProperty('fuel_last', JSON.stringify(r));
  cache.put('fuel', JSON.stringify(r), 3 * 3600);
  return r;
}

/* 편집기에서 실행해 확인: 캐시를 비우고 새로 받아 로그에 남김 */
function fuelTest() { CacheService.getScriptCache().remove('fuel'); Logger.log(JSON.stringify(fuelState())); }

function fuelFetch_(key, spotsRaw, props, keep) {
  var radius = Math.min(5000, Number(props.getProperty('FUEL_RADIUS')) || 3000);
  var spots = String(spotsRaw).split(';').map(function (s) { var a = s.split('|'); return { name: a[0].trim(), where: (a[1] || '').trim() }; })
    .filter(function (s) { return s.name && s.where; });
  var base = 'https://www.opinet.co.kr/api/';
  var reqs = spots.map(function (s) {
    var xy = fuelXY_(s.where, keep);
    return { url: base + 'aroundAll.do?out=json&certkey=' + encodeURIComponent(key) + '&x=' + xy.x.toFixed(1) + '&y=' + xy.y.toFixed(1) +
      '&radius=' + radius + '&sort=1&prodcd=' + FUEL_PROD, muteHttpExceptions: true };
  });
  reqs.push({ url: base + 'avgSidoPrice.do?out=json&certkey=' + encodeURIComponent(key) + '&prodcd=' + FUEL_PROD, muteHttpExceptions: true });
  var res = UrlFetchApp.fetchAll(reqs), out = { at: Utilities.formatDate(new Date(), 'Asia/Seoul', 'M/d HH:mm'), prod: FUEL_PROD, r: radius, spots: [] };
  spots.forEach(function (s, i) {
    var list = fuelOil_(res[i]).filter(function (o) { return Number(o.PRICE) > 0; })
      .sort(function (a, b) { return Number(a.PRICE) - Number(b.PRICE); });
    if (!list.length) return;
    var pick = function (o) { return { p: Math.round(Number(o.PRICE)), nm: String(o.OS_NM || ''), d: Math.round(Number(o.DISTANCE) || 0) }; };
    out.spots.push({ name: s.name, n: list.length, top: list.slice(0, 3).map(pick), min: pick(list[0]), max: pick(list[list.length - 1]) });
  });
  var avg = fuelOil_(res[res.length - 1]).filter(function (o) { return String(o.SIDONM).indexOf('부산') >= 0 && (!o.PRODCD || o.PRODCD === FUEL_PROD); })[0];
  if (avg) out.avg = { p: Math.round(Number(avg.PRICE)), diff: Math.round(Number(avg.DIFF) * 10) / 10 };
  if (!out.spots.length) out.err = '반경 안에 고급휘발유 가격이 없어요';
  return out;
}

function fuelOil_(resp) {
  if (resp.getResponseCode() !== 200) throw new Error('오피넷 ' + resp.getResponseCode());
  var j = JSON.parse(resp.getContentText()), oil = j && j.RESULT && j.RESULT.OIL;
  return oil ? (oil.length === undefined ? [oil] : oil) : [];
}

/* 주소(또는 '위도,경도') → 오피넷 KATEC 좌표. 주소 찾기는 한 번만 하고 속성에 저장 */
function fuelXY_(where, props) {
  var k = 'fuel_xy_' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, where)).slice(0, 10);
  var saved = props.getProperty(k);
  if (saved) return JSON.parse(saved);
  var ll = where.match(/^\s*(\d+\.\d+)\s*,\s*(\d+\.\d+)\s*$/), lat, lon;
  if (ll) { lat = Number(ll[1]); lon = Number(ll[2]); }
  else {
    var g = Maps.newGeocoder().setLanguage('ko').setRegion('kr').geocode(where);
    if (!g || g.status !== 'OK' || !g.results.length) throw new Error('주소를 못 찾았어요: ' + where);
    lat = g.results[0].geometry.location.lat; lon = g.results[0].geometry.location.lng;
  }
  var xy = fuelKatec_(lat, lon);
  props.setProperty(k, JSON.stringify(xy));
  return xy;
}

/* WGS84 위경도 → KATEC (Bessel, TM, 원점 38N 128E, k 0.9999, 400000/600000, towgs84 -146.43,507.89,681.46) */
function fuelKatec_(lat, lon) {
  var D = Math.PI / 180;
  // 1) WGS84 → 지심좌표 → Bessel 지심좌표(이동량 빼기) → Bessel 위경도
  var aW = 6378137, fW = 1 / 298.257223563, e2W = fW * (2 - fW);
  var p = lat * D, l = lon * D, Nw = aW / Math.sqrt(1 - e2W * Math.sin(p) * Math.sin(p));
  var X = Nw * Math.cos(p) * Math.cos(l) + 146.43, Y = Nw * Math.cos(p) * Math.sin(l) - 507.89, Z = Nw * (1 - e2W) * Math.sin(p) - 681.46;
  var a = 6377397.155, f = 1 / 299.1528128, e2 = f * (2 - f), r = Math.sqrt(X * X + Y * Y), phi = Math.atan2(Z, r * (1 - e2)), N;
  for (var i = 0; i < 6; i++) { N = a / Math.sqrt(1 - e2 * Math.sin(phi) * Math.sin(phi)); phi = Math.atan2(Z + e2 * N * Math.sin(phi), r); }
  var lam = Math.atan2(Y, X);
  // 2) 횡메르카토르
  var ep2 = e2 / (1 - e2), k0 = 0.9999, lat0 = 38 * D, lon0 = 128 * D;
  var M = function (q) { var e4 = e2 * e2, e6 = e4 * e2;
    return a * ((1 - e2 / 4 - 3 * e4 / 64 - 5 * e6 / 256) * q - (3 * e2 / 8 + 3 * e4 / 32 + 45 * e6 / 1024) * Math.sin(2 * q) +
      (15 * e4 / 256 + 45 * e6 / 1024) * Math.sin(4 * q) - (35 * e6 / 3072) * Math.sin(6 * q)); };
  N = a / Math.sqrt(1 - e2 * Math.sin(phi) * Math.sin(phi));
  var T = Math.pow(Math.tan(phi), 2), C = ep2 * Math.pow(Math.cos(phi), 2), A = (lam - lon0) * Math.cos(phi);
  var x = 400000 + k0 * N * (A + (1 - T + C) * Math.pow(A, 3) / 6 + (5 - 18 * T + T * T + 72 * C - 58 * ep2) * Math.pow(A, 5) / 120);
  var y = 600000 + k0 * (M(phi) - M(lat0) + N * Math.tan(phi) * (A * A / 2 + (5 - T + 9 * C + 4 * C * C) * Math.pow(A, 4) / 24 +
    (61 - 58 * T + T * T + 600 * C - 330 * ep2) * Math.pow(A, 6) / 720));
  return { x: x, y: y };
}

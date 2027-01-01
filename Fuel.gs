/**
 * 고급휘발유 최저·최고 (오피넷 '반경내 주유소' + '시도별 평균')
 * 키와 장소는 공개 저장소에 두지 않고 스크립트 속성에만 넣어요.
 *   FUEL_KEY    오피넷 인증키 (opinet.co.kr → 오픈 API → 인증키 발급)
 *   FUEL_SPOTS  '집|부산 ○○구 ○○로 00;회사|부산 ○○구 ○○로 00'  (주소 대신 '집|35.1,129.0' 위도,경도도 됨)
 *   FUEL_RADIUS (선택) 반경 m, 기본 3000, 오피넷 최대 5000
 * doGet: if (p.type === 'fuel') return out(cb, fuelState());
 * 응답 {at, prod, spots:[{name, n, top:[{p,nm,d}] 싼 순서 3곳, min, max(예전 화면용)}], avg:{p,diff}} · 키·장소가 없으면 {need:'key'|'spots'}
 * doGet: if (p.type === 'fuelnear') return out(cb, fuelNear(p.ll, p.far === '1'));   // 가족앱 '내 근처 고급유'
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
      .sort(function (a, b) { return Number(a.PRICE) - Number(b.PRICE) || Number(a.DISTANCE) - Number(b.DISTANCE); });   // 값이 같으면 가까운 곳 먼저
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

/* 내 근처 고급유: ll = '35.17,129.06' (가족앱이 약 1km 단위로 뭉뚱그려 보냄. 저장하지 않고, 같은 칸의 결과만 1시간 캐시)
 * 5km 안에 없으면 둘레 6곳(8.6km 밖)을 한 번 더 봐서 10km까지. 오피넷 무료 키는 하루 300번 → 한 번 찾을 때 1번, 없을 때만 7번
 * far: 50km 안 고속도로 휴게소 주유소만 (가까운 휴게소 12곳까지, 마주 보는 휴게소는 한 번에) */
function fuelNear(ll, far) {
  var m = /^(3[3-8]\.\d{1,6}),(12[4-9]\.\d{1,6}|13[0-2]\.\d{1,6})$/.exec(String(ll || ''));
  if (!m) return { error: '우리나라 안의 위치가 아니에요' };
  var key = PropertiesService.getScriptProperties().getProperty('FUEL_KEY');
  if (!key) return { error: '오피넷 인증키가 없어요' };
  var lat = Number(Number(m[1]).toFixed(2)), lon = Number(Number(m[2]).toFixed(2));
  var cache = CacheService.getScriptCache(), ck = 'fuelnear_' + (far ? 'far_' : '') + lat + '_' + lon, hit = cache.get(ck);
  if (hit) return JSON.parse(hit);
  var c = fuelKatec_(lat, lon), seen = {}, list = [], wide = false;
  var look = function (pts, r) {
    UrlFetchApp.fetchAll(pts.map(function (q) {
      return { url: 'https://www.opinet.co.kr/api/aroundAll.do?out=json&certkey=' + encodeURIComponent(key) + '&x=' + q.x.toFixed(1) + '&y=' + q.y.toFixed(1) + '&radius=' + (r || 5000) + '&sort=1&prodcd=' + FUEL_PROD, muteHttpExceptions: true };
    })).forEach(function (r) {
      fuelOil_(r).forEach(function (o) {
        var x = Number(o.GIS_X_COOR), y = Number(o.GIS_Y_COOR);
        if (!(Number(o.PRICE) > 0) || !x || !y || seen[o.UNI_ID]) return;
        seen[o.UNI_ID] = 1;
        var it = { nm: String(o.OS_NM || ''), p: Math.round(Number(o.PRICE)), ll: fuelLL_(x, y, lat, lon) }, rs = restOf_(it.nm, it.ll);
        if (rs) it.rest = rs;
        if (rs || !far) list.push(it);
      });
    });
  };
  if (far) {
    var pts = [];
    restAll_().map(function (s) { return { s: s, d: fuelM_([lat, lon], s.ll) }; }).filter(function (o) { return o.d <= 50000; })
      .sort(function (a, b) { return a.d - b.d; }).forEach(function (o) {
        if (pts.length < 12 && !pts.some(function (q) { return fuelM_(q, o.s.ll) < 500; })) pts.push(o.s.ll);
      });
    if (pts.length) look(pts.map(function (q) { return fuelKatec_(q[0], q[1]); }), 1200);
  } else look([c]);
  if (!far && !list.length) {
    wide = true;
    look([0, 1, 2, 3, 4, 5].map(function (i) { return { x: c.x + 8600 * Math.cos(i * Math.PI / 3), y: c.y + 8600 * Math.sin(i * Math.PI / 3) }; }));
  }
  var out = { at: Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH:mm'), km: far ? 50 : wide ? 10 : 5, list: list };
  cache.put(ck, JSON.stringify(out), list.length ? 3600 : 600);
  return out;
}

/* 두 점 사이 거리(m) */
function fuelM_(a, b) {
  var r = Math.PI / 180;
  return Math.sqrt(Math.pow((a[0] - b[0]) * 111000, 2) + Math.pow((a[1] - b[1]) * 111320 * Math.cos(a[0] * r), 2));
}

/* 휴게소 목록 (Rest.gs): '황간(부산)|경부선|하|36.2489|127.8527' */
function restAll_() {
  return REST_RAW.split(';').map(function (s) {
    var a = s.split('|'), m = /^([^(]+)(?:\((.+)\))?$/.exec(a[0]);
    return { n: m[1], to: m[2] || '', road: a[1], ud: a[2], ll: [Number(a[3]), Number(a[4])] };
  });
}

/* 이 주유소가 휴게소 주유소면 {n 휴게소, to 방면, road 노선}, 아니면 null.
 * 상호가 휴게소 이름 + 방면(또는 '휴게소'·'고속도로')이면 1km, 둘 중 하나만 있으면 300m 안일 때만 휴게소로 봄. 둘 다 없으면 바로 옆이어도 동네 주유소로 봄 (신탄진휴게소 옆 '상서현대셀프'). 마주 보는 휴게소는 상호의 방면 → 상·하행 → 확실히 가까운 쪽 순으로 가리고, 못 가리면 to: '?' */
function restOf_(nm, ll) {
  var way = function (s) { return !!s.to && (nm.indexOf('(' + s.to) >= 0 || nm.indexOf(s.to + '방') >= 0); };
  var near = restAll_().map(function (s) { s.d = fuelM_(ll, s.ll); return s; })
    .filter(function (s) {
      var has = nm.indexOf(s.n) >= 0, sign = way(s) || /휴게|고속도로|도로공사|방향/.test(nm);
      return s.d <= (has && sign ? 1000 : has || sign ? 300 : -1);
    }).sort(function (a, b) { return a.d - b.d; });
  if (!near.length) return null;
  var named = near.filter(function (s) { return nm.indexOf(s.n) >= 0; }), base = (named[0] || near[0]).n;
  var same = near.filter(function (s) { return s.n === base; });
  var all = restAll_().filter(function (s) { return s.n === base && fuelM_(ll, s.ll) <= 1500; }).map(function (s) { s.d = fuelM_(ll, s.ll); return s; }).sort(function (a, b) { return a.d - b.d; });
  var hit = all.filter(way);
  if (hit.length !== 1) hit = all.filter(function (s) { return s.ud && nm.indexOf(s.ud + '행') >= 0; });
  var one = all.length === 1 ? all[0] : hit.length === 1 ? hit[0] : all[0].d * 2 < all[1].d ? all[0] : null;
  var said = /\(([가-힣]+)방향\)/.exec(nm);   // 양쪽에서 들르는 휴게소도 주유소는 방향마다 따로인 곳이 있음: '시흥하늘주유소(판교방향)'
  return { n: base, to: one && one.to || (said && said[1] !== '양' ? said[1] : one ? '' : '?'), road: (one || same[0]).road };
}

/* KATEC → WGS84: fuelKatec_를 거꾸로 푸는 대신, 가까운 점에서 시작해 어긋난 만큼 몇 번 옮김 (1m 안쪽) */
function fuelLL_(x, y, lat, lon) {
  for (var i = 0; i < 6; i++) {
    var q = fuelKatec_(lat, lon);
    lat += (y - q.y) / 111000; lon += (x - q.x) / (111320 * Math.cos(lat * Math.PI / 180));
  }
  return [Number(lat.toFixed(5)), Number(lon.toFixed(5))];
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

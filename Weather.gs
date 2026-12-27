/* 어제·오늘 실제로 잰 날씨 (아이패드 홈의 '어제와 비교')
   기상청 날씨누리의 공개 관측 화면을 읽음. 키 없음. 부산 관측소(159, 중구 대청동). type=wxobs
   shortcut: 화면(HTML)을 읽는 방식이라 기상청이 화면을 바꾸면 멈춤. 그때는 공공데이터포털 ASOS API로 바꾸기 */
var WX_STN = 159;

function wxObs() {
  var cache = CacheService.getScriptCache(), hit = cache.get('wxobs');
  if (hit) return JSON.parse(hit);
  var now = new Date(), f = function (d, p) { return Utilities.formatDate(d, 'Asia/Seoul', p); };
  var yd = new Date(now.getTime() - 86400000), today = f(now, 'yyyyMMdd'), yest = f(yd, 'yyyyMMdd');
  var H = wxHours_(UrlFetchApp.fetch('https://www.weather.go.kr/cgi-bin/aws/nph-aws_txt_min?' + f(now, 'yyyyMMddHHmm') + '&0&MINDB_60M&' + WX_STN + '&m', { muteHttpExceptions: true }).getContentText('EUC-KR'));
  var day = function (k) { var a = []; for (var h = 0; h < 24; h++) { var v = H[k + (h < 10 ? '0' : '') + h]; a.push(v === undefined ? null : v); } return a; };
  var y = day(yest), known = y.filter(function (v) { return v !== null; }), dd = null;
  if (known.length < 12) throw new Error('기상청 관측값을 읽지 못했어요');
  try {   // 하루 최고·최저·강수량은 기상청이 정리한 일별 값, 없으면 매시 값에서
    dd = wxDay_(UrlFetchApp.fetch('https://www.weather.go.kr/w/weather/land/past-obs/obs-by-day.do?stn=' + WX_STN + '&yy=' + yest.slice(0, 4) + '&mm=' + (+yest.slice(4, 6)) + '&obs=1', { muteHttpExceptions: true }).getContentText('UTF-8'), +yest.slice(6));
  } catch (e) {}
  if (!dd) dd = { hi: Math.max.apply(null, known), lo: Math.min.apply(null, known), rain: null };
  var r = { d: f(now, 'yyyy-MM-dd'), stn: '부산 관측소', y: { hi: dd.hi, lo: dd.lo, rain: dd.rain, h: y }, t: { h: day(today) } };
  cache.put('wxobs', JSON.stringify(r), 600);
  return r;
}
// 매시 표 → { '2026122623': -4.9, … } (정시 줄만, 아직 안 잰 칸 '.'은 뺌)
function wxHours_(html) {
  var out = {}, rows = String(html).split('stn_tm_select(').slice(1);
  for (var i = 0; i < rows.length; i++) {
    var m = rows[i].match(/^\d+,(\d{10})00\)/), c = rows[i].split('</tr>')[0].split('<td');
    if (!m || c.length < 9) continue;
    var v = parseFloat(c[8].replace(/^[^>]*>/, ''));
    if (!isNaN(v)) out[m[1]] = v;
  }
  return out;
}
// 달력 모양 표: 날짜 줄 바로 다음 줄의 같은 칸이 그날 값
function wxDay_(html, dayNo) {
  var rows = String(html).split('<tr').slice(1), text = function (r) {
    return r.split('</tr>')[0].split(/<t[dh]\b/).slice(1).map(function (x) { return ('<' + x).replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim(); });
  };
  for (var i = 0; i + 1 < rows.length; i++) {
    var at = text(rows[i]).indexOf(dayNo + '일'); if (at < 0) continue;
    var c = text(rows[i + 1])[at] || '', hi = c.match(/최고기온:\s*(-?[\d.]+)/), lo = c.match(/최저기온:\s*(-?[\d.]+)/), rn = c.match(/일강수량:\s*(-|[\d.]+)/);
    if (hi && lo) return { hi: +hi[1], lo: +lo[1], rain: rn ? (rn[1] === '-' ? 0 : +rn[1]) : null };
  }
  return null;
}

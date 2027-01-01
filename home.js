/* 🏠 가족앱 홈 대시보드 — notice.html의 $, esc, call, goTo와 trip.js의 trStatus, trPrepN을 써요.
 * 칸: 날씨 · 고급유 · 일정 · 준비물 · 테니스 · 냉장고 · 장보기 · 여행 · 인스타. 자료가 올 때마다 sumRender()가 다시 그림
 * notice.html에서 부를 때 ?v= 를 바꿔야 휴대폰이 새 파일을 받음 */

/* ---------- 날씨 아이콘: 아이패드(index.html)와 같은 그림 ---------- */
// 직접 그린 아이콘 (64칸 격자). 구름 색(c1)만 바탕에 따라 CSS로 바꿈
var WI = (function () {
  var p = function (d, f, x) { return '<path d="' + d + '" fill="' + f + '"' + (x || "") + "></path>"; }, ln = function (d, c, w) { return p(d, "none", (c === B ? ' class="dr"' : "") + ' stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"'); },
      c1 = function (x, y, r) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#FFB000"></circle>'; }, Y = "#FFB000", B = "#1F6FE5",
      CL = "M17 52a12 12 0 0 1-1.6-23.9 17 17 0 0 1 32.4-1.9A13 13 0 0 1 47 52z", g = function (x, y, k, h) { return '<g transform="translate(' + x + " " + y + ") scale(" + k + ')">' + h + "</g>"; };
  var cloud = function (dark) { return dark ? p(CL, "#7489A6") : '<path class="c1" d="' + CL + '" fill="#FFFFFF"></path>'; };
  var rays = ln("M32 4.5v5.5M32 54v5.5M4.5 32h5.5M54 32h5.5M12.6 12.6l3.9 3.9M47.5 47.5l3.9 3.9M12.6 51.4l3.9-3.9M47.5 16.5l3.9-3.9", Y, 5);
  var sun = c1(32, 32, 16.5) + rays, moon = p("M42 8a25 25 0 1 0 14 34A21 21 0 0 1 42 8z", "#FFD766");
  var top = g(4, -6, 0.9, cloud(true)), flake = function (x, y) { return g(x, y, 1, ln("M0-4.5v9M-3.9-2.3l7.800 4.6M-3.9 2.3l7.800-4.6", "#3E8FE8", 2.4)); };
  return {
    sun: sun, moon: moon,
    part: g(23, 0, 0.62, sun) + g(0, 9, 0.98, cloud()), partn: g(27, 1, 0.52, moon) + g(0, 9, 0.98, cloud()),
    cloud: g(20, 2, 0.68, cloud(true)) + g(0, 9, 0.98, cloud()),
    fog: g(4, -8, 0.9, cloud()) + ln("M9 46h46M15 55h34", "#7489A6", 5),
    driz: top + ln("M21 49l-1.5 4M33 49l-1.5 4M45 49l-1.5 4", B, 4.5), rain: top + ln("M21 48l-4 11M34 48l-4 11M47 48l-4 11", B, 5),
    show: g(27, 0, 0.55, sun) + g(3, -1, 0.85, cloud(true)) + ln("M19 50l-3 9M31 50l-3 9M43 50l-3 9", B, 5),
    snow: top + flake(18, 53) + flake(33, 56) + flake(48, 53), storm: top + p("M35 38L21 54h9l-4 10 15-16h-9l5-10z", Y)
  };
})();
function wx(code, night) {
  var k = code === 0 ? ["sun", "맑음"] : code <= 2 ? ["part", "구름 조금"] : code === 3 ? ["cloud", "흐림"] : code === 45 || code === 48 ? ["fog", "안개"] :
          code >= 51 && code <= 57 ? ["driz", "이슬비"] : code >= 61 && code <= 67 ? ["rain", "비"] : code >= 71 && code <= 77 ? ["snow", "눈"] : code >= 80 && code <= 82 ? ["show", "소나기"] :
          code === 85 || code === 86 ? ["snow", "눈 소나기"] : code >= 95 ? ["storm", "뇌우"] : null;
  if (!k) return ["", ""];
  if (night) k[0] = { sun: "moon", part: "partn", show: "rain" }[k[0]] || k[0];
  return ['<svg class="wi" viewBox="0 0 64 64" aria-hidden="true">' + WI[k[0]] + "</svg>", k[1]];
}

/* ---------- 자료 ---------- */
var HM = { late: false, more: false, at: 0 }, CALEV = null, HWX = null, HOBS = null, PREPL = null;
var HWK = ["일", "월", "화", "수", "목", "금", "토"];
function hp(n) { return (n < 10 ? "0" : "") + n; }
function hYmd(d) { return d.getFullYear() + "-" + hp(d.getMonth() + 1) + "-" + hp(d.getDate()); }
function hAdd(n) { var d = new Date(); d.setDate(d.getDate() + n); return hYmd(d); }
function hDay(k) {   // 2026-12-30 → 오늘 · 내일 · 1/2 금
  var p = k.split("-"); return k === hAdd(0) ? "오늘" : k === hAdd(1) ? "내일" : (+p[1]) + "/" + (+p[2]) + " " + HWK[new Date(+p[0], +p[1] - 1, +p[2]).getDay()];
}
function homeTitle() { var d = new Date(); return (d.getMonth() + 1) + "월 " + d.getDate() + "일 " + HWK[d.getDay()] + "요일"; }
function homeLoad() {
  HM.at = Date.now();
  call("type=cal", function (r) { if (r && r.events) { CALEV = r.events; sumRender(); } });
  call("type=fuel", function (r) { if (r && r.spots) { window.FUEL = r; sumRender(); } });
  call("type=wxobs", function (r) { if (r && r.y) { HOBS = r; sumRender(); } });
  fetch("https://api.open-meteo.com/v1/forecast?latitude=35.17&longitude=129.06&current=temperature_2m,weather_code&hourly=precipitation_probability&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=Asia%2FSeoul&forecast_days=1")
    .then(function (r) { return r.json(); }).then(function (w) { if (w && w.current) { HWX = w; sumRender(); } }).catch(function () {});
}
function homeStart() {
  sumRender(); homeLoad();
  setTimeout(function () { HM.late = true; sumRender(); }, 21000);   // call()이 20초에 포기하므로 그 뒤에도 빈 칸은 '못 받았어요'
  document.addEventListener("visibilitychange", function () { if (!document.hidden && Date.now() - HM.at > 5 * 60000) homeLoad(); });
}
/* ---------- 칸 ---------- */
function hTile(ic, lab, val, sub, go, warn) {   // val이 null이면 아직 못 받은 칸
  var no = val === null;
  return "<button class='tl' data-go='" + go + "'><small class='tl-l'><i aria-hidden='true'>" + ic + "</i>" + lab + "</small><b class='" + (no ? "wait" : warn ? "w" : "") + "'>" +
    (no ? (HM.late ? "못 받았어요" : "불러오는 중") : val) + "</b>" + (!no && sub ? "<span>" + sub + "</span>" : "") + "</button>";
}
function hWx() {
  var h = "<div class='tl tl-wx'>", c = HWX && HWX.current, today = hAdd(0);
  if (!c || HWX.daily.time[0] !== today) return h + "<small class='tl-l'>날씨</small><b class='wait'>" + (HM.late ? "못 받았어요" : "불러오는 중") + "</b></div>";
  var now = new Date(), at = today + "T" + hp(now.getHours()) + ":" + hp(now.getMinutes()), dl = HWX.daily, info = wx(c.weather_code, at < dl.sunrise[0] || at >= dl.sunset[0]);
  var t = c.temperature_2m, hi = dl.temperature_2m_max[0], lo = dl.temperature_2m_min[0], o = HOBS && HOBS.d === today ? HOBS : null, H = -1, i, say = "", pop = 0;
  if (o) for (i = 0; i < 24; i++) if (o.t.h[i] !== null) { H = i; hi = Math.max(hi, o.t.h[i]); lo = Math.min(lo, o.t.h[i]); }   // 예보보다 더 오르내렸으면 잰 값으로
  if (H > -1 && H >= now.getHours() - 1) t = o.t.h[H];
  if (o) {
    var same = H > -1 && o.y.h[H] !== null, df = same ? o.t.h[H] - o.y.h[H] : hi - o.y.hi;
    say = (same ? "어제 이맘때" : "어제 낮") + (Math.abs(df) < 1 ? "와 비슷해요" : "보다 " + Math.round(Math.abs(df)) + "° " + (df > 0 ? "높아요" : "낮아요"));
  }
  for (i = now.getHours(); i <= 22; i++) pop = Math.max(pop, HWX.hourly.precipitation_probability[i] || 0);
  return h + "<div class='wx-t'>" + info[0] + "<b>" + Math.round(t) + "°</b></div><span class='wx-d'>" + info[1] + " · " + Math.round(lo) + "° / " + Math.round(hi) + "°</span>" +
    (pop >= 30 ? "<span class='wx-r'>☂ 비 올 확률 " + pop + "%</span>" : "") + (say ? "<span>" + say + "</span>" : "") + "</div>";
}
function hFuel() {
  var S = window.FUEL && FUEL.spots;
  if (!S || !S.length) return hTile("⛽", "고급유", null, "", "fuel");
  return "<button class='tl' data-go='fuel'><small class='tl-l'><i aria-hidden='true'>⛽</i>고급유 최저</small>" + S.map(function (x) { var m = (x.top || [x.min])[0];
    return "<span class='fu'><em>" + esc(x.name) + "</em><b>" + m.p.toLocaleString() + "</b><u>" + esc(m.nm) + "</u></span>"; }).join("") + "</button>";
}
function hCalRows(evs, now) {   // 지금부터 7일: [{day, time, title}] (끝난 일정·기념일은 빼고, 여러 날 일정은 오늘 것으로)
  var td = hYmd(now), nt = td + "T" + hp(now.getHours()) + ":" + hp(now.getMinutes()), end = hYmd(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 7));
  return evs.filter(function (x) { return x.end > nt && x.start.slice(0, 10) < end && (!x.holiday || x.pub); }).map(function (x) {
    var d = x.start.slice(0, 10); return { day: d < td ? td : d, time: x.allDay || d < td ? "" : x.start.slice(11, 16), title: x.title };
  }).sort(function (a, b) { var p = a.day + a.time, q = b.day + b.time; return p < q ? -1 : p > q ? 1 : 0; });
}
function hCal() {
  var h = "<div class='tl tl-w'><small class='tl-l'><i aria-hidden='true'>📅</i>일정</small>";
  if (!CALEV) return h + "<b class='wait'>" + (HM.late ? "못 받았어요" : "불러오는 중") + "</b></div>";
  var L = hCalRows(CALEV, new Date()), last = "";
  if (!L.length) return h + "<span>일주일 안에 일정이 없어요</span></div>";
  h += (HM.more ? L : L.slice(0, 4)).map(function (x) { var d = x.day === last ? "" : hDay(x.day); last = x.day;
    return "<div class='ev'><em" + (d === "오늘" ? " class='td'" : "") + ">" + d + "</em><u>" + (x.time || "종일") + "</u><b>" + esc(x.title) + "</b></div>"; }).join("");
  return h + (L.length > 4 ? "<button class='ev-m' aria-expanded='" + HM.more + "'>" + (HM.more ? "접기" : (L.length - 4) + "개 더 보기") + "</button>" : "") + "</div>";
}
function sumRender() {
  var el = document.getElementById("sum"); if (!el) return;
  var h = hWx() + hFuel() + hCal(), td = hAdd(0), p;
  if (!PREPL) h += hTile("🎒", "지안 준비물", null, "", "jian@pl");
  else { p = PREPL.filter(function (x) { return x.date >= td; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; })[0];
    h += hTile("🎒", "지안 준비물", p ? esc(p.prep && p.prep.length ? p.prep.join(", ") : p.title) : "없어요", p ? hDay(p.date) + (p.kind === "due" ? "까지" : "") : "", "jian@pl", p && p.date === td); }
  if (!window.TN) h += hTile("🎾", "테니스", null, "", "jian@tn");
  else { var dd = (TN.dow - new Date().getDay() + 7) % 7;
    h += hTile("🎾", "테니스", TN.left > 0 ? TN.left + "회 남음" : "결제 필요", hDay(hAdd(dd)) + " " + TN.time, "jian@tn", TN.left <= 0); }
  var ur = FR ? FR.over + FR.soon : 0;
  h += !FR ? hTile("🧊", "냉장고", null, "", "f:stock") : hTile("🧊", "냉장고", ur ? "급한 것 " + ur + "개" : "급한 것 없음", FR.ib ? "장 본 것 " + FR.ib + "개 넣기" : FR.names.length ? esc(FR.names.join(", ")) : FR.over ? "기한 지남 " + FR.over + "개" : "재고 " + FR.n + "개", "f:stock", ur > 0);
  if (!window.SH) h += hTile("🛒", "장보기", null, "", "shop@sh-c");
  else { var s = SH.filter(function (x) { return !x.done; }); h += hTile("🛒", "장보기", s.length ? "살 것 " + s.length + "개" : "살 것 없음", esc(s.slice(0, 3).map(function (x) { return x.t; }).join(", ")), "shop@sh-c"); }
  if (!window.TRIPS) h += hTile("✈️", "여행", null, "", "trip");
  else { var tr = TRIPS.filter(function (x) { return trStatus(x).k !== "after"; }).sort(function (a, b) { return a.start < b.start ? -1 : 1; })[0], pn = tr && trPrepN(tr);
    h += tr ? hTile("✈️", "여행", trStatus(tr).s, esc(tr.title) + (pn.n ? "<br>준비 " + pn.d + "/" + pn.n : ""), "trip") : hTile("✈️", "여행", "예정 없음", "", "trips"); }
  h += hTile("🌿", "인스타", window.IGN === undefined ? null : IGN ? "반응할 글 " + IGN + "개" : "남은 글 없음", "", "insta");
  if (el._h === h) return;   // 같으면 다시 그리지 않음 (누르는 중에 버튼이 바뀌지 않게)
  el._h = h; el.innerHTML = h;
  var bs = el.querySelectorAll("[data-go]"), m = el.querySelector(".ev-m");
  for (var i = 0; i < bs.length; i++) bs[i].onclick = function () { goTo(this.getAttribute("data-go")); };
  if (m) m.onclick = function () { HM.more = !HM.more; sumRender(); };
}
/* 메뉴의 '주유 가격' 화면: 장소마다 싼 순서 3곳 */
function fuelShow() {
  fuelNearShow();
  var f = window.FUEL, el = document.getElementById("fu-l");
  if (!f || !f.spots || !f.spots.length) { el.innerHTML = "<div class='none'>주유 가격을 아직 받지 못했어요. 잠시 뒤 다시 열어 주세요.</div>"; return; }
  el.innerHTML = f.spots.map(function (x) {
    return "<div class='sz'>" + esc(x.name) + " 근처 " + x.n + "곳 가운데 싼 순서</div>" + (x.top || [x.min]).map(function (o, i) {
      return "<div class='fu-r'><i>" + (i + 1) + "</i><span>" + esc(o.nm) + "</span><b>" + o.p.toLocaleString() + "원</b></div>"; }).join("");
  }).join("") + "<div class='aw-sch'>" + (f.avg ? "부산 평균 " + f.avg.p.toLocaleString() + "원 · " : "") + esc(f.at || "") + " 기준 고급휘발유</div>";
}
/* 내 근처 고급유: 서버에는 약 1km로 뭉뚱그린 위치만 보내고, 정확한 거리는 이 휴대폰에서 계산 (trSpotKm은 SP_XY를 씀 → trip.js) */
var FU_RD = "<svg viewBox='0 0 24 24' aria-hidden='true'><path d='M8 3 4 21M16 3l4 18M12 4v3M12 10.500v3M12 17v3' fill='none' stroke='currentColor' stroke-width='2.4' stroke-linecap='round'/></svg>";   // 고속도로 표시
var FN = { r: null, msg: "", by: "km" };
function herePos(fail, ok) {   // 내 위치를 SP_XY에 넣고 ok(), 안 되면 fail(까닭)
  if (!navigator.geolocation) { fail("이 휴대폰에서는 위치를 쓸 수 없어요"); return; }
  navigator.geolocation.getCurrentPosition(function (p) { SP_XY = [p.coords.latitude, p.coords.longitude]; ok(); },
    function (e) { fail(e.code === 1 ? "위치를 허용해야 찾을 수 있어요. 아이폰 설정 → 개인정보 보호 및 보안 → 위치 서비스에서 Safari를 켜 주세요" : "내 위치를 찾지 못했어요. 잠시 뒤 다시 눌러 주세요"); },
    { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
}
function fuelNearFind(far) {   // far: 50km 안 휴게소 주유소만
  var fail = function (m) { FN.msg = m; FN.busy = false; fuelNearShow(); };
  FN.busy = true; FN.r = null; FN.msg = "내 위치를 찾는 중…"; fuelNearShow();
  herePos(fail, function () {
    FN.msg = far ? "50km 안 휴게소를 찾는 중…" : "근처 주유소를 찾는 중…"; fuelNearShow();
    call("type=fuelnear&ll=" + SP_XY[0].toFixed(2) + "," + SP_XY[1].toFixed(2) + (far ? "&far=1" : ""), function (r) {
      if (!r || !r.list) { fail((r && r.error) || "가격을 받지 못했어요. 잠시 뒤 다시 눌러 주세요"); return; }
      r.list.forEach(function (o) { o.km = trSpotKm(o); });
      r.far = far; FN.r = r; fail("");
    });
  });
}
function fuelNearShow() {
  var el = document.getElementById("fu-n"), r = FN.r, by = FN.by, h = "<button class='fu-go'" + (FN.busy ? " disabled" : "") + ">📍 " + (r && !r.far ? "지금 위치로 다시 찾기" : "내 근처 고급유 찾기") + "</button>" +
    "<button class='fu-go fu-far'" + (FN.busy ? " disabled" : "") + ">" + FU_RD + "고속도로 휴게소만 찾기 (50km)</button>";
  if (FN.msg) h += "<div class='none' role='status' style='margin-top:10px'>" + esc(FN.msg) + "</div>";
  if (r && !r.list.length) h += "<div class='none' style='margin-top:10px'>" + r.km + "km 안에 고급유를 파는 " + (r.far ? "휴게소" : "주유소") + "가 없어요</div>";
  if (r && r.list.length) {
    var min = Math.min.apply(null, r.list.map(function (o) { return o.p; }));
    h += "<div class='seg' style='margin-top:12px'><button data-by='km'" + (by === "km" ? " class='on'" : "") + ">가까운 순</button><button data-by='p'" + (by === "p" ? " class='on'" : "") + ">싼 순</button></div>" +
      r.list.slice().sort(function (a, b) { return a[by] - b[by] || a.km - b.km; }).slice(0, 10).map(function (o) {
        return "<a class='fu-r' target='_blank' rel='noopener' href='https://map.kakao.com/link/to/" + encodeURIComponent(o.nm.replace(/[,\/\\]/g, " ")).replace(/'/g, "%27") + "," + (+o.ll[0]) + "," + (+o.ll[1]) + "'><span>" + (o.rest ? "<em class='fu-h'>" + FU_RD + esc(o.rest.n + (/휴게소$/.test(o.rest.n) ? "" : "휴게소")) + "<u>" + (o.rest.to === "?" ? "방면은 확인해 주세요" : o.rest.to ? esc(o.rest.to) + " 방면" : "양쪽에서 이용") + "</u></em>" : "") + esc(o.nm) + "<small>" + (o.rest ? esc(o.rest.road) + " · " : "") +
          (o.km < 1 ? Math.round(o.km * 100) * 10 + "m" : o.km.toFixed(1) + "km") + " · 길찾기 ›</small></span><b" + (o.p === min ? " class='lo'" : "") + ">" + o.p.toLocaleString() + "원</b></a>"; }).join("") +
      "<div class='aw-sch'>" + esc(r.at) + " 기준 고급휘발유 · 거리는 직선거리예요" + (r.list.some(function (o) { return o.rest; }) ? ". 휴게소는 가는 방면이 같은 곳만 들를 수 있어요" : "") + "</div>";
  }
  el.innerHTML = h;
  el.querySelector(".fu-go").onclick = function () { fuelNearFind(false); };
  el.querySelector(".fu-far").onclick = function () { fuelNearFind(true); };
  [].forEach.call(el.querySelectorAll("[data-by]"), function (b) { b.onclick = function () { FN.by = this.getAttribute("data-by"); fuelNearShow(); }; });
}
/* 근처 공영주차장: 전국 목록(parking.json, parking.py가 만듦)을 받아 이 휴대폰에서만 거리를 계산. 위치는 어디로도 보내지 않음 */
var PK = { all: null, at: "", msg: "", free: false, n: 10 };
function parkFind() {
  var fail = function (m) { PK.msg = m; PK.busy = false; parkShow(); };
  PK.busy = true; PK.msg = "내 위치를 찾는 중…"; PK.n = 10; parkShow();
  herePos(fail, function () {
    if (PK.all) { fail(""); return; }
    PK.msg = "주차장 목록을 받는 중…"; parkShow();
    fetch("parking.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) { PK.all = j.list; PK.at = j.at; fail(""); })
      .catch(function () { fail("주차장 목록을 받지 못했어요. 잠시 뒤 다시 눌러 주세요"); });
  });
}
function parkNear(free) {   // 5km 안, 가까운 순 (한 곳: parking.py의 한 줄)
  return PK.all.map(function (a) { return { a: a, km: trSpotKm({ ll: [a[1], a[2]] }) }; })
    .filter(function (o) { return o.km <= 5 && (!free || o.a[5] === "무료"); }).sort(function (x, y) { return x.km - y.km; });
}
function parkHours(a, now) {   // 오늘 운영 시간
  var td = hYmd(now), wd = now.getDay(), hol = !wd || (window.CALEV || []).some(function (x) { return x.holiday && x.pub && x.start.slice(0, 10) <= td && x.end.slice(0, 10) > td; });
  var h = a[hol ? 8 : wd === 6 ? 7 : 6];
  return h === "24" ? "24시간" : h === "?" ? "" : h ? "오늘 " + h : "오늘은 운영일이 아니에요";
}
function parkShow() {
  var el = document.getElementById("pk-n"), ok = PK.all && SP_XY && !PK.busy && !PK.msg;
  var h = "<button class='fu-go'" + (PK.busy ? " disabled" : "") + ">📍 " + (ok ? "지금 위치로 다시 찾기" : "근처 공영주차장 찾기") + "</button>";
  if (PK.msg) h += "<div class='none' role='status' style='margin-top:10px'>" + esc(PK.msg) + "</div>";
  if (ok) {
    var L = parkNear(PK.free), now = new Date();
    h += "<div class='seg' style='margin-top:12px'><button data-f=''" + (PK.free ? "" : " class='on'") + ">가까운 순</button><button data-f='1'" + (PK.free ? " class='on'" : "") + ">무료만</button></div>";
    if (!L.length) h += "<div class='none' style='margin-top:10px'>5km 안에 " + (PK.free ? "무료 " : "") + "공영주차장이 없어요</div>";
    h += L.slice(0, PK.n).map(function (o) {
      var a = o.a, t = parkHours(a, now);
      return "<a class='fu-r' target='_blank' rel='noopener' href='https://map.kakao.com/link/to/" + encodeURIComponent(a[0].replace(/[,\/\\]/g, " ")).replace(/'/g, "%27") + "," + (+a[1]) + "," + (+a[2]) + "'><span>" + esc(a[0]) +
        "<small" + (a[5] === "무료" ? " class='pk-f'" : "") + ">" + esc(a[5]) + "</small><small>" + (a[4] === "노상" ? "길가 · " : "") + (a[3] ? a[3] + "면" : "") + (t ? (a[3] ? " · " : "") + esc(t) : "") + "</small></span><b>" +
        (o.km < 1 ? Math.round(o.km * 100) * 10 + "m" : o.km.toFixed(1) + "km") + "</b></a>"; }).join("");
    if (L.length > PK.n) h += "<button class='fu-go fu-far pk-m'>" + (L.length - PK.n) + "곳 더 보기</button>";
    h += "<div class='aw-sch'>누르면 카카오맵 길찾기가 열려요. 거리는 직선거리, 요금·시간은 " + esc(PK.at.replace("-", "년 ").replace(/ 0?(\d+)$/, " $1월")) + "까지 구청이 등록한 내용이라 현장과 다를 수 있어요. 빈자리는 알 수 없어요</div>";
  }
  el.innerHTML = h + "<a class='pk-k' target='_blank' rel='noopener' href='https://map.kakao.com/link/search/%EA%B3%B5%EC%98%81%EC%A3%BC%EC%B0%A8%EC%9E%A5'>목록에 없으면 카카오맵에서 찾기 ›</a>";
  el.querySelector(".fu-go").onclick = parkFind;
  [].forEach.call(el.querySelectorAll("[data-f]"), function (b) { b.onclick = function () { PK.free = !!this.getAttribute("data-f"); PK.n = 10; parkShow(); }; });
  var m = el.querySelector(".pk-m"); if (m) m.onclick = function () { PK.n += 10; parkShow(); };
}
/* 메뉴의 '글쓰기' 화면: 모양과 동작은 write.js(송국 보드와 같은 파일), 저장은 Write.gs → 노션 */
function writePostCall(b, done) {
  b.type = "write"; b.token = TOKEN;
  fetch(API, { method: "POST", body: JSON.stringify(b), headers: { "Content-Type": "text/plain;charset=utf-8" } }).then(function (r) { return r.json(); }).then(done, function () { done({ error: "연결이 안 돼요." }); });
}
function writeShow() {
  WR.mount(document.getElementById("wr-root"), {
    load: function (d) { call("type=write", d); },
    idea: function (t, s, d) { writePostCall({ act: "idea", text: t, src: s }, d); },
    answer: function (t, c, x, d) { writePostCall({ act: "answer", text: t, id: c.id, st: c.st, n: c.n, keep: x.keep, safe: x.safe }, d); },
    pass: function (c, x, d) { writePostCall({ act: "pass", id: c.id, st: c.st, keep: x.keep, safe: x.safe }, d); },
    safe: function (id, d) { writePostCall({ act: "safe", id: id }, d); }
  });
}

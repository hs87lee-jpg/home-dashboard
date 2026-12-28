/* 새 화면 자동으로 받기 (가족앱·냉장고): 지금 연 화면의 Last-Modified보다 사이트 것이 새것이면 다시 엶.
 * 열 때와, 5분 넘게 뒤에 있다가 돌아올 때만 확인. 적거나 고치던 중이면 건너뜀 */
(function () {
  function busy() {
    var f = document.querySelectorAll("textarea, input:not([type=checkbox]):not([type=date]):not([type=time])"), a = document.activeElement, rv = document.getElementById("rv"), md = document.getElementById("modal");
    if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return true;
    for (var i = 0; i < f.length; i++) if (f[i].value !== f[i].defaultValue && f[i].id !== "w") return true;   // w: 기억해 둔 보내는 사람
    if ((rv && rv.children.length) || (md && md.children.length)) return true;
    if (typeof UI !== "undefined" && UI.rv) return true;   // 냉장고: 사진에서 읽은 것 확인 중
    return typeof TR_EDIT !== "undefined" && !!(TR_EDIT || TR_NEW || TR_FORM);   // 여행 고치는 중
  }
  function check() {
    fetch(location.pathname, { method: "HEAD", cache: "no-store" }).then(function (r) {
      var lm = r.ok && r.headers.get("last-modified"), now = Date.parse(document.lastModified);
      if (!lm || !(Date.parse(lm) > now + 1000) || busy()) return;
      if (sessionStorage.getItem("fresh") === lm) return;   // 같은 버전으로 두 번 다시 열지 않음
      sessionStorage.setItem("fresh", lm);
      return fetch(location.pathname, { cache: "reload" }).then(function () { location.reload(); });
    }).catch(function () {});
  }
  var hid = 0;
  document.addEventListener("visibilitychange", function () { if (document.hidden) hid = Date.now(); else if (hid && Date.now() - hid > 5 * 60000) check(); });
  check();
})();

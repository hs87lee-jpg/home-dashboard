/* 글쓰기 화면 — 송국 보드와 가족앱이 이 파일을 똑같이 씀 (고치면 두 곳 다 바꾸기)
 * WR.mount(el, A)  A = { load(done), idea(text, src, done), answer(text, cur, x, done), pass(cur, x, done), safe(id, done) }  · x={keep:이어 쓸 한 줄, safe:회원 보호 확인}  · done({error}) 또는 done(상태)
 * 상태 = { cur:{id,n,st,q,due}, done, total, pre, ask:{text,wait}, keep, unsafe:[{id,n}], ideas:[{t,d,k}] }  · 적던 글은 이 기기에 남겨 둠 */
var WR = (function () {
  var A = null, E = null, S = null, BUSY = "";
  var KIND = ["장면", "들은 말", "내 생각"], SAFE = ["이름을 가명으로 바꿨어요", "나이·가족·직장처럼 알아볼 단서를 바꿨어요", "원고를 보여 주고 동의를 받았어요"];
  var CSS = ".wr{--wp:#fff;--wl:#E3E7EB;--wi:#191F28;--ws:#5B6673;--wa:#1d7660;--wb:#F5F7F8;color:var(--wi);display:flex;flex-direction:column;gap:14px;width:100%;max-width:680px;margin:0 auto;text-align:left}" +
    ".wr section{background:var(--wp);border:1px solid var(--wl);border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:10px}" +
    ".wr h3{margin:0;font-size:16px;font-weight:700}.wr p{margin:0;font-size:14px;line-height:1.6;color:var(--ws)}.wr .wr-q{font-size:15px;line-height:1.7;color:var(--wi);white-space:pre-wrap;overflow-wrap:anywhere}" +
    ".wr textarea,.wr input{display:block;width:100%;box-sizing:border-box;margin:0;border:1px solid var(--wl);border-radius:10px;padding:12px;background:var(--wb);color:var(--wi);font:inherit;font-size:16px;font-weight:400;line-height:1.6;outline:none}" +
    ".wr textarea{min-height:120px;height:auto;resize:vertical}.wr textarea.big{min-height:180px}.wr textarea:focus,.wr input:focus{border-color:var(--wa);outline:2px solid var(--wa);outline-offset:-1px}" +
    ".wr .wr-b{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.wr button{height:44px;padding:0 18px;border-radius:10px;border:1px solid var(--wl);background:var(--wp);color:var(--wi);font:inherit;font-size:15px;font-weight:600;cursor:pointer;width:auto;margin:0}" +
    ".wr button.p{background:var(--wa);border-color:var(--wa);color:var(--wt,#fff)}.wr button:disabled{opacity:.5}.wr .wr-m{font-size:14px;color:var(--wa)}.wr .wr-m.e{color:#C2410C}" +
    ".wr ul{list-style:none;margin:0;padding:0}.wr li{display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--wl);font-size:14px;line-height:1.5}.wr li:first-child{border-top:0}.wr li span{flex:1;overflow-wrap:anywhere}.wr li em{font-style:normal;color:var(--ws)}" +
    ".wr button.on{border-color:var(--wa);color:var(--wa);box-shadow:inset 0 0 0 1px var(--wa)}.wr label.wr-c{display:flex;gap:10px;align-items:center;min-height:44px;margin:0;font-size:15px;line-height:1.5;font-weight:400;color:var(--wi);cursor:pointer}.wr label.wr-c input{width:20px;height:20px;min-width:20px;padding:0;-webkit-appearance:checkbox;appearance:auto;border-radius:4px;margin:0;accent-color:var(--wa)}.wr .wr-k{border-left:3px solid var(--wa);padding-left:12px;font-size:15px;line-height:1.6;color:var(--wi);overflow-wrap:anywhere}.wr .wr-k small{display:block;font-size:13px;color:var(--ws)}" +
    ".wr .wr-u{display:flex;gap:10px;align-items:center;justify-content:space-between;font-size:15px}.wr .wr-t{height:8px;border-radius:99px;background:var(--wl);overflow:hidden}.wr .wr-t i{display:block;height:100%;background:var(--wa)}";
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function get(k) { try { return localStorage.getItem("wr." + k) || ""; } catch (e) { return ""; } }
  function set(k, v) { try { if (v) localStorage.setItem("wr." + k, v); else localStorage.removeItem("wr." + k); } catch (e) {} }
  function $(c) { return E && E.querySelector("." + c); }
  function md(d) { var p = String(d || "").split("-"); return p.length > 2 ? (+p[1]) + "/" + (+p[2].slice(0, 2)) : ""; }
  function msg(c, t, bad) { var m = $(c); if (m) { m.textContent = t; m.className = "wr-m " + c + (bad ? " e" : ""); } }
  function box(c, key) { var t = $(c); t.value = t.defaultValue = get(key); t.oninput = function () { set(key, t.value); }; }
  function akey() { return S && S.cur ? "a." + S.cur.n + "." + String(S.cur.st).charAt(0) : "a"; }
  function mount(el, a) {
    A = a; E = el; S = S || null;
    if (!document.getElementById("wr-css")) { var s = document.createElement("style"); s.id = "wr-css"; s.textContent = CSS; document.head.appendChild(s); }
    el.innerHTML = "<div class='wr'>" +
      "<section><h3>글감 메모</h3><div class='wr-b' role='group' aria-label='글감 종류'>" + KIND.map(function (k) { return "<button class='wr-kd' data-k='" + k + "' aria-pressed='false'>" + k + "</button>"; }).join("") + "</div><textarea class='wr-it' aria-label='글감' placeholder='떠오른 장면, 들은 말, 본 것'></textarea><input class='wr-is' aria-label='어디서 봤는지' placeholder='어디서 봤는지 (안 적어도 돼요)'>" +
      "<div class='wr-b'><button class='p wr-ib'>글감 저장</button><span class='wr-m wr-im' role='status'></span></div></section>" +
      "<section class='wr-qs'><p>불러오는 중…</p></section>" +
      "<section class='wr-ls'><h3>최근 글감</h3><p>불러오는 중…</p></section><section class='wr-ps'><h3>책 진행</h3><p>불러오는 중…</p></section></div>";
    box("wr-it", "i"); box("wr-is", "s");
    $("wr-ib").onclick = saveIdea; kinds();
    [].forEach.call(el.querySelectorAll(".wr-kd"), function (b) { b.onclick = function () { set("k", get("k") === b.getAttribute("data-k") ? "" : b.getAttribute("data-k")); kinds(); }; });
    if (S) paint();
    refresh();
  }
  function kinds() { var v = get("k"); [].forEach.call(E.querySelectorAll(".wr-kd"), function (b) { var on = b.getAttribute("data-k") === v; b.className = "wr-kd" + (on ? " on" : ""); b.setAttribute("aria-pressed", on); }); }
  function extra() {
    var x = { keep: $("wr-ak") ? $("wr-ak").value.trim() : "", safe: false }, l = E.querySelectorAll(".wr-sc"), i;
    if (l.length) { x.safe = true; for (i = 0; i < l.length; i++) if (!l[i].checked) x.safe = false; }
    return x;
  }
  function refresh() { A.load(function (r) { if (!E || !document.contains(E)) return; if (r && !r.error) { S = r; paint(); } else if (!S) fail(r && r.error); }); }
  function fail(t) {
    $("wr-qs").innerHTML = "<h3>오늘 질문</h3><p>" + esc(t || "불러오지 못했어요") + "</p><div class='wr-b'><button class='wr-re'>다시 불러오기</button></div>";
    $("wr-re").onclick = function () { this.disabled = true; refresh(); };
    $("wr-ls").innerHTML = "<h3>최근 글감</h3><p>불러오지 못했어요</p>"; $("wr-ps").innerHTML = "<h3>책 진행</h3><p>불러오지 못했어요</p>";
  }
  function paint() {
    var c = S.cur, k = S.ask || {}, q = $("wr-qs"), ae = document.activeElement, at = ae && q.contains(ae) && /^(TEXTAREA|INPUT)$/.test(ae.tagName), last = c && c.n !== 10 && /^4/.test(c.st), sig = (c ? c.id + c.st : "") + "|" + (k.text || "") + "|" + !!k.wait + "|" + (S.keep || "");
    if (q._s !== sig && !(at && BUSY !== "a")) {
      q._s = sig;
      var h = "<h3>오늘 질문</h3>";
      if (!c) h += "<p>꼭지를 모두 마쳤어요.</p>";
      else {
        h += "<p>꼭지 " + ("0" + c.n).slice(-2) + " · " + esc(c.st) + " · " + esc(c.q) + "</p>";
        if (S.keep) h += "<div class='wr-k'><small>지난번에 남긴 이어 쓸 한 줄</small>" + esc(S.keep) + "</div>";
        h += k.text ? "<div class='wr-q'>" + esc(k.text) + "</div>" : "<p>" + esc(S.next || "다음 질문은 근무일 오후 5시 무렵에 와요.") + "</p>";
        if (k.text && k.wait) h += "<textarea class='wr-at" + (/^[34]/.test(c.st) ? " big" : "") + "' aria-label='답' placeholder='" + (/^[34]/.test(c.st) && c.n !== 10 ? "한글에서 쓴 글을 여기에 붙여 넣어 주세요" : "여기에 답을 적어 주세요") + "'></textarea>" +
          (last ? "<p>회원 보호 확인 (회원이 안 나오는 글이면 모두 체크)</p><div>" + SAFE.map(function (t, i) { return "<label class='wr-c'><input type='checkbox' class='wr-sc' data-i='" + i + "'>" + t + "</label>"; }).join("") + "</div>" : "<input class='wr-ak' maxlength='300' aria-label='내일 이어 쓸 한 줄' placeholder='내일 이어 쓸 한 줄 (회원 이름은 빼고)'>") +
          "<div class='wr-b'><button class='p wr-ab'>답 저장</button><button class='wr-pb'>다른 곳에 썼어요</button></div>";
        h += "<span class='wr-m wr-am' role='status'></span>";
      }
      q.innerHTML = h;
      if ($("wr-ak")) box("wr-ak", akey() + ".k");
      [].forEach.call(q.querySelectorAll(".wr-sc"), function (b) { var bk = akey() + ".c" + b.getAttribute("data-i"); b.checked = !!get(bk); b.onchange = function () { set(bk, b.checked ? "1" : ""); }; });
      if ($("wr-at")) { box("wr-at", akey()); $("wr-ab").onclick = saveAnswer; $("wr-pb").onclick = pass; }
    }
    $("wr-ls").innerHTML = "<h3>최근 글감</h3>" + (S.ideas && S.ideas.length ? "<ul>" + S.ideas.map(function (x) { return "<li><span>" + (x.k ? "<em>" + esc(x.k) + " · </em>" : "") + esc(x.t) + "</span><em>" + md(x.d) + "</em></li>"; }).join("") + "</ul>" : "<p>아직 적은 글감이 없어요.</p>");
    $("wr-ps").innerHTML = "<h3>책 진행</h3><div class='wr-t'><i style='width:" + Math.round(S.done / (S.total || 1) * 100) + "%'></i></div><p>완료 " + S.done + " / " + S.total + "편" + (c && c.due ? " · 이번 꼭지 목표 " + md(c.due) : "") + (S.pre ? " · 출판사 연락까지 " + S.pre + "편" : "") + "</p>" +
      (S.unsafe && S.unsafe.length ? "<p>회원 보호 확인이 남은 꼭지예요. 가명, 알아볼 단서, 동의를 모두 마치면 눌러 주세요.</p>" + S.unsafe.map(function (u) { return "<div class='wr-u'><span>꼭지 " + ("0" + u.n).slice(-2) + "</span><button class='wr-ub' data-id='" + esc(u.id) + "'>확인 마쳤어요</button></div>"; }).join("") : "") + "<span class='wr-m wr-pm' role='status'></span>";
    [].forEach.call(E.querySelectorAll(".wr-ub"), function (b) { b.onclick = function () { run("s", "wr-pm", function (d) { A.safe(b.getAttribute("data-id"), d); }, function () {}); }; });
  }
  function run(kind, m, call, ok) {
    if (BUSY) return; BUSY = kind; var bs = E.querySelectorAll("button"), i;
    for (i = 0; i < bs.length; i++) bs[i].disabled = true;
    msg(m, "노션에 저장하는 중…");
    call(function (r) {
      if (E) for (i = 0; i < bs.length; i++) bs[i].disabled = false;
      if (!r || r.error) { BUSY = ""; msg(m, (r && r.error || "저장하지 못했어요") + " 적은 내용은 남아 있어요.", true); return; }
      ok(); S = r; if (document.contains(E)) paint(); BUSY = ""; msg(m, r.note || "노션에 저장했어요");
    });
  }
  function saveIdea() {
    var t = $("wr-it").value.trim(), s = [get("k"), $("wr-is").value.trim()].filter(Boolean).join(" · "); if (!t) { msg("wr-im", "글감을 한 줄이라도 적어 주세요", true); return; }
    run("i", "wr-im", function (d) { A.idea(t, s, d); }, function () { set("i", ""); set("s", ""); set("k", ""); kinds(); if ($("wr-it")) { $("wr-it").value = $("wr-it").defaultValue = ""; $("wr-is").value = $("wr-is").defaultValue = ""; } });
  }
  function saveAnswer() {
    var t = $("wr-at").value.trim(), k = akey(), c = S.cur, x = extra(); if (!t) { msg("wr-am", "답을 한 줄이라도 적어 주세요", true); return; }
    run("a", "wr-am", function (d) { A.answer(t, c, x, d); }, function () { set(k, ""); wipe(k); });
  }
  function wipe(k) { set(k + ".k", ""); for (var i = 0; i < SAFE.length; i++) set(k + ".c" + i, ""); }
  function pass() { var c = S.cur, k = akey(), x = extra(); run("a", "wr-am", function (d) { A.pass(c, x, d); }, function () { wipe(k); }); }
  function kindOf(src) { var m = String(src || "").split(" · ")[2]; return KIND.indexOf(m) > -1 ? m : ""; }
  /* 두 곳이 같이 쓰는 규칙 */
  var ST = ["1일째 장면 고르기", "2일째 빈 곳 채우기", "3일째 초고 쓰기", "4일째 손보고 마감", "완료"], PT = ["1일째 샘플 고르기", "2일째 기획서", "3일째 소개·목차", "4일째 출판사 찾기", "완료"];
  return { mount: mount, refresh: refresh, state: function () { return S; }, ST: ST, PT: PT, kindOf: kindOf };
})();

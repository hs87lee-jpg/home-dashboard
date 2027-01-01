/* ✈️ 여행 플래너 — 가족앱(notice.html) 여행 탭. notice.html의 $, esc, call, post, sumRender를 써요.
 * 서버 연결(API·TOKEN)이 있을 때만 불러와요. 화면 칸은 notice.html의 #tr, 탭 버튼은 #tb-trip. */
(function () { var s = document.createElement("style"); s.textContent = [
  "/* ✈️ 여행: 날짜 고르고 세로로 한 줄씩. 주소는 지도, 번호는 전화로 바로 */",
  ".tr-days { display: flex; gap: 6px; margin: 0 0 14px; }",
  ".tr-days button { flex: 1; border: 0; border-radius: 14px; padding: 9px 0 8px; background: var(--tide); color: var(--mist); font: 800 16px/1.2 var(--ff); }",
  ".tr-days button small { display: block; font-size: 12px; font-weight: 600; }",
  ".tr-days button.on { background: var(--city); color: #fff; } .tr-days button.on.today::after { color: #fff; }",
  ".tr-days button.today::after { content: \"오늘\"; display: block; font-size: 10px; color: var(--amber); font-weight: 800; }",
  ".tr-hd { font-size: 20px; font-weight: 800; letter-spacing: -0.02em; line-height: 1.35; }",
  ".tr-stay { margin-top: 8px; font-size: 14px; font-weight: 600; color: #1C6B4A; background: #E3F4EC; border-radius: 10px; padding: 7px 10px; }",
  ".tr-stay.no { color: #B42318; background: #FDECEA; }",
  ".tr-it { display: flex; gap: 12px; padding: 14px 0; border-top: 1px solid var(--ink); }",
  ".tr-it:first-child { border-top: 0; padding-top: 2px; }",
  ".tr-it[data-e='detail'] { cursor: pointer; } .tr-more { font-size: 13px; color: var(--mist); margin-top: 4px; } .tr-kd { margin-left: 6px; font-size: 11px; font-weight: 600; color: var(--mist); border: 1px solid #D5DCE4; border-radius: 6px; padding: 1px 5px; vertical-align: 2px; white-space: nowrap; display: inline-block; }",
  ".tr-adr button { margin-left: 6px; border: 0; border-radius: 8px; background: #EEF3FB; color: #2B6FE6; font-size: 13px; font-weight: 700; padding: 5px 12px; min-height: 40px; }",
  "#tr-dt:not(:empty) { position: fixed; inset: 0; z-index: 60; background: rgba(0,0,0,.35); display: flex; align-items: flex-end; }",
  ".tr-dts { background: #fff; width: 100%; max-width: 560px; margin: 0 auto; border-radius: 18px 18px 0 0; padding: 18px 18px calc(env(safe-area-inset-bottom) + 22px); max-height: 80vh; overflow: auto; font-size: 15px; }",
  ".tr-dts textarea { display: block; width: 100%; margin-top: 4px; padding: 10px 12px; font-size: 16px; border: 0; border-radius: 10px; background: #F2F4F6; font-family: inherit; box-sizing: border-box; }",
  ".tr-dth { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; font-size: 18px; } .tr-dth button { border: 0; background: #F2F4F6; border-radius: 22px; width: 44px; height: 44px; font-size: 16px; }",
  ".tr-tm { flex: 0 0 50px; font-size: 15px; font-weight: 800; color: var(--city); line-height: 1.25; }",
  ".tr-tm small { display: block; font-size: 12px; font-weight: 600; color: var(--mist); }",
  ".tr-bd { flex: 1; min-width: 0; }",
  ".tr-nm { font-size: 17px; font-weight: 700; line-height: 1.35; }",
  ".tr-sub { font-size: 13px; color: var(--mist); margin-top: 3px; }",
  ".tr-memo { font-size: 14px; margin-top: 3px; color: #334155; }",
  ".tr-todo { display: inline-block; margin-top: 6px; font-size: 13px; font-weight: 700; color: #B42318; background: #FDECEA; border-radius: 8px; padding: 3px 8px; }",
  ".tr-act { display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; }",
  ".tr-act a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; border-radius: 22px; background: var(--ink); color: var(--foam); font: 600 13px/1 var(--ff); text-decoration: none; }",
  ".tr-act a.tel { background: #E3F4EC; color: #1C6B4A; }",
  ".tr-it.alt { background: #F6F8FB; border-radius: 12px; padding: 12px 10px; margin: 6px -6px; border-top: 0; }",
  ".tr-it.alt .tr-tm { color: var(--mist); }",
  ".tr-tag { display: inline-block; font-size: 12px; font-weight: 700; color: var(--mist); background: #E4E9F0; border-radius: 6px; padding: 1px 6px; margin-right: 6px; vertical-align: 2px; }",
  ".tr-it.next { background: #FFF4E5; border-radius: 12px; padding: 12px 10px; margin: 6px -6px; border-top: 0; }",
  ".tr-it.next .tr-tm { color: var(--amber); }",
  ".tr-it.next .tr-tm::after { content: attr(data-st); display: block; margin-top: 4px; font-size: 11px; color: #fff; background: var(--amber); border-radius: 6px; text-align: center; padding: 1px 0; }",
  ".tr-it.past .tr-tm, .tr-it.past .tr-nm { opacity: .55; } .tr-it.fin .tr-tm, .tr-it.fin .tr-nm { opacity: 1; } .tr-it.fin .tr-tm, .tr-it.fin .tr-nm { color: var(--mist); } .tr-it.fin .tr-nm { text-decoration: line-through; }",
  ".tr-ck { display: flex; align-items: center; gap: 10px; min-height: 46px; padding: 9px 0; border-top: 1px solid var(--ink); font-size: 15px; }",
  ".tr-ck:first-of-type { border-top: 0; }",
  ".tr-ck .ck { flex: none; width: 24px; height: 24px; border: 2px solid #9AA7B8; border-radius: 6px; text-align: center; line-height: 21px; color: #fff; font-size: 15px; }",
  ".tr-ck.done .ck { background: #1C9467; border-color: #1C9467; } .tr-ck.done span { color: #9AA7B8; text-decoration: line-through; }",
  ".tr-more { border: 0; background: none; color: var(--city); font: 600 14px/1 var(--ff); padding: 8px 0 0; }",
  ".tr-info { margin-top: 6px; display: flex; flex-direction: column; gap: 3px; }",
  ".tr-ln { display: block; font-size: 14px; line-height: 1.45; color: #334155; text-decoration: none; word-break: keep-all; }",
  "a.tr-ln { color: var(--city); padding: 10px 0; }",
  ".tr-ed { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }",
  ".tr-ed button { border: 0; border-radius: 10px; min-width: 44px; min-height: 44px; padding: 0 12px; background: var(--ink); color: var(--foam); font: 600 14px/1 var(--ff); }",
  ".tr-ed a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 12px; color: var(--city); font: 600 14px/1 var(--ff); text-decoration: none; } .tr-km span { word-break: keep-all; line-height: 1.35; } .tr-km b { white-space: nowrap; }",
  ".tr-ed button.pri { background: var(--city); color: #fff; }",
  ".tr-ed button.really { background: var(--red); color: #fff; }",
  ".tr-form { background: #F6F8FB; border-radius: 14px; padding: 14px; margin: 8px -4px; }",
  ".tr-form label, .tr-lb { display: block; font-size: 13px; color: var(--mist); margin-top: 8px; }",
  ".tr-form input, .tr-lb input { margin-top: 4px; padding: 10px 12px; font-size: 16px; background: var(--tide); }",
  ".tr-lb input { background: var(--ink); }",
  ".tr-plc { display: block; width: 100%; text-align: left; margin-top: 8px; padding: 10px 14px; min-height: 48px; border: 1px solid #DDE3EA; border-radius: 12px; background: #fff; font: inherit; color: inherit; }",
  ".tr-plc b { display: block; font-size: 16px; } .tr-plc small { display: block; color: #6B7684; font-size: 13px; margin-top: 2px; }",
  ".tr-add { width: 100%; margin-top: 12px; border: 2px dashed #C9D3E0; border-radius: 14px; min-height: 50px; background: none; color: var(--city); font: 700 16px/1 var(--ff); }",
  ".tr-ck .x { margin-left: auto; border: 0; background: none; color: var(--red); font: 600 14px/1 var(--ff); min-height: 44px; padding: 0 8px; }",
  "/* 여행 플래너: 목록 카드 · 여행 위쪽 · 사전 준비 */",
  ".tr-card { display: flex; align-items: center; gap: 12px; padding: 12px 4px; border-top: 1px solid var(--ink); cursor: pointer; }",
  ".tr-card:first-child { border-top: 0; }",
  ".tr-card.after { opacity: .6; }",
  ".tr-emo { flex: none; width: 46px; height: 46px; border-radius: 14px; background: var(--ink); font-size: 26px; line-height: 46px; text-align: center; }",
  ".tr-cb { flex: 1; min-width: 0; }",
  ".tr-ct { font-size: 17px; font-weight: 700; }",
  ".tr-tm button { display: block; width: 58px; min-height: 48px; margin: -4px -8px 0 0; padding: 4px 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; } .tr-tm u { display: block; margin-top: 3px; font-size: 12px; font-weight: 600; color: var(--city); text-underline-offset: 3px; }",
  ".tr-ar { margin-top: 4px; font-size: 14px; font-weight: 700; color: #1C6B4A; } .tr-ar.late { color: #A34A12; } .tr-tf { display: flex; gap: 8px; } .tr-tf label { flex: 1; min-width: 0; } .tr-tf input { box-sizing: border-box; width: 100%; min-width: 0; -webkit-appearance: none; } .tr-auto { margin-top: 10px; font-size: 13px; color: var(--mist); line-height: 1.45; }",
  ".tr-cd { font-size: 13px; color: var(--mist); }",
  ".tr-bar { height: 6px; border-radius: 3px; background: var(--ink); margin: 6px 0 3px; overflow: hidden; }",
  ".tr-bar i { display: block; height: 100%; background: #1C9467; border-radius: 3px; }",
  ".tr-badge { flex: none; font-size: 13px; font-weight: 800; border-radius: 10px; padding: 5px 9px; background: var(--ink); color: var(--mist); }",
  ".tr-badge.before { background: #FFF1E0; color: #B45309; } .tr-badge.during { background: #E3F4EC; color: #1C6B4A; }",
  ".tr-top { display: flex; gap: 20px; margin: -4px 0 12px; border-bottom: 1px solid #E5E8EB; } .tr-top button { min-height: 44px; border: 0; border-bottom: 3px solid transparent; background: none; padding: 0 2px; font: 700 17px/1 var(--ff); color: var(--mist); } .tr-top button.on { color: var(--foam); border-color: var(--city); } .tr-top small { font-size: 13px; color: var(--city); }",
  ".tr-back { border: 0; background: none; color: var(--city); font: 600 16px/1 var(--ff); min-height: 44px; padding: 0 12px 0 0; margin-top: -8px; }",
  ".tr-hero { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }",
  ".tr-hero > div { flex: 1; }",
  ".tr-hero .tr-emo { background: var(--tide); }",
  ".tr-seg { margin-bottom: 14px; background: #DFE5EE; }",
  ".tr-seg button small { font-size: 12px; font-weight: 600; color: var(--mist); }",
  ".tr-sh { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }",
  ".tr-sh b { font-size: 17px; } .tr-sh span { font-size: 13px; color: var(--mist); }",
  ".tr-sh button { margin-left: auto; border: 0; background: var(--ink); color: var(--mist); border-radius: 10px; min-height: 44px; padding: 0 12px; font: 600 13px/1 var(--ff); }",
  ".tr-cat { margin: 12px 0 2px; font-size: 13px; font-weight: 700; color: #7A8799; }",
  ".tr-ck.lk { flex-wrap: wrap; } .tr-ck.lk a { flex: 1; padding: 10px 0; color: var(--city); text-decoration: none; word-break: break-all; } .tr-ck.lk small { width: 100%; color: var(--mist); }",
  ".tr-q { margin: 0 0 12px; } .tr-q input { background: #fff; } .tr-q [data-v] { background: #E7EFFD; color: var(--city); }",
  ".tr-pa { margin-top: 10px; } .tr-pa select { flex: none; border: 1px solid #C9D3E0; border-radius: 10px; padding: 0 6px; font-size: 15px; background: #fff; }",
  ".tr-2 { display: flex; gap: 8px; } .tr-2 label { flex: 1; min-width: 0; } .tr-2 input { min-width: 0; }",
  ".tr-form .pushchk { display: flex; color: var(--foam); }",
  /* 후보 · 숙소 · 이동 · 꼬리표 · 날씨 · 경비 (PRD 4장) */
  ".tr-chips { display: flex; gap: 6px; overflow-x: auto; margin: 0 0 12px; padding-bottom: 2px; }",
  ".tr-chips button { flex: none; border: 0; border-radius: 22px; min-height: 44px; padding: 0 14px; background: var(--tide); color: var(--mist); font: 600 14px/1 var(--ff); }",
  ".tr-chips button.on { background: var(--city); color: #fff; }",
  ".tr-cc { padding: 12px 0; border-top: 1px solid var(--ink); } .tr-cc:first-of-type { border-top: 0; }",
  ".tr-why { font-size: 14px; color: #334155; margin-top: 3px; }",
  ".tr-st { font-size: 13px; font-weight: 700; color: #1C6B4A; margin-top: 6px; } .tr-st.out { color: var(--mist); }",
  ".tr-tags { margin-top: 6px; } .tr-tags i { display: inline-block; font-style: normal; font-size: 12px; font-weight: 700; color: #4E5968; background: #E9EEF5; border-radius: 6px; padding: 2px 7px; margin: 0 4px 4px 0; }",
  ".tr-tags i.bad { color: #B42318; background: #FDECEA; }",
  ".tr-lim { display: inline-block; margin-top: 6px; font-size: 13px; font-weight: 800; color: #fff; background: var(--amber); border-radius: 8px; padding: 3px 8px; }",
  ".tr-lim.old { background: var(--mist); } .tr-km { display: inline-flex; align-items: center; gap: 6px; min-height: 44px; font-size: 14px; font-weight: 600; color: var(--city); text-decoration: none; } .tr-km b { font-size: 17px; color: var(--foam); } .tr-by-m { font-size: 13px; color: var(--mist); margin: -4px 2px 12px; line-height: 1.5; } .tr-chk { font-size: 14px; color: #B42318; margin-top: 8px; }",
  ".tr-lodge { margin-top: 10px; background: #F3F8F5; border-radius: 12px; padding: 10px 12px; }",
  ".tr-lodge b { font-size: 16px; } .tr-lodge .tr-ln { font-size: 13px; }",
  ".tr-ok { display: inline-block; font-size: 12px; font-weight: 800; border-radius: 6px; padding: 2px 7px; margin-left: 6px; vertical-align: 2px; background: #1C9467; color: #fff; } .tr-ok.no { background: #B42318; }",
  ".tr-mv { font-size: 13px; color: var(--mist); padding: 10px 0 0 62px; border-top: 1px solid var(--ink); } .tr-mv + .tr-it { border-top: 0; padding-top: 6px; } .tr-mv a { color: var(--city); text-decoration: none; white-space: nowrap; display: inline-block; padding: 8px 4px; margin: -8px 0; }",
  ".tr-wx { margin: -6px 0 12px; font-size: 14px; font-weight: 600; color: #4E5968; }",
  ".tr-sum { font-size: 14px; color: #334155; margin: 2px 0 8px; } .tr-sum b { color: var(--foam); }",
  ".tr-amt { margin-left: auto; font-weight: 700; white-space: nowrap; }",
  ".tr-ck.ct { flex-wrap: wrap; } .tr-ck.ct small { width: 100%; padding-left: 34px; color: var(--mist); font-size: 13px; }",
  ".tr-ck.ct .tr-act { width: 100%; padding-left: 34px; margin-top: 0; }",
  /* 고르기 버튼(추천 받기) · 누름 표시 · 큰 버튼 */
  "#tr button, #tr .tr-card { touch-action: manipulation; cursor: pointer; -webkit-tap-highlight-color: transparent; transition: transform .08s, opacity .08s; }",
  "#tr button:active, #tr .tr-card:active { transform: scale(.97); opacity: .85; }",
  "#tr button:focus-visible { outline: 3px solid var(--city); outline-offset: 2px; }",
  "#tr button:disabled { opacity: .45; transform: none; }",
  ".tr-cta { display: block; width: 100%; margin-top: 14px; border: 0; border-radius: 14px; min-height: 52px; background: var(--city); color: #fff; font: 700 16px/1.2 var(--ff); padding: 0 12px; }",
  ".tr-ask .tr-stp { display: block; margin: 16px 0 8px; font-size: 14px; font-weight: 800; color: var(--foam); } .tr-stp small { font-weight: 600; color: var(--mist); }",
  ".tr-ask label.tr-stp input { display: block; width: 100%; box-sizing: border-box; margin-top: 8px; font-weight: 400; }",
  ".tr-ask > input, .tr-ask label input { border: 0; border-radius: 12px; padding: 12px 14px; font-size: 16px; background: var(--ink); width: 100%; box-sizing: border-box; margin-top: 10px; }",
  ".tr-row { display: flex; gap: 8px; } .tr-row.wrap { flex-wrap: wrap; }",
  ".tr-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }",
  ".tr-pk { flex: 1; min-height: 48px; border: 2px solid transparent; border-radius: 14px; background: var(--ink); color: var(--foam); font: 700 15px/1.25 var(--ff); padding: 8px 6px; }",
  ".tr-row.wrap .tr-pk { flex: none; min-height: 44px; padding: 0 14px; font-weight: 600; font-size: 14px; border-radius: 22px; }",
  ".tr-pk small { display: block; font-size: 11px; font-weight: 600; color: var(--mist); margin-top: 2px; }",
  ".tr-grid .tr-pk { min-height: 92px; } .tr-grid .tr-pk b { display: block; font-size: 26px; line-height: 1.2; margin-bottom: 4px; }",
  ".tr-pk.on { border-color: var(--city); background: #EAF1FE; color: var(--city); } .tr-pk.on small { color: var(--city); }",
  ".tr-aq { display: flex; gap: 10px; align-items: flex-start; padding: 10px 0; border-top: 1px solid var(--ink); font-size: 14px; } .tr-aq:first-of-type { border-top: 0; }",
  ".tr-aq span { flex: 1; } .tr-aq small { display: block; color: var(--mist); font-size: 12px; }",
  ".tr-aq em { flex: none; font-style: normal; font-size: 12px; font-weight: 800; border-radius: 8px; padding: 3px 8px; } .tr-aq em.ok { background: #E3F4EC; color: #1C6B4A; } .tr-aq em.bad { background: #FDECEA; color: #B42318; } .tr-aq em.wait { background: #FFF1E0; color: #B45309; }",
  /* 레퍼런스 추가분: 공유·캘린더 줄, 근처 찾기, 하루 점검, 다녀옴·별점, 기록, 오프라인 */
  ".tr-tools { display: flex; gap: 8px; margin-top: 10px; } .tr-tools button { flex: 1; min-height: 44px; border: 0; border-radius: 12px; background: var(--ink); color: var(--foam); font: 600 14px/1.2 var(--ff); }",
  ".tr-near { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; } .tr-near a { display: inline-flex; align-items: center; min-height: 44px; padding: 0 14px; border-radius: 22px; background: #fff; color: var(--foam); font: 600 13px/1 var(--ff); text-decoration: none; border: 1px solid #DCE3EC; }",
  ".tr-warn { margin: 0 0 12px; background: #FFF8E6; border-radius: 14px; padding: 10px 14px; font-size: 14px; line-height: 1.5; color: #7A4B00; }",
  ".tr-went { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; } .tr-went button { min-height: 44px; border: 0; border-radius: 22px; padding: 0 12px; background: var(--ink); color: var(--mist); font: 600 13px/1 var(--ff); } .tr-went button.on { background: #E3F4EC; color: #1C6B4A; }",
  ".tr-diary textarea { width: 100%; box-sizing: border-box; border: 0; border-radius: 12px; padding: 12px 14px; font: 16px/1.5 var(--ff); background: var(--ink); margin-top: 8px; }",
  ".tr-re { display: block; margin: 8px 0 4px; border: 0; border-radius: 10px; min-height: 44px; padding: 0 14px; background: var(--city); color: #fff; font: 700 14px/1 var(--ff); }",
  ".tr-off { margin: 0 0 12px; background: #EEF2F7; border-radius: 12px; padding: 8px 12px; font-size: 13px; color: #4E5968; }",
  ".tr-sug { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 4px; } .tr-sug button { min-height: 44px; border: 1px dashed #9AB6E8; border-radius: 22px; background: #F4F8FF; color: var(--city); padding: 0 12px; font: 600 13px/1 var(--ff); }",
  ".tr-form select, .tr-form textarea { display: block; width: 100%; min-height: 44px; margin-top: 4px; padding: 10px 12px; font-size: 16px; border: 0; border-radius: 10px; background: var(--tide); font-family: inherit; box-sizing: border-box; }"
].join("\n"); document.head.appendChild(s); })();
/* ---------- ✈️ 여행 플래너: 여행 목록 → 여행마다 [준비] [일정] [후보] ----------
 * 서버(Trip.gs)에 여행 묶음(TRIPS)을 통째로 저장해 가족 휴대폰 모두 같은 내용을 봐요.
 * 준비 = 예약 확인(숙소 자동) · 할 일 · 연락할 곳 · 경비 · 짐 싸기 · 링크, 체크도 가족 모두 함께
 * 후보 = trip.cands [{ id, cat, name, addr, hours, tel, ig, why, src, tags, limit, status: cand|in|out, outWhy, day, t }] */
var TRIPS = null, TRIP = null, TRIP_D = "", TRIP_JUMP = true, TR_VIEW = "list", TR_TAB = "plan";
var TR_EDIT = false, TR_FORM = null, TR_DEL = "", TR_PE = "", TR_NEW = false, TR_INFO = false, TR_SAVE_T = null, TR_PAST = false;
var TR_PL = false;   // 일정 탭 '＋ 여행지 넣기' 고르는 창
var TR_CF = null, TR_CAT = "", TR_OUT = false, TR_WX = {};   // 후보 양식 {id, m: put|out|edit}, 고른 분류, 제외 펼침, 날씨(도시별)
var TR_CATS = ["식당", "카페·간식", "쇼핑", "아이", "식물·가게", "숙소", "구경", "기타"];
var TR_ASKS = [], TR_AQ = null;   // ✨ 추천 받기: 서버에 남긴 요청들, 고르는 중인 요청 {day, area, cat, n, o: 조건[], note}
var TR_CF_F = [["name", "이름", "예: 가짜 국수집"], ["why", "추천 이유", "예: 아이 메뉴 있음"], ["addr", "주소", ""], ["hours", "영업시간", ""], ["tel", "전화", ""],
               ["ig", "인스타 계정", "@ 없이"], ["src", "출처 링크", "인스타 게시물 · 블로그 주소"], ["tags", "꼬리표 (쉼표로)", "예: 아기의자, 주차 가능"], ["limit", "기간 한정", "예: ~1/10"]];
var TR_LG = [["name", "숙소 이름"], ["addr", "주소"], ["tel", "전화"], ["checkin", "체크인", "15:00"], ["checkout", "체크아웃", "11:00"], ["parking", "주차"], ["price", "가격"], ["conf", "예약번호"], ["note", "메모"]];
var TR_F = [["t", "시간", "예: 16:10~17:00 · 틈새 · 대안"], ["name", "이름", "예: 사월오일"], ["icon", "아이콘", "예: 🌿"], ["move", "🚗 이동 시간 (앞 장소에서)", "예: 25분 · 1시간 30분"], ["addr", "주소", "지도에서 찾을 주소"],
            ["hours", "영업시간", ""], ["tel", "전화", "예: 0507-1234-5678"], ["ig", "인스타 계정", "@ 없이"], ["src", "출처 링크", "인스타 게시물 · 블로그 주소"],
            ["tags", "꼬리표 (쉼표로)", "예: 아이밥상, 주차 가능"], ["limit", "⏰ 기간 한정", "예: 1/3이 마지막 날"], ["memo", "메모", ""], ["todo", "❗ 미리 할 일", "빨간 글씨로 보여요"], ["alt", "회색 표시", "예: 대안 · 간식 (비우면 일반 일정)"]];
var TR_SEC = [["book", "🎫 예약 확인", "예: 숙소 · 황남관 (054-620-5000)"], ["todo", "✅ 할 일", "예: 차량 점검"], ["contact", "💬 연락할 곳", "누구 (예: 가게 사장님)"], ["money", "💰 경비", "무엇 (예: 숙소 잔금)"], ["pack", "🧳 짐 싸기", "챙길 것"], ["links", "🔗 링크 · 메모", "이름 (예: 맛집 블로그)"]];
var TR_PACK = { "필수": ["신분증", "지갑·카드", "휴대폰 충전기", "보조배터리"], "옷": ["갈아입을 옷 (일수만큼)", "잠옷", "속옷·양말", "겉옷"],
  "세면·건강": ["칫솔·치약", "세안제·로션", "상비약 (해열제·밴드)", "물티슈"], "아이": ["아이 여벌 옷", "간식·물통", "장난감·책", "아이 상비약"], "기타": ["장바구니·비닐", "우산"] };
function ymd(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
function trId() { return "x" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
function trDate(s) { return new Date(s + "T12:00:00"); }
function trMD(s) { var d = trDate(s); return (d.getMonth() + 1) + "/" + d.getDate() + "(" + "일월화수목금토".charAt(d.getDay()) + ")"; }
function trQ(v) { return esc(v || "").replace(/'/g, "&#39;"); }
function trStatus(t) {
  var today = ymd(new Date());
  if (today < t.start) return { k: "before", s: "D-" + Math.round((trDate(t.start) - trDate(today)) / 86400000) };
  if (today > t.end) return { k: "after", s: "다녀왔어요" };
  return { k: "during", s: "여행 " + (Math.round((trDate(today) - trDate(t.start)) / 86400000) + 1) + "일째" };
}
function trPrepN(t) {
  var n = 0, d = 0, p = t.prep || {};
  ["book", "todo", "pack"].forEach(function (k) { (p[k] || []).forEach(function (x) { n++; if (x.done) d++; }); });
  (t.days || []).forEach(function (x) { if (x.lodge && x.lodge.name) { n++; if (x.lodge.booked) d++; } });   // 숙소 카드 = 예약 확인 한 줄
  return { n: n, d: d };
}
function trLimN(t) { var n = 0; (t.days || []).forEach(function (x) { (x.items || []).forEach(function (it) { if (it.limit) n++; }); }); return n; }
function trMoveM(s) {   // '1시간 30분' → 90, 못 읽으면 0
  var h = /(\d+)\s*시간/.exec(s || ""), m = /(\d+)\s*분/.exec(s || "");
  return (h ? +h[1] * 60 : 0) + (m ? +m[1] : 0);
}
function trHM(m) { m = (m + 1440) % 1440; return ("0" + Math.floor(m / 60)).slice(-2) + ":" + ("0" + m % 60).slice(-2); }
function trTags(v) { return (v || []).length ? "<div class='tr-tags'>" + v.map(function (g) { return "<i" + (/노키즈|주차 ?불가/.test(g) ? " class='bad'" : "") + ">" + esc(g) + "</i>"; }).join("") + "</div>" : ""; }
function trUrl(u) { return trQ(/^https?:/.test(u) ? u : "https://" + u); }
function trAddrH(a, pre) {   // 주소는 지도 대신 복사 (지도 앱은 사람마다 달라서): 📍 주소 [📋 복사]
  return "<div class='tr-ln tr-adr'>📍 " + esc(pre || "") + esc(a) + " <button data-e='copy' data-s='" + trQ(a) + "'>📋 주소 복사</button></div>";
}
function trCopy(t, btn) {
  var ok = function () { if (btn) btn.innerHTML = "✓ 복사했어요"; }, old = function () {
    var x = document.createElement("textarea"); x.value = t; x.setAttribute("readonly", ""); x.style.position = "fixed"; x.style.opacity = "0"; document.body.appendChild(x);
    x.select(); x.setSelectionRange(0, t.length); try { document.execCommand("copy"); ok(); } catch (e) {} document.body.removeChild(x); };
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, old); else old();
}
/* ----- 일정 상세: 일정을 누르면 아래에서 올라오는 창 (전화·주소는 여기서) ----- */
var TR_DT = null;
function trDetail(it) {
  var dt = $("tr-dt");
  if (!dt) { dt = document.createElement("div"); dt.id = "tr-dt"; document.body.appendChild(dt);
    dt.onclick = function (ev) { var el = ev.target;
      while (el && el !== this && !el.getAttribute("data-e")) { if (el.tagName === "A") return; el = el.parentNode; }
      if (el === this || (el && el.getAttribute("data-e") === "dtclose")) { if (el === this && ev.target !== this) return; dt.innerHTML = ""; return; }
      if (el && el.getAttribute("data-e") === "copy") trCopy(el.getAttribute("data-s"), el);
      if (el && el.getAttribute("data-e") === "dtmemo" && TR_DT) {   // 여행지 메모: 상세 창에서 바로 적고 저장 (고치기 모드 없이)
        var v = $("tr-dtm").value.replace(/^\s+|\s+$/g, "").slice(0, 300); if (v) TR_DT.memo = v; else delete TR_DT.memo;
        dt.innerHTML = ""; trRender(); trSave(v ? "메모 저장했어요" : "메모를 지웠어요", true); }
      var e2 = el && el.getAttribute("data-e"), D = trDay(), at = TR_DT ? D.items.indexOf(TR_DT) : -1;
      if ((e2 === "dtback" || e2 === "dtdel") && at >= 0) {   // 여행지 빼기: 후보로 옮기기 · 아주 지우기(두 번 누름)
        if (e2 === "dtdel" && !el.getAttribute("data-arm")) { el.setAttribute("data-arm", "1"); el.className = "really"; el.textContent = "한 번 더 누르면 지워요"; return; }
        var gx = D.items.splice(at, 1)[0], oc = gx.cid && trCand(gx.cid);
        if (e2 === "dtback") trBack(gx); else if (oc) { oc.status = "out"; oc.outWhy = "일정에서 지웠어요"; delete oc.day; delete oc.t; }
        dt.innerHTML = ""; trRender(); trSave(e2 === "dtback" ? "후보로 옮겼어요 · [후보] 탭에 있어요" : "일정에서 지웠어요", true); } }; }
  TR_DT = it;
  dt.innerHTML = "<div class='tr-dts' role='dialog' aria-modal='true'><div class='tr-dth'><b>" + esc((it.icon ? it.icon + " " : "") + (it.name || "")) + "</b><button data-e='dtclose' aria-label='닫기'>✕</button></div>" +
    (it.t ? "<div class='tr-ln'>🕒 " + esc(it.t) + "</div>" : "") + (trMv(trDay().items, trDay().items.indexOf(it)) ? "<div class='tr-ln'>🚗 앞 장소에서 " + esc(it.move) + "</div>" : "") +
    (it.limit ? "<span class='tr-lim'>⏰ " + esc(it.limit) + "</span>" : "") + trInfo(it) + trTags(it.tags) +
    (it.todo ? "<span class='tr-todo'>❗ " + esc(it.todo) + "</span>" : "") +
    "<label class='tr-lb'>📝 메모 <small>(아이 반응, 주차, 다음에 시킬 메뉴…)</small><textarea id='tr-dtm' rows='3' maxlength='300' placeholder='여기에 적어 두면 일정에 보여요'>" + esc(it.memo || "") + "</textarea></label>" +
    "<div class='aw-b'><button data-e='dtclose'>닫기</button><button data-e='dtmemo' class='on'>메모 저장</button></div>" +
    "<div class='tr-cat'>이 여행지 빼기</div><div class='aw-b'><button data-e='dtback'>↩ 후보로 옮기기</button><button data-e='dtdel'>🗑 아주 지우기</button></div></div>";
}
function trInfo(it, map) {   // map: 주소를 위의 지도 줄에서 이미 보여 줌 (가 볼 곳)   // 주소 · 영업시간 · 전화 · 인스타 · 출처 (글자 그대로, 누르면 열림)
  var q = it.addr || it.q, info = "";
  if (q && !map) info += trAddrH(q, it.addr ? "" : "찾을 이름 ");
  if (it.hours) info += "<div class='tr-ln'>🕘 " + esc(it.hours) + "</div>";
  if (it.book) info += "<div class='tr-ln'>🎫 " + esc(it.book) + "</div>";
  if (it.tel) info += "<a class='tr-ln' href='tel:" + it.tel.replace(/[^0-9]/g, "") + "'>📞 " + esc(it.tel) + "</a>";
  if (it.ig) info += "<a class='tr-ln' href='https://www.instagram.com/" + encodeURIComponent(it.ig) + "/' target='_blank'>💬 @" + esc(it.ig) + "</a>";
  if (it.src && !it.mine) info += "<a class='tr-ln' href='" + trUrl(it.src) + "' target='_blank'>🔗 출처</a>";
  return info ? "<div class='tr-info'>" + info + "</div>" : "";
}
function trDaysFor(start, end, old) {   // 날짜 범위로 날 목록을 만들고, 이미 있던 날은 그대로 둠
  var out = [], keep = {}, d = trDate(start), e = trDate(end);
  (old || []).forEach(function (x) { keep[x.d] = x; });
  for (var i = 0; d <= e && i < 60; i++) { var k = ymd(d); out.push(keep[k] || { d: k, label: (d.getMonth() + 1) + "/" + d.getDate(), title: "", stay: "", items: [] }); d.setDate(d.getDate() + 1); }
  return out;
}
function trPackFrom(prev) {
  var out = [];
  if (prev && prev.prep && prev.prep.pack && prev.prep.pack.length) prev.prep.pack.forEach(function (x) { out.push({ id: trId(), cat: x.cat, text: x.text }); });
  else for (var c in TR_PACK) TR_PACK[c].forEach(function (x) { out.push({ id: trId(), cat: c, text: x }); });
  return out;
}
function trNew(title, emoji, start, end, prev) {
  return { id: trId(), title: title, emoji: emoji || "✈️", start: start, end: end, days: trDaysFor(start, end), prep: { book: [], todo: [], pack: trPackFrom(prev), links: [] } };
}
function trMigrate(L) {   // 예전 한 건짜리 여행을 묶음 첫 여행으로
  var t = trNew(L.title || "여행", "🌿", L.start, L.end, null), done = {};
  try { done = JSON.parse(localStorage.getItem("trip_todo") || "{}"); } catch (e) {}
  t.days = L.days;
  L.days.forEach(function (d) { if (d.stay) t.prep.book.push({ id: trId(), text: "숙소 " + d.label + " · " + d.stay.replace(/\s*\(확정\)/, "").replace(/미예약\s*/, ""), done: /확정/.test(d.stay) }); });
  (L.todo || []).forEach(function (x) { t.prep.todo.push({ id: x.id || trId(), text: x.text, done: !!done[x.id] }); });
  return t;
}
var TR_DIRTY = false, TR_FAIL = false;   // 아직 서버에 안 들어간 고친 내용이 있음 · 저장에 실패함
var TR_AGAIN = "저장하지 못했어요. 고친 내용은 이 휴대폰에 남아 있어요. <button class='tr-re' data-e='resave'>다시 저장</button>";
function trSave(msg, now) {   // 체크처럼 자주 누르는 건 잠깐 모았다가 한 번에 저장
  if (TR_SAVE_T) clearTimeout(TR_SAVE_T);
  var ver = TR_DIRTY = {};   // 저장하는 사이 또 고치면 새 표시가 되어, 앞 저장이 끝나도 지워지지 않음
  TR_SAVE_T = setTimeout(function () {
    TR_SAVE_T = null;
    var m = $("tr-msg"); if (m) { m.className = "msg"; m.textContent = "저장하는 중…"; }
    post({ type: "tripsave", trip: TRIPS }, function (d) {
      var bad = !d || d.error, m2 = $("tr-msg"), off = $("tr-fail");
      if (bad) TR_FAIL = true; else if (TR_DIRTY === ver) { TR_DIRTY = TR_FAIL = false; if (off) off.parentNode.removeChild(off); }
      if (!m2) { if (bad && !off) $("tr").insertAdjacentHTML("afterbegin", trFailH()); return; }
      if (bad) { m2.className = "msg err"; m2.innerHTML = off ? "저장하지 못했어요" : TR_AGAIN; return; }
      m2.className = "msg ok"; m2.textContent = (msg || "저장했어요") + " · 가족 모두 같은 내용이 보여요";
    });
  }, now ? 0 : 700);
}
function trRender() {
  if (!TRIPS) return;
  sumRender();
  if (TR_VIEW === "trip" && TRIP) { if (TR_TAB === "prep") trRenderPrep(); else if (TR_TAB === "cand") trRenderCand(); else trRenderPlan(); }
  else if (TR_VIEW === "spots") trRenderSpots();
  else trRenderList();
  if (TRIP_JUMP && TR_VIEW === "trip" && TR_TAB === "plan") {
    TRIP_JUMP = false; var nx = $("tr").querySelector(".tr-it.next");
    if (nx) setTimeout(function () { window.scrollTo(0, Math.max(0, nx.getBoundingClientRect().top + window.pageYOffset - 150)); }, 50);
  }
}
/* ----- 여행 목록 ----- */
function trCard(t) {
  var st = trStatus(t), pn = trPrepN(t), pc = pn.n ? Math.round(pn.d / pn.n * 100) : 0, ln = st.k !== "after" ? trLimN(t) : 0;
  return "<div class='tr-card " + st.k + "' data-e='open' data-id='" + t.id + "'><div class='tr-emo'>" + esc(t.emoji || "✈️") + "</div><div class='tr-cb'>" +
    "<div class='tr-ct'>" + esc(t.title) + "</div><div class='tr-cd'>" + trMD(t.start) + " ~ " + trMD(t.end) + "</div>" +
    (st.k !== "after" ? "<div class='tr-bar'><i style='width:" + pc + "%'></i></div><div class='tr-cd'>사전 준비 " + pn.d + "/" + pn.n + "</div>" : "") +
    (ln ? "<span class='tr-lim'>⏰ 놓치면 안 될 일정 " + ln + "개</span>" : "") +
    "</div><span class='tr-badge " + st.k + "'>" + st.s + "</span></div>";
}
function trTop() {   // 여행 | 가 볼 곳
  var sp = TR_VIEW === "spots", n = SPOTS.filter(function (s) { return !s.st && !trSpotPast(s); }).length;
  return "<div class='tr-top'><button data-e='back' class='" + (sp ? "" : "on") + "'>여행</button><button data-e='spots' class='" + (sp ? "on" : "") + "'>가 볼 곳" + (n ? " <small>" + n + "</small>" : "") + "</button></div>";
}
function trRenderList() {
  var now = [], past = [], h = "", today = ymd(new Date());
  TRIPS.slice().sort(function (a, b) { return a.start < b.start ? -1 : 1; }).forEach(function (t) { (t.end < today ? past : now).push(t); });
  h += "<div class='card'>";
  if (!now.length) h += "<div class='none'>다가오는 여행이 없어요</div>";
  now.forEach(function (t) { h += trCard(t); });
  if (TR_NEW) {
    var last = TRIPS.length ? TRIPS[TRIPS.length - 1] : null;
    h += "<div class='tr-form'><div class='now-h'>＋ 새 여행</div><label>여행 이름<input id='nt-title' placeholder='예: 여름 제주 가족여행'></label>" +
      "<label>아이콘<input id='nt-emoji' value='✈️' maxlength='4'></label><div class='tr-2'><label>가는 날<input type='date' id='nt-start'></label><label>오는 날<input type='date' id='nt-end'></label></div>" +
      (last ? "<label class='pushchk'><input type='checkbox' id='nt-pack' checked><span>지난 여행 짐 목록 이어 쓰기 <small>(" + esc(last.title) + ")</small></span></label>" : "") +
      "<div class='aw-b'><button data-e='newcancel'>취소</button><button data-e='newsave' class='on'>만들기</button></div></div>";
  } else h += "<button class='tr-add' data-e='new'>＋ 새 여행 만들기</button>";
  h += "<div class='msg' id='tr-msg'></div></div>";
  if (past.length) {
    h += "<div class='card'><div class='now-h' data-e='past' style='cursor:pointer'>지난 여행 " + past.length + "개 " + (TR_PAST ? "▲" : "▼") + "</div>";
    if (TR_PAST) past.reverse().forEach(function (t) { h += trCard(t); });
    h += "</div>";
  }
  $("tr").innerHTML = trOffH() + trTop() + h;
  if (!document.querySelector("[data-tab=trip].off")) $("ttl").textContent = "여행";   // 다른 탭을 보고 있을 때 제목을 바꾸지 않게
}
/* ----- 여행 위쪽: 돌아가기 · 이름 · [준비][일정][후보] ----- */
function trHead() {
  var t = TRIP, st = trStatus(t), pn = trPrepN(t), cn = (t.cands || []).filter(function (c) { return (c.status || "cand") === "cand"; }).length;
  if (!document.querySelector("[data-tab=trip].off")) $("ttl").textContent = t.title;
  var tb = function (v, lab) { return "<button data-e='tab' data-v='" + v + "' class='" + (TR_TAB === v ? "on" : "") + "'>" + lab + "</button>"; };
  return trOffH() + "<button class='tr-back' data-e='back'>‹ 여행 목록</button>" +
    "<div class='tr-hero'><span class='tr-emo'>" + esc(t.emoji || "✈️") + "</span><div><div class='tr-cd'>" + trMD(t.start) + " ~ " + trMD(t.end) + "</div></div><span class='tr-badge " + st.k + "'>" + st.s + "</span></div>" +
    "<div class='seg tr-seg'>" + tb("prep", "준비 <small>" + pn.d + "/" + pn.n + "</small>") + tb("plan", "일정") + tb("cand", "후보" + (cn ? " <small>" + cn + "</small>" : "")) + "</div>";
}
/* ----- 준비 ----- */
function trWon(n) { return String(n || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "원"; }
function trRenderPrep() {
  var t = TRIP, p = t.prep = t.prep || {}, h = trHead();
  TR_SEC.forEach(function (sec) {
    var k = sec[0], list = p[k] = p[k] || [], ed = TR_PE === k, dn = 0, n = list.length, rows = "";
    list.forEach(function (x) { if (x.done) dn++; });
    if (k === "book") t.days.forEach(function (x) {   // 숙소 카드가 있으면 예약 확인에 자동으로 (체크 = 예약 확정)
      var L = x.lodge; if (!L || !L.name) return; n++; if (L.booked) dn++;
      rows += "<div class='tr-ck" + (L.booked ? " done" : "") + "' data-e='lchk' data-d='" + x.d + "'><b class='ck'>" + (L.booked ? "✓" : "") + "</b><span>🏨 " + esc(x.label) + " 숙소 · " + esc(L.name) + "</span></div>";
    });
    h += "<div class='card'><div class='tr-sh'><b>" + sec[1] + "</b>" + (k !== "links" ? "<span>" + dn + "/" + n + "</span>" : "") +
         "<button data-e='pedit' data-s='" + k + "'>" + (ed ? "완료" : "편집") + "</button></div>";
    if (k === "money" && list.length) {
      var sum = 0, paid = 0; list.forEach(function (x) { sum += +x.amount || 0; if (x.done) paid += +x.amount || 0; });
      var bc = {}; list.forEach(function (x) { var c = x.cat || "기타"; bc[c] = (bc[c] || 0) + (+x.amount || 0); });
      h += "<div class='tr-sum'>합계 <b>" + trWon(sum) + "</b> · 결제 " + trWon(paid) + " · 남음 <b>" + trWon(sum - paid) + "</b></div>" +
        "<div class='tr-sum' style='color:var(--mist)'>" + TR_MC.filter(function (c) { return bc[c]; }).map(function (c) { return c + " " + trWon(bc[c]); }).join(" · ") + "</div>";
    }
    h += rows;
    if (!n) h += "<div class='none'>아직 없어요</div>";
    var cats = [];
    if (k === "pack") { list.forEach(function (x) { if (cats.indexOf(x.cat || "기타") < 0) cats.push(x.cat || "기타"); }); h += trPackSug(t, list); }
    (k === "pack" ? cats : [null]).forEach(function (c) {
      if (c) h += "<div class='tr-cat'>" + esc(c) + "</div>";
      list.forEach(function (x) {
        if (c && (x.cat || "기타") !== c) return;
        var del = ed ? "<button class='x' data-e='pdel' data-s='" + k + "' data-id='" + x.id + "'>빼기</button>" : "";
        if (k === "links") { h += "<div class='tr-ck lk'><a href='" + trUrl(x.url) + "' target='_blank'>🔗 " + esc(x.text || x.url) + "</a>" + (x.memo ? "<small>" + esc(x.memo) + "</small>" : "") + del + "</div>"; return; }
        var ck = "<div class='tr-ck" + (k === "contact" ? " ct" : "") + (x.done ? " done" : "") + "' data-e='pchk' data-s='" + k + "' data-id='" + x.id + "'><b class='ck'>" + (x.done ? "✓" : "") + "</b><span>" + esc(x.text) + "</span>";
        if (k === "money") ck += (x.cat ? "<small style='color:var(--mist);margin-left:6px'>" + esc(x.cat) + "</small>" : "") + "<span class='tr-amt'>" + trWon(x.amount) + "</span>";
        if (k === "contact") {
          var num = String(x.to || "").replace(/[^0-9+]/g, "");
          ck += del + (x.msg ? "<small>" + esc(x.msg) + "</small>" : "") + (num ? "<div class='tr-act'><a href='sms:" + num + "&body=" + encodeURIComponent(x.msg || "") + "'>💬 문자 보내기</a><a class='tel' href='tel:" + num + "'>📞 " + esc(x.to) + "</a></div>" : "");
          h += ck + "</div>"; return;
        }
        h += ck + del + "</div>";
      });
    });
    h += "<div class='shop-add tr-pa'>" + (k === "pack" ? "<select id='pc-pack'>" + (cats.length ? cats : ["필수"]).concat(cats.indexOf("기타") < 0 ? ["기타"] : []).map(function (c) { return "<option>" + esc(c) + "</option>"; }).join("") + "</select>" : "") +
         "<input id='pa-" + k + "' maxlength='80' placeholder='" + trQ(sec[2]) + "'>" + (k === "pack" || k === "todo" || k === "book" ? "<button data-e='padd' data-s='" + k + "'>넣기</button>" : "") + "</div>";
    if (k === "links") h += "<div class='shop-add tr-pa'><input id='pu-links' maxlength='300' placeholder='주소 (https://…)' inputmode='url'><button data-e='padd' data-s='links'>넣기</button></div>";
    if (k === "money") h += "<div class='shop-add tr-pa'><select id='pc-money'>" + TR_MC.map(function (c) { return "<option>" + c + "</option>"; }).join("") + "</select><input id='pv-money' maxlength='12' placeholder='금액 (숫자만)' inputmode='numeric'><button data-e='padd' data-s='money'>넣기</button></div>";
    if (k === "contact") h += "<div class='tr-pa'><textarea id='pm-contact' rows='3' maxlength='500' placeholder='보낼 문자 (예: 안녕하세요, 1/2 오후에 방문해도 될까요?)' style='width:100%;box-sizing:border-box;border:0;border-radius:12px;padding:12px 14px;font:16px/1.4 var(--ff);background:var(--ink)'></textarea></div>" +
      "<div class='shop-add tr-pa'><input id='pt-contact' maxlength='20' placeholder='전화번호' inputmode='tel'><button data-e='padd' data-s='contact'>넣기</button></div>";
    h += "</div>";
  });
  // 여행 정보(이름·날짜) 고치기 · 삭제
  if (TR_INFO) h += "<div class='card tr-form'><div class='now-h'>여행 정보</div><label>여행 이름<input id='ti-title' value='" + trQ(t.title) + "'></label><label>아이콘<input id='ti-emoji' value='" + trQ(t.emoji) + "' maxlength='4'></label>" +
    "<div class='tr-2'><label>가는 날<input type='date' id='ti-start' value='" + t.start + "'></label><label>오는 날<input type='date' id='ti-end' value='" + t.end + "'></label></div>" +
    "<div class='aw-b'><button data-e='infocancel'>취소</button><button data-e='infosave' class='on'>저장</button></div>" +
    "<div class='aw-b'><button data-e='tripdel' class='" + (TR_DEL === "trip" ? "really" : "") + "'>" + (TR_DEL === "trip" ? "한 번 더 누르면 여행 전체 삭제" : "🗑 이 여행 지우기") + "</button></div></div>";
  else h += "<button class='tr-add' data-e='info'>여행 이름 · 날짜 고치기</button>";
  h += "<div class='msg' id='tr-msg'></div>";
  $("tr").innerHTML = h;
}
/* ----- 날씨: 그날 도시(day.city 또는 첫 주소의 시·군) → open-meteo 일별 예보 (16일 안만 나옴) ----- */
var TR_METRO = /^(서울|부산|대구|인천|광주|대전|울산|세종|제주)/;
function trWxCity(day) {
  if (day.city) return day.city;
  var adds = (day.items || []).map(function (x) { return x.addr; }).concat([day.lodge && day.lodge.addr]).filter(Boolean);
  for (var i = 0; i < adds.length; i++) {
    var w = adds[i].split(/\s+/), m = TR_METRO.exec(w[0]);
    for (var j = 0; j < w.length; j++) if (/..(시|군)$/.test(w[j]) && !/(특별|광역)시$/.test(w[j])) return w[j].replace(/(특별자치시|시|군)$/, "");
    if (m) return m[1];
  }
  return "";
}
var TR_WXI = { 0: "☀️", 1: "🌤️", 2: "⛅", 3: "☁️", 45: "🌫️", 48: "🌫️", 71: "🌨️", 73: "🌨️", 75: "❄️", 77: "🌨️", 85: "🌨️", 86: "❄️", 95: "⛈️", 96: "⛈️", 99: "⛈️" };
function trWxH(day) {
  var city = trWxCity(day), w = city && TR_WX[city], x = w && w[day.d];
  if (city && !w) trWxLoad(city);
  if (!x) return "";
  return (TR_WXI[x[0]] || (x[0] >= 80 ? "🌦️" : "🌧️")) + " " + esc(city) + " " + Math.round(x[2]) + "°/" + Math.round(x[1]) + "° · 비 " + (x[3] == null ? "-" : x[3]) + "%";
}
function trWxLoad(city) {
  TR_WX[city] = {};   // 한 번만 부름 (실패해도 다시 안 부름 → 날씨 줄만 비어요)
  var geo = {}; try { geo = JSON.parse(localStorage.getItem("tr_geo") || "{}"); } catch (e) {}
  var j = function (u) { return fetch(u).then(function (r) { return r.json(); }); };
  (geo[city] ? Promise.resolve(geo[city]) : j("https://geocoding-api.open-meteo.com/v1/search?count=10&language=ko&name=" + encodeURIComponent(city)).then(function (g) {
    var r = (g.results || []).filter(function (x) { return x.country_code === "KR"; })[0] || (g.results || [])[0];
    if (!r) throw new Error("no place");
    geo[city] = [r.latitude, r.longitude]; try { localStorage.setItem("tr_geo", JSON.stringify(geo)); } catch (e) {}
    return geo[city];
  })).then(function (ll) {
    return j("https://api.open-meteo.com/v1/forecast?latitude=" + ll[0] + "&longitude=" + ll[1] + "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FSeoul&forecast_days=16");
  }).then(function (f) {
    var D = f.daily || {}, o = {};
    (D.time || []).forEach(function (d, i) { o[d] = [D.weather_code[i], D.temperature_2m_max[i], D.temperature_2m_min[i], D.precipitation_probability_max[i]]; });
    TR_WX[city] = o;
    var el = $("tr-wx"); if (el && TRIP && TR_TAB === "plan") el.innerHTML = trWxH(trDay());
    if (TRIP && TR_TAB === "prep" && !(document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) trRender();   // 짐 추천이 날씨를 기다렸어요
  }).catch(function () {});
}
/* ----- 일정 (날짜별 세로 목록) ----- */
function trDay() { for (var i = 0; i < TRIP.days.length; i++) if (TRIP.days[i].d === TRIP_D) return TRIP.days[i]; return TRIP.days[0]; }
function trMins(it) { var m = /^(\d{1,2}):(\d{2})/.exec(it.t || ""); return m ? +m[1] * 60 + +m[2] : -1; }
function trBack(x) {   // 일정에서 뺀 것 → 후보로 (후보에서 온 거면 그 후보를 되살림)
  var oc2 = x.cid && trCand(x.cid);
  if (oc2) { oc2.status = "cand"; delete oc2.day; delete oc2.t; delete oc2.outWhy; return; }
  var nc = { id: trId(), cat: "기타", status: "cand" };
  ["name", "addr", "hours", "tel", "ig", "src", "tags", "limit"].forEach(function (k) { if (x[k]) nc[k] = x[k]; }); if (x.memo) nc.why = x.memo;
  (TRIP.cands = TRIP.cands || []).push(nc);
}
function trPlaceH() {   // ＋ 여행지 넣기: 후보에서 골라 넣기 · 직접 적기 (고치기 모드 없이)
  if (TR_FORM && TR_FORM.i < 0) return trFormH({}, -1);
  if (!TR_PL) return "<button class='tr-add' data-e='place'>＋ 여행지 넣기</button>";
  var C = (TRIP.cands || []).filter(function (c) { return (c.status || "cand") === "cand"; });
  var h = "<div class='tr-form tr-pl'><div class='now-h'>＋ 여행지 넣기</div><button class='tr-cta' data-e='add'>✍️ 직접 적기</button>" +
    "<div class='tr-cat'>⭐ 후보에서 고르기 · " + C.length + "곳</div>";
  C.forEach(function (c) { h += TR_CF && TR_CF.id === c.id ? trCandH(c) : "<button class='tr-plc' data-e='cput' data-id='" + c.id + "'><b>" + (TR_CICO[c.cat] || "📌") + " " + esc(c.name) + "</b><small>" + esc((c.cat || "기타") + (c.why ? " · " + c.why : "")) + "</small></button>"; });
  if (!C.length) h += "<div class='none'>후보가 없어요 · [후보] 탭에서 추천받거나 직접 적어 주세요</div>";
  return h + "<div class='aw-b'><button data-e='placeclose'>닫기</button></div></div>";
}
function trInsert(day, it) {   // 시간순 자리에 넣기 (시간이 없으면 맨 끝)
  var mn = trMins(it), at = day.items.length;
  if (mn >= 0) for (var q = 0; q < day.items.length; q++) if (trMins(day.items[q]) > mn) { at = q; break; }
  day.items.splice(at, 0, it);
}
// ---- 일정마다 시간 바꾸기 · 실제 도착 시간 ----
var TR_TM = -1;   // 시간 칸을 연 일정 번호
function trLate(it) {   // 예정과 실제 도착의 차이 (분, 늦으면 +). 밤 12시를 넘긴 도착도 맞게
  var p = trMins(it), a = trMins({ t: it.at }); if (p < 0 || a < 0) return null;
  var d = a - p; return d < -720 ? d + 1440 : d > 720 ? d - 1440 : d;
}
function trArH(it) {
  if (!it.at) return "";
  var d = trLate(it), m = Math.abs(d), w = (m >= 60 ? Math.floor(m / 60) + "시간 " : "") + (m % 60 ? m % 60 + "분" : "");
  return "<div class='tr-ar" + (d > 0 ? " late" : "") + "'>📍 " + esc(it.at) + " 도착" + (d === null ? "" : d === 0 ? " · 예정대로" : " · 예정보다 " + w.trim() + (d > 0 ? " 늦음" : " 빠름")) + "</div>";
}
function trTimeH(it, n) {
  var m = /^(\d{1,2}:\d{2})(?:~(\d{1,2}:\d{2}))?/.exec(it.t || "") || [], f = function (id, lb, v) { return "<label>" + lb + "<input type='time' id='" + id + "' value='" + (v ? ("0" + v).slice(-5) : "") + "'></label>"; };
  return "<div class='tr-form'><div class='now-h'>🕘 " + esc(it.name) + "</div><div class='tr-tf'>" + f("tm-s", "예정 시작", m[1]) + f("tm-e", "끝 (없어도 돼요)", m[2]) + "</div><div class='tr-tf'>" + f("tm-a", "실제 도착", it.at) +
    "<label>&nbsp;<button class='tr-add' style='margin:4px 0 0' data-e='tmnow'>지금 도착</button></label></div><div class='tr-ed'><button class='pri' data-e='tmsave' data-i='" + n + "'>저장</button><button data-e='tmclose'>닫기</button></div><div class='msg err' id='tm-msg'></div></div>";
}
function trResort(items, i) {   // 시간을 바꾼 일정을 시간순 자리로 (시간 없는 대안은 건너뛰며)
  var near = function (s) { for (var k = i + s; k >= 0 && k < items.length; k += s) if (trMins(items[k]) >= 0) return trMins(items[k]); return -1; }, t = trMins(items[i]), v, i0 = i;
  if (t < 0) return false;
  while ((v = near(-1)) > t) { trSwap(items, i, i - 1); i--; }
  while ((v = near(1)) >= 0 && v < t) { trSwap(items, i, i + 1); i++; }
  return i !== i0;
}
// 📍 도착 시간 자동 기록: 앱이 켜져 있는 동안 10초마다 내 위치를 재서, 오늘 일정의 장소 근처에 20초 넘게 있으면 처음 잰 시각을 남김
var AR_ON = false, AR_GEO = {}, AR_Q = [], AR_T = null, AR_C = null, AR_GT = 0, AR_MSG = "";   // AR_Q: 이 휴대폰이 남긴 도착 [{trip,d,name,at}] — 인터넷이 끊겼거나 다른 휴대폰의 저장에 덮였으면 다시 보냄
try { AR_ON = localStorage.getItem("tr_ar") === "1"; AR_GEO = JSON.parse(localStorage.getItem("tr_geo") || "{}"); AR_Q = JSON.parse(localStorage.getItem("tr_arq") || "[]"); } catch (e) {}
function arToday() {   // 오늘이 들어 있는 여행과 그날
  var y = ymd(new Date()), r = null;
  (TRIPS || []).forEach(function (t) { (t.days || []).forEach(function (d) { if (d.d === y && !r) r = { t: t, d: d }; }); });
  return r;
}
function arKm(a, b) { var r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r; return 6371 * Math.sqrt(x * x + y * y); }
function arPick(items, geo, xy, acc, now) {   // 근처(300m, 대략 위치는 800m + 오차) 일정 가운데 예정 시간이 지금과 가장 가까운 것. 예정 2시간 전보다 이르면 지나가는 길로 봄
  if (acc > 500) return null;
  var best = null, bd = 1e9;
  items.forEach(function (it) {
    var g = it.ll || geo[it.addr || it.q], t = trMins(it), km = g && arKm(g, xy); if (!g) return;
    if (km * 1000 > (g[2] ? 800 : 300) + Math.min(acc || 0, 200) || (t >= 0 && now < t - 120)) return;
    var d = t < 0 ? 1e6 + km : Math.abs(t - now);   // 시간 없는 숙소·대안끼리는 더 가까운 곳
    if (d < bd) { bd = d; best = it; }
  });
  return best && best.at === undefined && !best.went ? best : null;
}
function arSave() { try { localStorage.setItem("tr_arq", JSON.stringify(AR_Q)); } catch (e) {} }
function arSync() {   // 받아 온 일정에 내가 남긴 도착이 빠져 있으면 채우고 다시 보냄
  var old = ymd(new Date(Date.now() - 3 * 864e5)); AR_Q = AR_Q.filter(function (q) { return q.d >= old; });
  AR_Q.forEach(function (q) {
    TRIPS.forEach(function (t) { if (t.id === q.trip) t.days.forEach(function (d) { if (d.d === q.d) d.items.some(function (x) {
      if (x.name !== q.name) return false;
      if (x.at === undefined) { x.at = q.at; post({ type: "triparrive", trip: q.trip, d: q.d, name: q.name, at: q.at }, function () {}); }
      return true; }); }); });
  });
}
function arGeo(d) {   // 아직 위치를 모르는 장소가 있으면 서버에 물어봄 (1분에 한 번까지)
  if (Date.now() - AR_GT < 60000 || !d.items.some(function (x) { var a = x.addr || x.q; return a && !x.ll && AR_GEO[a] === undefined; })) return;
  AR_GT = Date.now();
  call("type=trip&geo=" + d.d, function (r) { if (!r || !r.geo) return; for (var k in r.geo) AR_GEO[k] = r.geo[k]; try { localStorage.setItem("tr_geo", JSON.stringify(AR_GEO)); } catch (e) {} });
}
function arPos(p) {
  var T = arToday(), c = p.coords, n = new Date(); if (!T || !AR_ON) return;
  if (AR_MSG) { AR_MSG = ""; arDraw(); }
  arGeo(T.d);
  var it = c.speed > 5 ? null : arPick(T.d.items, AR_GEO, [c.latitude, c.longitude], c.accuracy, n.getHours() * 60 + n.getMinutes());   // 시속 18km보다 빠르면 지나가는 중
  if (!it) { AR_C = null; return; }
  if (!AR_C || AR_C.n !== it.name) { AR_C = { n: it.name, t: n }; return; }
  if (n - AR_C.t < 19000) return;
  it.at = ("0" + AR_C.t.getHours()).slice(-2) + ":" + ("0" + AR_C.t.getMinutes()).slice(-2); AR_C = null;
  var q = { trip: T.t.id, d: T.d.d, name: it.name, at: it.at }; AR_Q.push(q); arSave();
  post({ type: "triparrive", trip: q.trip, d: q.d, name: q.name, at: q.at }, function () {});   // 실패하면 다음에 받아 올 때 arSync가 다시 보냄
  arDraw();
}
function arDraw() { if (TR_VIEW === "trip" && TR_TAB === "plan" && !TR_EDIT && !TR_FORM && !TR_CF && !TR_PL && TR_TM < 0 && !/INPUT|SELECT|TEXTAREA/.test((document.activeElement || {}).tagName || "")) { var y = window.pageYOffset; trRender(); window.scrollTo(0, y); } }
function arTick() {
  navigator.geolocation.getCurrentPosition(arPos, function (e) {
    var m = e.code === 1 ? "위치를 허용해야 기록돼요. 아이폰 설정 → 개인정보 보호 및 보안 → 위치 서비스에서 Safari를 켜 주세요" : "위치를 아직 못 찾았어요. 계속 찾고 있어요";
    if (e.code === 1) arStop();
    if (m !== AR_MSG) { AR_MSG = m; arDraw(); }
  }, { enableHighAccuracy: true, timeout: 9000, maximumAge: 5000 });
}
function arStop() { if (AR_T) clearInterval(AR_T); AR_T = AR_C = null; }
function arStart() { if (AR_T || !AR_ON || document.hidden || !navigator.geolocation || !arToday()) return; AR_T = setInterval(arTick, 10000); arTick(); }
document.addEventListener("visibilitychange", function () { if (document.hidden) arStop(); else arStart(); });
function trMv(items, n) {   // 이동 시간은 적을 때의 앞 장소에서 잰 것 → 순서를 바꿔 앞 장소가 달라졌으면 쓰지 않음 (되돌리면 다시 나옴)
  var it = items[n], pv = items[n - 1];
  return it && it.move && (it.mp === undefined || it.mp === (pv ? pv.name : "")) ? it.move : "";
}
function trSwap(items, i, j) {   // 이웃한 두 일정의 자리를 바꿈. 시간이 거꾸로 되면 시간도 맞바꿈
  items.forEach(function (x, n) { if (x.move && x.mp === undefined) x.mp = n ? items[n - 1].name : ""; });
  var x = items[i]; items[i] = items[j]; items[j] = x;
  var a = items[Math.min(i, j)], b = items[Math.max(i, j)], t = a.t;
  if (trMins(a) < 0 || trMins(b) < 0 || trMins(a) <= trMins(b)) return false;
  a.t = b.t; b.t = t; return true;
}
function trItem(it, cls, idx, tAuto, last) {
  var tm = String(it.t || "").split("~");
  var tmH = it.t ? esc(tm[0]) + (tm[1] ? "<small>~" + esc(tm[1]) + "</small>" : "") : tAuto ? tAuto + "<small>출발 추천</small>" : "";
  var dk = TRIP_D + ":" + idx;
  var ed = TR_EDIT ? "<div class='tr-ed'><button data-e='edit' data-i='" + idx + "'>✏️ 고치기</button><button data-e='up' data-i='" + idx + "'>▲</button><button data-e='down' data-i='" + idx + "'>▼</button>" +
    "<button data-e='tocand' data-i='" + idx + "'>↩ 후보로</button>" +
    "<button data-e='del' data-i='" + idx + "' class='" + (TR_DEL === dk ? "really" : "") + "'>" + (TR_DEL === dk ? "한 번 더 누르면 삭제" : "🗑 빼기") + "</button></div>" : "";
  var hint = [it.hours ? "🕘 " + esc(it.hours) : "", it.addr || it.q ? "📍" : "", it.tel ? "📞" : ""].filter(Boolean).join(" · ");
  return "<div class='tr-it" + cls + "'" + (TR_EDIT ? "" : " data-e='detail' data-i='" + idx + "'") + "><div class='tr-tm' data-st='" + (cls.indexOf(" cur") >= 0 ? "지금" : "다음") + "'>" + (TR_EDIT ? tmH : "<button data-e='time' data-i='" + idx + "' aria-label='" + trQ(it.name) + " 시간 바꾸기'>" + tmH + "<u>" + (it.t ? "바꾸기" : "시간 넣기") + "</u></button>") + "</div><div class='tr-bd'>" +
    "<div class='tr-nm'>" + (it.alt ? "<span class='tr-tag'>" + esc(it.alt) + "</span>" : "") + esc((it.icon ? it.icon + " " : "") + (it.name || "")) + "<span class='tr-kd'>" + esc(trKind(it)) + "</span></div>" +
    trArH(it) + (it.limit ? "<span class='tr-lim'>⏰ " + esc(it.limit) + "</span>" : "") + (TR_EDIT ? trInfo(it) : "<div class='tr-more'>" + (hint ? hint + " · " : "") + "자세히 ›</div>") + trTags(it.tags) + (it.memo ? "<div class='tr-memo'>" + esc(it.memo) + "</div>" : "") +
    (it.todo ? "<span class='tr-todo'>❗ " + esc(it.todo) + "</span>" : "") +
    (!TR_EDIT ? "<div class='tr-went'><button data-e='went' data-i='" + idx + "' class='" + (it.went ? "on" : "") + "' aria-pressed='" + !!it.went + "'>" + (it.went ? "✓ 완료함" : "완료하기") + "</button>" +
      (it.went ? "" : "<button data-e='up' data-i='" + idx + "'" + (idx ? "" : " disabled") + " aria-label='" + trQ(it.name) + " 먼저 가기'>▲ 먼저</button><button data-e='down' data-i='" + idx + "'" + (last ? " disabled" : "") + " aria-label='" + trQ(it.name) + " 나중에 가기'>▼ 나중에</button>") +
      (it.went ? "<button data-e='rate' data-v='1' data-i='" + idx + "' class='" + (it.rate === 1 ? "on" : "") + "' aria-pressed='" + (it.rate === 1) + "'>👍 또 갈래요</button><button data-e='rate' data-v='-1' data-i='" + idx + "' class='" + (it.rate === -1 ? "on" : "") + "' aria-pressed='" + (it.rate === -1) + "'>👎 별로</button>" : "") + "</div>" : "") + ed + "</div></div>";
}
function trMoveH(items, n) {   // ↓ 🚗 25분 · 09:35 출발하면 도착 · 길찾기(카카오맵: 앞 장소 → 이 장소)
  var it = items[n], pv = items[n - 1], ok = trMv(items, n), mv = trMoveM(ok), st = trMins(it), to = it.addr || it.q, fr = pv && (pv.addr || pv.q);
  return "<div class='tr-mv'>↓ 🚗 " + (ok ? esc(ok) : "이동 시간이 달라졌어요") + (mv && st >= 0 ? " · " + trHM(st - mv) + " 출발하면 도착" : "") +
    (to ? " · <a href='https://map.kakao.com/?" + (fr ? "sName=" + encodeURIComponent(fr) + "&" : "") + "eName=" + encodeURIComponent(to) + "' target='_blank'>길찾기</a>" : "") + "</div>";
}
function trFormH(it, idx) {
  var h = "<div class='tr-form'><div class='now-h'>" + (idx < 0 ? "＋ 일정 더하기" : "✏️ 일정 고치기") + "</div>";
  for (var i = 0; i < TR_F.length; i++) { var f = TR_F[i][0], v = f === "tags" ? (it.tags || []).join(", ") : it[f];
    h += "<label>" + TR_F[i][1] + "<input data-f='" + f + "' value='" + trQ(v) + "' placeholder='" + trQ(TR_F[i][2]) + "'></label>"; }
  var kd = idx < 0 ? "기타" : trKind(it);   // 새 일정은 기타부터 (식사로 잘못 잡히면 점심 점검이 틀려요)
  h = h.replace("</div>", "</div><label>유형<select data-f='kind'>" + TR_KINDS.map(function (k) { return "<option" + (k === kd ? " selected" : "") + ">" + k + "</option>"; }).join("") + "</select></label>");
  return h + "<div class='aw-b'><button data-e='cancel'>취소</button><button data-e='save' class='on'>저장</button></div></div>";
}
function trLodgeH(L) {
  var i = "";
  if (L.addr) i += trAddrH(L.addr);
  if (L.checkin || L.checkout) i += "<div class='tr-ln'>🕒 " + (L.checkin ? "체크인 " + esc(L.checkin) : "") + (L.checkin && L.checkout ? " · " : "") + (L.checkout ? "체크아웃 " + esc(L.checkout) : "") + "</div>";
  if (L.parking) i += "<div class='tr-ln'>🅿️ " + esc(L.parking) + "</div>";
  if (L.tel) i += "<a class='tr-ln' href='tel:" + L.tel.replace(/[^0-9]/g, "") + "'>📞 " + esc(L.tel) + "</a>";
  if (L.price) i += "<div class='tr-ln'>💳 " + esc(L.price) + "</div>";
  if (L.conf) i += "<div class='tr-ln'>🎫 예약번호 " + esc(L.conf) + "</div>";
  if (L.note) i += "<div class='tr-ln'>📝 " + esc(L.note) + "</div>";
  return "<div class='tr-lodge'><b>🏨 " + esc(L.name) + "</b><span class='tr-ok" + (L.booked ? "" : " no") + "'>" + (L.booked ? "확정" : "미예약") + "</span>" + (i ? "<div class='tr-info'>" + i + "</div>" : "") + "</div>";
}
var TR_OFF = false;   // 서버에 못 닿아 저장해 둔 일정을 보여 주는 중
function trFailH() { return "<div class='tr-off' id='tr-fail'>⚠️ " + TR_AGAIN + "</div>"; }
function trOffH() { return (TR_FAIL ? trFailH() : "") + trOffT(); }
function trOffT() { return TR_OFF ? "<div class='tr-off'>📴 인터넷이 안 돼서 이 휴대폰에 저장해 둔 일정을 보여 줘요. 고친 내용은 연결되면 다시 저장해 주세요.</div>" : ""; }
var TR_MC = ["숙소", "교통", "식비", "입장·체험", "쇼핑", "기타"];
function trNearH(day) {   // 근처 찾기: 숙소(없으면 첫 주소)의 동네에서 약국·소아과·편의점·화장실 — 아이와 다닐 때 급한 것
  var base = (day.lodge && day.lodge.addr) || ((day.items || []).filter(function (x) { return x.addr; })[0] || {}).addr || trWxCity(day);
  if (!base) return "";
  var area = base.split(/\s+/).slice(0, 3).join(" ");
  return "<div class='tr-near'>" + [["💊", "약국"], ["🏥", "소아과"], ["🏪", "편의점"], ["🚻", "공중화장실"], ["🍽️", "아이랑 식당"]].map(function (x) {
    return "<a href='https://map.naver.com/p/search/" + encodeURIComponent(area + " " + x[1]) + "' target='_blank'>" + x[0] + " " + x[1] + "</a>"; }).join("") + "</div>";
}
function trMDof(s, y) { var m = /(\d{1,2})\s*[\/.월]\s*(\d{1,2})/.exec(s || ""); return m ? y + "-" + ("0" + m[1]).slice(-2) + "-" + ("0" + m[2]).slice(-2) : ""; }
/* ----- 일정 유형: 고치기에서 고름. 안 고른 예전 일정은 아이콘·이름으로 어림 (서버 데이터는 고칠 때만 바뀜) ----- */
var TR_KINDS = ["식사", "카페·간식", "구경", "체험·아이", "쇼핑", "행사", "이동", "숙소", "기타"];
var TR_C2K = { "식당": "식사", "카페·간식": "카페·간식", "쇼핑": "쇼핑", "아이": "체험·아이", "식물·가게": "쇼핑", "숙소": "숙소", "구경": "구경" };
function trKind(x) {
  if (x.kind) return x.kind;
  var w = (x.icon || "") + (x.name || "") + " " + (x.alt || "") + " " + (x.t || "");
  return /🏨|숙소|호텔|펜션|리조트/.test(w) ? "숙소" : /아침|점심|저녁|식당|밥|맛집|국수|국밥|순두부|오리|고기|🍽|🍜|🍚|🍲|🥘|🍱|🍝|🍔|🍳|🦆/.test(w) ? "식사" :
    /카페|베이커리|빵|디저트|간식|☕|🥧|🍰|🍦/.test(w) ? "카페·간식" : /출발|도착|이동|휴게소|🚗|🚄|✈/.test(w) && !/📚/.test(w) ? "이동" :
    /북토크|공연|행사|사인회|🎤|🎪/.test(w) ? "행사" : /쇼핑|시장|아울렛|🛍/.test(w) ? "쇼핑" : /키즈|체험|놀이|🧒/.test(w) ? "체험·아이" : /구경|전시|공원|박물관|📚|🌿|👀/.test(w) ? "구경" : "기타";
}
function trCheck(day) {   // 하루 점검: 시간 겹침 · 점심/저녁 빈 곳 · 기간 한정이 지난 날
  var out = [], I = (day.items || []).filter(function (x) { return !x.alt; }), y = day.d.slice(0, 4);
  var st = function (x) { return trMins(x); }, en = function (x) { var m = /~(\d{1,2}):(\d{2})/.exec(x.t || ""); return m ? +m[1] * 60 + +m[2] : -1; };
  var T = I.filter(function (x) { return st(x) >= 0; });
  for (var i = 1; i < T.length; i++) if (en(T[i - 1]) > st(T[i])) out.push("⚠️ '" + T[i - 1].name + "'과 '" + T[i].name + "' 시간이 겹쳐요");
  var has = function (a, b, w) { return T.some(function (x) { return trKind(x) === "식사" && (w.test(x.name || "") || (st(x) >= a && st(x) <= b)); }); };   // 늦은 점심(15시)·늦은 저녁(20:30)도 식사로
  if (T.length >= 2) {
    var first = st(T[0]), last = Math.max(st(T[T.length - 1]), en(T[T.length - 1]));
    if (first <= 11 * 60 && last >= 14 * 60 && !has(630, 960, /점심/)) out.push("🍽️ 점심 먹을 곳이 일정에 없어요 (유형 '식사', 10:30~16시)");
    if (last >= 19 * 60 && !has(990, 1350, /저녁/)) out.push("🍽️ 저녁 먹을 곳이 일정에 없어요 (유형 '식사', 16:30~22:30)");
  }
  I.forEach(function (x) { var L = x.limit && trMDof(x.limit.replace(/^~\s*/, ""), y); if (L && L < day.d && /~|마지막|까지/.test(x.limit)) out.push("⏰ '" + x.name + "'은 " + x.limit + " — 이 날은 기간이 지나요"); });
  return out;
}
function trShareText(day) {
  var L = day.lodge, out = [TRIP.emoji + " " + TRIP.title + " · " + trMD(day.d) + (day.title ? " " + day.title : "")];
  (day.items || []).forEach(function (x, n) { out.push((x.t ? x.t + " " : "· ") + (x.icon ? x.icon + " " : "") + x.name + (x.addr ? " (" + x.addr + ")" : "") + (trMv(day.items, n) ? " ← 🚗" + x.move : "")); });
  if (L && L.name) out.push("🏨 " + L.name + (L.addr ? " (" + L.addr + ")" : "") + (L.checkin ? " 체크인 " + L.checkin : ""));
  return out.join("\n");
}
function trIcs() {   // 시간 있는 일정 → 캘린더 파일(.ics). 휴대폰에서 열면 캘린더에 넣기가 떠요
  var p = function (n) { return ("0" + n).slice(-2); }, z = function (v) { return String(v).replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n"); }, L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//family//trip//KO"];
  TRIP.days.forEach(function (d) { (d.items || []).forEach(function (x, i) {
    var s = trMins(x); if (s < 0 || x.alt) return;
    var m = /~(\d{1,2}):(\d{2})/.exec(x.t), e = m ? +m[1] * 60 + +m[2] : s + 60, dd = d.d.replace(/-/g, "");
    L.push("BEGIN:VEVENT", "UID:" + TRIP.id + "-" + d.d + "-" + i + "@family-trip", "DTSTAMP:" + dd + "T000000", "DTSTART;TZID=Asia/Seoul:" + dd + "T" + p(Math.floor(s / 60)) + p(s % 60) + "00",
      "DTEND;TZID=Asia/Seoul:" + dd + "T" + p(Math.floor(e / 60)) + p(e % 60) + "00", "SUMMARY:" + z((x.icon ? x.icon + " " : "") + x.name), x.addr ? "LOCATION:" + z(x.addr) : "", x.memo ? "DESCRIPTION:" + z(x.memo) : "", "END:VEVENT");
  }); });
  return L.filter(String).concat(["END:VCALENDAR"]).join("\r\n");
}
var TR_PS = [[function (w) { return w[2] <= 2; }, ["핫팩", "장갑·목도리", "아이 내복"]], [function (w) { return w[3] >= 50; }, ["우산", "아이 우비·장화"]], [function (w) { return w[1] >= 27; }, ["선크림", "모자", "물통"]]];
function trPackSug(t, list) {   // 날씨 보고 짐 추천 (예보가 있는 날만 · 이미 있는 건 빼고)
  var have = list.map(function (x) { return x.text; }), want = [];
  t.days.forEach(function (d) { var c = trWxCity(d), w = c && TR_WX[c] && TR_WX[c][d.d]; if (c && !TR_WX[c]) trWxLoad(c);
    if (w) TR_PS.forEach(function (r) { if (r[0](w)) r[1].forEach(function (x) { if (have.indexOf(x) < 0 && want.indexOf(x) < 0) want.push(x); }); }); });
  return want.length ? "<div class='tr-cat'>☁️ 날씨 보고 추천 — 누르면 넣어요</div><div class='tr-sug'>" + want.map(function (x) { return "<button data-e='psug' data-v='" + trQ(x) + "'>＋ " + esc(x) + "</button>"; }).join("") + "</div>" : "";
}
function trGoodPast() {   // 지난 여행에서 👍 한 곳 (이 여행 후보에 없는 것)
  var have = (TRIP.cands || []).map(function (c) { return c.name; }), out = [];
  TRIPS.forEach(function (t) { if (t === TRIP) return; (t.days || []).forEach(function (d) { (d.items || []).forEach(function (x) { if (x.rate === 1 && have.indexOf(x.name) < 0) { have.push(x.name); out.push(x); } }); }); });
  return out;
}
function trRenderPlan() {
  var T = TRIP, today = ymd(new Date()), day = trDay(), h = trHead();
  TRIP_D = day.d;
  h += "<div class='tr-days'>";
  T.days.forEach(function (dd) {
    h += "<button data-e='day' data-d='" + dd.d + "' class='" + (dd === day ? "on" : "") + (dd.d === today ? " today" : "") + "'>" + esc(dd.label) + "<small>" + "일월화수목금토".charAt(trDate(dd.d).getDay()) + "</small></button>";
  });
  h += "</div><div class='tr-wx' id='tr-wx'>" + trWxH(day) + "</div><div class='card'>";
  if (TR_EDIT) {
    var L = day.lodge || { name: (day.stay || "").replace(/\s*\((확정|미예약)\)/, "").replace(/미예약\s*/, ""), booked: /확정/.test(day.stay || "") };
    h += "<label class='tr-lb'>그날 제목<input id='tr-title' value='" + trQ(day.title) + "'></label><label class='tr-lb'>날씨 지역 <small>(비우면 첫 주소의 시·군)</small><input id='tr-city' value='" + trQ(day.city) + "' placeholder='예: 경주'></label>" +
      "<div class='now-h' style='margin-top:12px'>🏨 그날 숙소</div>" + TR_LG.map(function (f) { return "<label class='tr-lb'>" + f[1] + "<input id='lg-" + f[0] + "' value='" + trQ(L[f[0]]) + "' placeholder='" + trQ(f[2] || "") + "'></label>"; }).join("") +
      "<label class='pushchk'><input type='checkbox' id='lg-booked'" + (L.booked ? " checked" : "") + "><span>예약 확정</span></label>";
  } else h += "<div class='tr-hd'>" + esc(day.title || T.title) + "</div>" + (day.items.some(function (x) { return x.went; }) ? "<div class='tr-cd'>완료 " + day.items.filter(function (x) { return x.went; }).length + "/" + day.items.length + "</div>" : "") + (day.lodge && day.lodge.name ? trLodgeH(day.lodge) : day.stay ? "<div class='tr-stay" + (/미예약/.test(day.stay) ? " no" : "") + "'>🏨 " + esc(day.stay) + "</div>" : "");
  if (!TR_EDIT) h += trNearH(day);
  h += "<div class='aw-b'><button data-e='mode' class='" + (TR_EDIT ? "on" : "") + "'>" + (TR_EDIT ? "✓ 고치기 끝" : "✏️ 일정 더하기 · 빼기 · 고치기") + "</button></div>" +
    (TR_EDIT ? "" : "<div class='tr-tools'><button data-e='share'>📤 이 날 일정 보내기</button><button data-e='ics'>📅 캘린더에 넣기</button></div>" + (trStatus(T).k === "during" ? "<div class='tr-auto'><button class='tr-add' style='margin:0 0 6px' data-e='artog' aria-pressed='" + AR_ON + "'>📍 도착 시간 자동 기록 " + (AR_ON ? "켜짐 · 끄기" : "켜기") + "</button>" + esc(AR_ON && AR_MSG || "장소에 도착하면 이 앱을 20초쯤 열어 두세요. 화면이 꺼져 있으면 기록하지 못해요. 내 위치는 보내지 않고 도착 시각만 남겨요") + "</div>" : "")) + "<div class='msg' id='tr-msg'></div></div>";
  if (!TR_EDIT) { var wn = trCheck(day); if (wn.length) h += "<div class='tr-warn'>" + wn.map(esc).join("<br>") + "</div>"; }
  var endM = function (it) { var m = /~(\d{1,2}):(\d{2})/.exec(it.t || ""); return m ? +m[1] * 60 + +m[2] : trMins(it) + 30; };
  var nowM = new Date().getHours() * 60 + new Date().getMinutes(), nextI = -1, nowI = false, isToday = day.d === today && !TR_EDIT;
  if (isToday) for (var k = 0; k < day.items.length; k++) { var it0 = day.items[k], mm = trMins(it0); if (!it0.alt && !it0.went && mm >= 0 && endM(it0) >= nowM) { nextI = k; nowI = mm <= nowM; break; } }
  var I = day.items, home = I[1] && trMv(I, 1) && /출발/.test(I[0].name || "") && trMins(I[1]) >= 0 && trMoveM(I[1].move) ? trHM(trMins(I[1]) - trMoveM(I[1].move)) : "";   // 집 출발 시각 거꾸로 계산
  h += "<div class='card'>";
  I.forEach(function (it, n) {
    if (TR_FORM && TR_FORM.i === n) { h += trFormH(it, n); return; }
    if (it.move && n > 0) h += trMoveH(I, n);
    h += trItem(it, (it.alt ? " alt" : "") + (n === nextI ? " next" + (nowI ? " cur" : "") : "") + (isToday && nextI >= 0 && n < nextI && trMins(it) >= 0 && !it.alt ? " past" : "") + (it.went && !TR_EDIT ? " fin" : ""), n, n === 0 ? home : "", n === I.length - 1);
    if (TR_TM === n && !TR_EDIT) h += trTimeH(it, n);
  });
  if (!I.length && !TR_EDIT && !TR_PL && !TR_FORM) h += "<div class='none'>일정이 없어요 · 아래 ＋ 여행지 넣기로 넣어 보세요</div>";
  h += TR_EDIT ? (TR_FORM && TR_FORM.i < 0 ? trFormH({}, -1) : "<button class='tr-add' data-e='add'>＋ 이 날 일정 더하기</button>") : trPlaceH();
  h += "</div>";
  if (day.d <= today && !TR_EDIT) h += "<div class='card tr-diary'><div class='tr-sh'><b>📔 그날 기록</b><span>나중에 다시 볼 한 줄</span></div><textarea id='tr-diary' rows='3' maxlength='600' placeholder='예: 아이가 바다에서 제일 신나 했어요'>" + esc(day.diary || "") + "</textarea><div class='aw-b'><button data-e='diary' class='on'>기록 저장</button></div></div>";
  $("tr").innerHTML = h;
}
function trKeepHead() {   // 고치기 모드의 그날 제목 · 날씨 지역 · 숙소 칸 → 데이터
  var d = trDay(); if (!$("tr-title")) return;
  d.title = $("tr-title").value.trim();
  var c = $("tr-city").value.trim(); if (c) d.city = c; else delete d.city;
  var L = {}; TR_LG.forEach(function (f) { var v = $("lg-" + f[0]).value.trim(); if (v) L[f[0]] = v; });
  if (L.name) { L.booked = $("lg-booked").checked; d.lodge = L; } else delete d.lodge;
  d.stay = "";   // 예전 숙소 글자는 숙소 칸으로 옮겨졌어요
}
/* ----- 후보: 추천받고 → 일정에 넣거나 → 빼기 (제외 사유 남김) ----- */
var TR_CICO = { "식당": "🍽️", "카페·간식": "☕", "쇼핑": "🛍️", "아이": "🧒", "식물·가게": "🪴", "숙소": "🏨", "구경": "👀", "기타": "📌" };
function trCand(id) { return (TRIP.cands || []).filter(function (c) { return c.id === id; })[0]; }
function trCandForm(c) {
  var h = "<div class='tr-form'><div class='now-h'>" + (c.id ? "✏️ 후보 고치기" : "＋ 후보 더하기") + "</div><label>분류<select id='cf-cat'>" +
    TR_CATS.map(function (x) { return "<option" + (x === (c.cat || TR_CAT || "식당") ? " selected" : "") + ">" + x + "</option>"; }).join("") + "</select></label>";
  TR_CF_F.forEach(function (f) { h += "<label>" + f[1] + "<input data-c='" + f[0] + "' value='" + trQ(f[0] === "tags" ? (c.tags || []).join(", ") : c[f[0]]) + "' placeholder='" + trQ(f[2]) + "'></label>"; });
  h += "<div class='aw-b'><button data-e='ccancel'>취소</button><button data-e='csave' class='on'>저장</button></div>";
  if (c.id) h += "<div class='aw-b'><button data-e='cdel' data-id='" + c.id + "' class='" + (TR_DEL === "c:" + c.id ? "really" : "") + "'>" + (TR_DEL === "c:" + c.id ? "한 번 더 누르면 후보 삭제" : "🗑 후보 지우기") + "</button></div>";
  return h + "</div>";
}
function trCandH(c) {
  var f = TR_CF && TR_CF.id === c.id ? TR_CF.m : "", st = c.status || "cand", dl = "";
  if (f === "edit") return trCandForm(c);
  TRIP.days.forEach(function (x) { if (x.d === c.day) dl = x.label; });
  var h = "<div class='tr-cc'><div class='tr-nm'><span class='tr-tag'>" + esc(c.cat || "기타") + "</span>" + esc(c.name) + "</div>" +
    (c.want && st === "cand" ? "<div class='tr-sub'>✨ " + esc(trMD(c.want)) + " 추천</div>" : "") + (c.why ? "<div class='tr-why'>💡 " + esc(c.why) + "</div>" : "") + (c.limit ? "<span class='tr-lim'>⏰ " + esc(c.limit) + "</span>" : "") + trInfo(c) + trTags(c.tags);
  if (st === "in") h += "<div class='tr-st'>✅ " + esc(dl || c.day || "") + (c.t ? " " + esc(c.t) : "") + " 일정에 있어요</div>";
  if (st === "out") h += "<div class='tr-st out'>❌ 제외" + (c.outWhy ? " · " + esc(c.outWhy) : "") + "</div>";
  if (f === "put") h += "<div class='tr-form'><label>어느 날<select id='cf-day'>" + TRIP.days.map(function (x) { return "<option value='" + x.d + "'" + (x.d === (TR_CF.d || c.want || TRIP_D) ? " selected" : "") + ">" + esc(x.label + " " + (x.title || "")) + "</option>"; }).join("") + "</select></label>" +
    "<label>시간<input id='cf-t' placeholder='예: 12:00~13:00 (비우면 맨 끝)'></label><div class='aw-b'><button data-e='ccancel'>취소</button><button data-e='cputsave' class='on'>일정에 넣기</button></div></div>";
  else if (f === "out") h += "<div class='tr-form'><label>제외 사유<input id='cf-why' placeholder='예: 노키즈존 · 너무 멀어요'></label><div class='aw-b'><button data-e='ccancel'>취소</button><button data-e='coutsave' class='on'>빼기</button></div></div>";
  else h += "<div class='tr-ed'>" + (st === "cand" ? "<button data-e='cput' data-id='" + c.id + "' class='pri'>📅 일정에 넣기</button><button data-e='cout' data-id='" + c.id + "'>❌ 빼기</button>" : "") +
    (st === "out" ? "<button data-e='cback' data-id='" + c.id + "'>↩ 후보로</button>" : "") + "<button data-e='cedit' data-id='" + c.id + "'>✏️ 고치기</button></div>";
  return h + "</div>";
}
var TR_AC = [["식당", "🍽️", "밥집·맛집"], ["카페·간식", "☕", "카페·빵·디저트"], ["쇼핑", "🛍️", "소품·시장·아울렛"], ["식물·가게", "🪴", "식물·꽃·화원"], ["아이", "🧒", "키즈카페·체험"], ["구경", "👀", "명소·산책·전시"]];
var TR_AO = ["아이 메뉴·아기의자", "유모차 가능", "주차 가능", "비 오는 날", "숙소 근처", "현지인 맛집"];
function trAskH() {   // ✨ 추천 받기: 날짜 → 한 종목 → 몇 곳 → (조건) 고르면 맥 스튜디오가 웹 검색 + 인스타 계정 조회로 찾아 ⭐ 후보로 보내 줘요
  var A = TR_ASKS.filter(function (a) { return a.trip === TRIP.id; }).slice(-3).reverse(), q = TR_AQ;
  var h = "<div class='card tr-ask'><div class='tr-sh'><b>✨ 추천 받기</b><span>한 종목씩 여러 곳</span></div>";
  A.forEach(function (a) {
    var st = a.error ? "<em class='bad'>못 찾음</em>" : a.done ? "<em class='ok'>" + a.n + "곳 도착</em>" : "<em class='wait'>찾는 중</em>";
    h += "<div class='tr-aq'>" + st + "<span>" + esc(trMD(a.day) + " · " + a.area + " · " + a.cats.join(", ") + (a.count ? " " + a.count + "곳" : "")) +
      (a.error ? "<small>" + esc(a.error) + "</small>" : a.done ? "" : "<small>맥 스튜디오가 켜져 있으면 10~20분</small>") + "</span></div>";
  });
  if (!q) return h + "<button class='tr-cta' data-e='ask'>✨ 추천 받을 종목 고르기</button><div class='msg' id='tr-msg'></div></div>";
  var pk = function (e, v, on, inner) { return "<button data-e='" + e + "' data-v='" + trQ(v) + "' aria-pressed='" + on + "' class='tr-pk" + (on ? " on" : "") + "'>" + inner + "</button>"; };
  var c = TR_AC.filter(function (x) { return x[0] === q.cat; })[0];
  h += "<div class='tr-stp'>1. 어느 날</div><div class='tr-row'>" + TRIP.days.map(function (x) { return pk("aqday", x.d, q.day === x.d, esc(x.label) + "<small>" + "일월화수목금토".charAt(trDate(x.d).getDay()) + "</small>"); }).join("") + "</div>" +
    "<label class='tr-stp'>2. 어디서<input id='aq-area' value='" + trQ(q.area) + "' placeholder='예: 강릉 · 경주 황리단길'></label>" +
    "<div class='tr-stp'>3. 무엇을 <small>한 가지만</small></div><div class='tr-grid'>" + TR_AC.map(function (x) { return pk("aqcat", x[0], q.cat === x[0], "<b>" + x[1] + "</b>" + x[0] + "<small>" + x[2] + "</small>"); }).join("") + "</div>" +
    "<div class='tr-stp'>4. 몇 곳</div><div class='tr-row'>" + [5, 10, 15].map(function (n) { return pk("aqn", n, q.n === n, n + "곳"); }).join("") + "</div>" +
    "<div class='tr-stp'>5. 조건 <small>있으면</small></div><div class='tr-row wrap'>" + TR_AO.map(function (o) { return pk("aqo", o, q.o.indexOf(o) >= 0, esc(o)); }).join("") + "</div>" +
    "<input id='aq-note' maxlength='60' value='" + trQ(q.note) + "' placeholder='더 바라는 것 (예: 바다 보이는 곳)'>" +
    "<button class='tr-cta' data-e='asksend'" + (c ? "" : " disabled") + ">" + (c ? c[1] + " " + esc(trMD(q.day)) + " " + c[0] + " " + q.n + "곳 추천 받기" : "3번에서 종목을 골라 주세요") + "</button>" +
    "<button class='tr-more' data-e='askcancel' style='display:block;margin:4px auto 0;min-height:44px'>닫기</button><div class='msg' id='tr-msg'></div></div>";
  return h;
}
function trAqKeep() { if (TR_AQ && $("aq-area")) { TR_AQ.area = $("aq-area").value.trim(); TR_AQ.note = $("aq-note").value.trim(); } }
function trRenderCand() {
  var C = TRIP.cands = TRIP.cands || [], h = trHead(), cnt = {};
  C.forEach(function (c) { cnt[c.cat || "기타"] = (cnt[c.cat || "기타"] || 0) + 1; });
  if (C.length) h += "<div class='tr-chips'><button data-e='ccat' data-v='' class='" + (TR_CAT ? "" : "on") + "'>전체 " + C.length + "</button>" +
    TR_CATS.filter(function (x) { return cnt[x] || x === TR_CAT; }).map(function (x) { return "<button data-e='ccat' data-v='" + x + "' class='" + (TR_CAT === x ? "on" : "") + "'>" + TR_CICO[x] + " " + x + " " + (cnt[x] || 0) + "</button>"; }).join("") + "</div>";
  h += trAskH();
  var gp = trGoodPast(); if (gp.length) h += "<button class='tr-add' data-e='goodpast'>👍 지난 여행에서 또 가고 싶은 곳 " + gp.length + "곳 후보로 가져오기</button>";
  var L = C.filter(function (c) { return !TR_CAT || (c.cat || "기타") === TR_CAT; });
  [["cand", "⭐ 후보"], ["in", "✅ 일정에 넣음"], ["out", "❌ 제외"]].forEach(function (g) {
    var G = L.filter(function (c) { return (c.status || "cand") === g[0]; }), fold = g[0] === "out" && !TR_OUT;
    if (!G.length && g[0] !== "cand") return;
    h += "<div class='card'><div class='tr-sh'><b>" + g[1] + "</b><span>" + G.length + "</span>" + (g[0] === "out" ? "<button data-e='cfold'>" + (TR_OUT ? "접기" : "펼치기") + "</button>" : "") + "</div>";
    if (!fold) G.forEach(function (c) { h += trCandH(c); });
    if (g[0] === "cand") {
      if (!G.length) h += "<div class='none'>후보가 없어요 · 추천받은 곳을 모아 두세요</div>";
      h += TR_CF && !TR_CF.id ? trCandForm({}) : "<button class='tr-add' data-e='cnew'>＋ 후보 더하기</button>";
    }
    h += "</div>";
  });
  $("tr").innerHTML = h;
}
/* ----- 🪴 가 볼 곳: 여행과 따로 모아 둔 식물 가게·맛집·행사·이야기 (서버 속성 spots) ----- */
var SPOTS = [], SP_K = "가게", SP_A = "", SP_OPEN = false, SP_BUSY = 0;
var SP_ASKS = [], SP_FORM = false, SP_AREA = "";   // 🔎 근처 식물 가게·맛집 찾기: 남긴 요청들(kind 없으면 가게), 양식 열림, 적던 지역
function trSpotAskH() {
  var eat = SP_K === "맛집", h = "<div class='card tr-ask'><div class='tr-sh'><b>🔎 근처 " + (eat ? "맛집" : "식물 가게") + " 찾기</b></div>";
  SP_ASKS.filter(function (a) { return (a.kind || "가게") === SP_K; }).slice(-3).reverse().forEach(function (a) {
    h += "<div class='tr-aq'>" + (a.error ? "<em class='bad'>못 찾음</em>" : a.done ? "<em class='ok'>" + (a.n ? a.n + "곳 추가" : "새 곳 없음") + "</em>" : "<em class='wait'>찾는 중</em>") + "<span>" + esc(a.area) +
      (a.error ? "<small>" + esc(a.error) + "</small>" : a.done ? "" : "<small>맥이 켜져 있으면 10~20분</small>") + "</span></div>";
  });
  if (!SP_FORM) return h + "<button class='tr-cta' data-e='spfind'>🔎 찾을 지역 고르기</button></div>";
  return h + "<label class='tr-stp'>어디서<input id='sp-area' maxlength='30' value='" + trQ(SP_AREA) + "' placeholder='예: 부산 전포동 · 양산 물금'></label>" +
    "<button class='tr-add' data-e='spwhere'>📍 지금 있는 동네로 채우기</button><div class='tr-by-m' style='margin-top:8px'>동네 이름을 알아낼 때만 대략의 위치(1km 정도)를 우리 서버로 보내고, 저장하지 않아요</div>" +
    "<button class='tr-cta' data-e='spsend'>" + (eat ? "🍚 이 근처 맛집" : "🌿 이 근처 식물 가게") + " 찾아 줘</button><button class='tr-more' data-e='spclose' style='display:block;margin:4px auto 0;min-height:44px'>닫기</button><div class='msg' id='tr-msg'></div></div>";
}
function trSpotMsg(t) { var m = $("tr-msg"); if (m) { m.className = t ? "msg err" : "msg"; m.textContent = t; } }
var SP_Q = "", SP_MINE = false, SP_MAX = 30;   // 찾는 말, 🤤 내가 저장한 맛집만, 한 번에 보여 줄 수
var SP_XY = null, SP_NEAR = false, SP_MSG = "";   // 내 위치 [위도, 경도] — 이 휴대폰에서 거리 계산에만 쓰고 서버로 보내거나 저장하지 않음
function trSpotNew(s) { return !!s.ask && SP_ASKS.some(function (a) { return a.id === s.ask; }); }   // 요청이 남아 있는 3일 동안 새로 찾은 곳
function trSpotKm(s) {   // 직선거리(km), 모르면 null
  if (!SP_XY || !s.ll) return null;
  var r = Math.PI / 180, a = Math.pow(Math.sin((s.ll[0] - SP_XY[0]) * r / 2), 2) + Math.cos(SP_XY[0] * r) * Math.cos(s.ll[0] * r) * Math.pow(Math.sin((s.ll[1] - SP_XY[1]) * r / 2), 2);
  return 12742 * Math.asin(Math.sqrt(a));
}
function trSpotMap(s) {   // 카카오맵: 위치를 정확히 알면 그 자리, 아니면 검색
  return "https://map.kakao.com/link/" + (s.ll && !s.near ? "map/" + trQ(encodeURIComponent(s.name.replace(/[,\/\\]/g, " "))) + "," + (+s.ll[0]) + "," + (+s.ll[1]) : "search/" + trQ(encodeURIComponent(String(s.addr || s.q || s.name).replace(/[\/\\]/g, " "))));
}
function trSpotLocate() {
  var fail = function (m) { SP_NEAR = false; SP_MSG = m; if (TR_VIEW === "spots") trRender(); };
  if (!navigator.geolocation) { fail("이 휴대폰에서는 위치를 쓸 수 없어요"); return; }
  SP_MSG = "내 위치를 찾는 중…"; trRender();
  navigator.geolocation.getCurrentPosition(function (p) { SP_XY = [p.coords.latitude, p.coords.longitude]; SP_NEAR = true; SP_MSG = ""; if (TR_VIEW === "spots") trRender(); },
    function (e) { fail(e.code === 1 ? "위치를 허용해야 거리가 보여요. 아이폰 설정 → 개인정보 보호 및 보안 → 위치 서비스에서 Safari를 켜 주세요" : "내 위치를 찾지 못했어요. 잠시 뒤 다시 눌러 주세요"); },
    { timeout: 15000, maximumAge: 60000 });
}
function trSpotPast(s) { var m = /~\s*(\d{4}-\d{2}-\d{2})\s*$/.exec(s.limit || ""); return !!m && m[1] < ymd(new Date()); }   // '~날짜'로 끝나는 기한만 (개업일 같은 건 기한이 아님)
function trSpotBy(n) {   // 후기를 올린 사람 수(같은 사람은 한 번) → 인기도
  n = +n || 0;
  return n >= 5 ? (n >= 10 ? "🔥 " : "👍 ") + (n >= 20 ? 20 : n >= 10 ? 10 : 5) + "+명 포스팅" : n > 0 ? n + "명 포스팅" : "";
}
function trSpotH(s) {
  var km = trSpotKm(s);
  var b = function (st, lab, c) { return "<button data-e='spst' data-id='" + trQ(s.id) + "' data-v='" + st + "'" + (c || "") + ">" + lab + "</button>"; };
  return "<div class='tr-cc'><div class='tr-nm'>" + (s.area ? "<span class='tr-tag'>" + esc(s.area) + "</span>" : "") + (s.top && SP_NEAR ? "⭐ " : "") + (trSpotNew(s) ? "✨ " : "") + (s.mine && !SP_MINE ? "🤤 " : "") + esc(s.name) + (s.food ? " <span class='tr-tag'>" + esc(s.food) + "</span>" : "") + (trSpotBy(s.by) ? " <span class='tr-tag'>" + trSpotBy(s.by) + "</span>" : "") + "</div>" +
    (s.kind !== "이야기" ? "<a class='tr-km' href='" + trSpotMap(s) + "' target='_blank'>" + (km === null ? "" : "<b>" + (s.near ? "약 " : "") + (km < 1 ? Math.round(km * 100) * 10 + "m" : km.toFixed(km < 10 ? 1 : 0) + "km") + "</b> ") + "<span>" + esc(s.addr || s.q || "카카오맵으로 보기") + " ›</span></a>" : "") +
    (s.why ? "<div class='tr-why'>💡 " + esc(s.why) + "</div>" : "") + (s.angle ? "<div class='tr-why'>🎬 " + esc(s.angle) + "</div>" : "") +
    (s.review ? "<div class='tr-why'>🗣️ " + esc(s.review) + "</div>" : "") +
    (s.limit ? "<span class='tr-lim" + (trSpotPast(s) ? " old" : "") + "'>⏰ " + (trSpotPast(s) ? "지남 · " : "") + esc(s.limit) + "</span>" : "") + trInfo(s, true) + trTags(s.tags) +
    (s.check ? "<div class='tr-chk'>❗ 확인할 점: " + esc(s.check) + "</div>" : "") +
    "<div class='tr-ed'>" + (s.st ? b("", "↩ 되돌리기") : b("went", "✅ 다녀왔어요") + b("out", "❌ 빼기")) + (s.mine && s.src ? "<a href='" + trUrl(s.src) + "' target='_blank'>🔗 " + (/instagram\.com/.test(s.src) ? "인스타 글" : "출처") + "</a>" : "") + "</div></div>";
}
function trRenderSpots() {
  if ($("sp-area")) SP_AREA = $("sp-area").value;
  var K = SPOTS.filter(function (s) { return s.kind === SP_K && (SP_K !== "맛집" || !SP_MINE || s.mine) && (!SP_Q || [s.name, s.food, s.addr, s.why, s.area].join(" ").replace(/\s/g, "").toLowerCase().indexOf(SP_Q.replace(/\s/g, "").toLowerCase()) >= 0); }), L = K.filter(function (s) { return !SP_A || SP_K === "이야기" || s.area === SP_A; }), h;
  var live = L.filter(function (s) { return !s.st; }), top = live.filter(function (s) { return s.top && !trSpotPast(s); }).sort(function (a, b) { return a.top - b.top; });
  var rest = live.filter(function (s) { return top.indexOf(s) < 0; }), sec = function (t, l, btn) { return "<div class='card'><div class='tr-sh'><b>" + t + "</b><span>" + l.length + "</span>" + (btn || "") + "</div>"; };
  var fresh = rest.filter(trSpotNew);
  var near = SP_NEAR && SP_K !== "이야기";
  if (!near) rest = rest.filter(function (s) { return fresh.indexOf(s) < 0; });
  if (near) {   // 가까운 순: 추천도 한 목록에 섞고(⭐), 위치를 모르는 곳은 뒤로
    top = []; rest = live.slice().sort(function (a, b) { var x = trSpotKm(a), y = trSpotKm(b); return (x === null ? 1e6 : x) - (y === null ? 1e6 : y); });
  }
  rest = rest.filter(function (s) { return !trSpotPast(s); }).concat(rest.filter(trSpotPast));
  if (!document.querySelector("[data-tab=trip].off")) $("ttl").textContent = "가 볼 곳";
  h = trTop() + "<div class='seg tr-seg'>" + ["가게", "맛집", "행사", "이야기"].map(function (k) {
    return "<button data-e='spk' data-v='" + k + "' class='" + (SP_K === k ? "on" : "") + "'>" + (k === "가게" ? "식물" : k) + " <small>" + SPOTS.filter(function (s) { return s.kind === k; }).length + "</small></button>"; }).join("") + "</div>";
  if (SP_K === "맛집") h += "<div class='seg tr-seg'><button data-e='spmine' data-v='' class='" + (SP_MINE ? "" : "on") + "'>맛집 모두</button><button data-e='spmine' data-v='1' class='" + (SP_MINE ? "on" : "") + "'>🤤 내가 저장한 곳</button></div>";
  if (SP_K === "맛집" || SP_K === "가게") h += "<div class='shop-add tr-pa tr-q'><input id='ps-q' type='search' maxlength='20' value='" + trQ(SP_Q) + "' placeholder='이름·음식·동네 (예: 라멘)' aria-label='가 볼 곳에서 찾기'><button data-e='spq'>찾기</button>" + (SP_Q ? "<button data-e='spq' data-v='x'>지우기</button>" : "") + "</div>";
  if (SP_K !== "이야기") h += "<div class='tr-chips'>" + ["", "부산", "김해", "경남", "서울"].concat(K.map(function (s) { return s.area; }).filter(function (a, i, l) { return a && !/^(부산|김해|경남|서울)$/.test(a) && l.indexOf(a) === i; })).filter(function (a) { return !a || a === SP_A || K.some(function (s) { return s.area === a; }); }).map(function (a) {
    return "<button data-e='spa' data-v='" + a + "' class='" + (SP_A === a ? "on" : "") + "'>" + (a || "전체") + " " + K.filter(function (s) { return !a || s.area === a; }).length + "</button>"; }).join("") + "</div>";
  if (SP_K !== "이야기") h += "<div class='tr-chips tr-by'><button data-e='sprec' class='" + (near ? "" : "on") + "'>" + (SP_MINE ? "저장한 순" : "추천순") + "</button><button data-e='spnear' class='" + (near ? "on" : "") + "'>📍 내 위치에서 가까운 순</button></div>" +
    (SP_MSG || near ? "<div class='tr-by-m'>" + esc(SP_MSG || "직선거리예요 · 다시 누르면 위치를 새로 찾아요") + "</div>" : "");
  if (SP_K === "가게" || (SP_K === "맛집" && !SP_MINE)) h += trSpotAskH();
  if (!near && fresh.length) h += sec("✨ 새로 찾은 곳", fresh) + fresh.map(trSpotH).join("") + "</div>";
  if (top.length) h += sec("⭐ 먼저 추천", top) + top.map(trSpotH).join("") + "</div>";
  if (rest.length || !(top.length || fresh.length)) h += sec(near ? "가까운 순" : SP_K === "가게" ? "식물 가게" : SP_K, rest) + (rest.slice(0, SP_MAX).map(trSpotH).join("") || "<div class='none'>" + (SP_Q ? "'" + esc(SP_Q) + "'에 맞는 곳이 없어요" : "남은 곳이 없어요") + "</div>") +
    (rest.length > SP_MAX ? "<button class='tr-add' data-e='spmore'>＋ " + Math.min(30, rest.length - SP_MAX) + "곳 더 보기 (" + (rest.length - SP_MAX) + "곳 남음)</button>" : "") + "</div>";
  var done = L.filter(function (s) { return s.st === "went"; }), out = L.filter(function (s) { return s.st === "out"; });
  if (done.length || out.length) {
    h += "<div class='card'><div class='tr-sh'><b>다녀온 곳 " + done.length + " · 뺀 곳 " + out.length + "</b><button data-e='spfold'>" + (SP_OPEN ? "접기" : "펼치기") + "</button></div>";
    if (SP_OPEN) h += done.map(function (s) { return "<div class='tr-st'>✅ 다녀왔어요</div>" + trSpotH(s); }).join("") + out.map(function (s) { return "<div class='tr-st out'>❌ 뺐어요</div>" + trSpotH(s); }).join("");
    h += "</div>";
  }
  $("tr").innerHTML = trOffH() + h;
}
/* ----- 누르기: #tr 안의 [data-e] 하나로 처리 ----- */
$("tr").onclick = function (ev) {
  var el = ev.target;
  while (el && el !== this && !el.getAttribute("data-e")) { if (el.tagName === "A") return; el = el.parentNode; }   // 링크(지도·전화·문자)는 그대로 열림
  if (!el || el === this) return;
  if (el.tagName === "A") return;
  var a = el.getAttribute("data-e"), i = +el.getAttribute("data-i"), s = el.getAttribute("data-s"), id = el.getAttribute("data-id");
  if (a !== "del" && a !== "tripdel" && a !== "cdel") TR_DEL = "";
  var tm0 = TR_TM; TR_TM = -1;   // 다른 걸 누르면 시간 칸은 닫힘
  if (a === "copy") { trCopy(s, el); return; }
  if (a === "resave") { el.disabled = true; el.textContent = "저장하는 중…"; TR_FAIL = false; trRender(); trSave("저장했어요", true); return; }
  if (a === "spots") { TR_VIEW = "spots"; TR_NEW = false; trRender(); window.scrollTo(0, 0); return; }
  if (a === "spq") { SP_Q = el.getAttribute("data-v") ? "" : $("ps-q").value.trim(); SP_A = ""; SP_MAX = 30; trRender(); return; }
  if (a === "spmore") { SP_MAX += 30; trRender(); return; }
  if (a === "spmine") { SP_MINE = !!el.getAttribute("data-v"); SP_A = ""; SP_MAX = 30; trRender(); return; }
  if (a === "spk") { SP_K = el.getAttribute("data-v"); SP_A = SP_Q = ""; SP_MAX = 30; trRender(); return; }
  if (a === "spa") { SP_A = el.getAttribute("data-v"); SP_MAX = 30; trRender(); return; }
  if (a === "spfind" || a === "spclose") { SP_FORM = a === "spfind"; trRender(); return; }
  if (a === "spwhere") {
    var wl = el.textContent, wd = function (t) { el.disabled = false; el.textContent = wl; trSpotMsg(t); };
    if (!navigator.geolocation) { wd("이 휴대폰에서는 위치를 쓸 수 없어요. 직접 적어 주세요"); return; }
    el.disabled = true; el.textContent = "동네를 찾는 중…";
    navigator.geolocation.getCurrentPosition(function (p) {
      call("type=trip&where=" + p.coords.latitude.toFixed(2) + "," + p.coords.longitude.toFixed(2), function (r) {
        if (r && r.area && $("sp-area")) $("sp-area").value = r.area;
        wd(r && r.area ? "" : r && r.error ? r.error.replace(/^Error: /, "") : "동네를 찾지 못했어요. 직접 적어 주세요");
      });
    }, function () { wd("위치를 쓸 수 없어요. 지역을 직접 적어 주세요"); }, { timeout: 15000, maximumAge: 60000 });
    return;
  }
  if (a === "spsend") {
    var ar = $("sp-area").value.trim(); if (ar.length < 2) { trSpotMsg("지역을 적어 주세요"); return; }
    el.disabled = true; el.textContent = "요청하는 중…";
    call("type=trip&spotask=" + encodeURIComponent(ar) + "&kind=" + encodeURIComponent(SP_K), function (r) {
      if (!r || !r.spotasks) { el.disabled = false; el.textContent = "다시 요청하기"; trSpotMsg("요청하지 못했어요. 연결을 확인해 주세요"); return; }
      SP_ASKS = r.spotasks; SP_FORM = false; if (TR_VIEW === "spots") trRender();
    });
    return;
  }
  if (a === "sprec") { SP_NEAR = false; SP_MAX = 30; SP_MSG = ""; trRender(); return; }
  if (a === "spnear") { trSpotLocate(); return; }
  if (a === "spfold") { SP_OPEN = !SP_OPEN; trRender(); return; }
  if (a === "spst") {   // 목록 전체가 아니라 이 id 하나만 서버에서 바꿈
    var lab = el.textContent; el.disabled = true; el.textContent = "저장하는 중…"; SP_BUSY++;
    call("type=trip&spot=" + encodeURIComponent(id) + "&st=" + el.getAttribute("data-v"), function (r) {
      SP_BUSY--;
      if (!r || !r.spots) { el.disabled = false; el.textContent = "저장 못 했어요 · 다시 " + lab; return; }
      SPOTS = r.spots; if (TR_VIEW !== "trip" && !TR_NEW) trRender();
    });
    return;
  }
  if (a === "detail") { trDetail(trDay().items[i]); return; }
  // 목록
  if (a === "open") { TRIP = TRIPS.filter(function (x) { return x.id === id; })[0]; TR_VIEW = "trip"; TR_EDIT = false; TR_FORM = null; TR_CF = null; TR_PL = false; TR_INFO = false; TR_PE = "";
    var st = trStatus(TRIP), today = ymd(new Date()); TR_TAB = st.k === "before" ? "prep" : "plan";
    TRIP_D = today >= TRIP.start && today <= TRIP.end ? today : TRIP.days[0].d; TRIP_JUMP = true; trRender(); window.scrollTo(0, 0); return; }
  if (a === "back") { TR_VIEW = "list"; TRIP = null; TR_EDIT = false; TR_CF = null; trRender(); window.scrollTo(0, 0); return; }
  if (a === "past") { TR_PAST = !TR_PAST; trRender(); return; }
  if (a === "new") { TR_NEW = true; trRender(); return; }
  if (a === "newcancel") { TR_NEW = false; trRender(); return; }
  if (a === "newsave") {
    var ti = $("nt-title").value.trim(), sd = $("nt-start").value, ed = $("nt-end").value, m = $("tr-msg");
    if (!ti || !sd || !ed) { m.className = "msg err"; m.textContent = "이름과 날짜를 모두 적어 주세요"; return; }
    if (ed < sd) { m.className = "msg err"; m.textContent = "오는 날이 가는 날보다 빨라요"; return; }
    var prev = $("nt-pack") && $("nt-pack").checked ? TRIPS[TRIPS.length - 1] : null, nt = trNew(ti, $("nt-emoji").value.trim(), sd, ed, prev);
    TRIPS.push(nt); TR_NEW = false; TRIP = nt; TR_VIEW = "trip"; TR_TAB = "prep"; TRIP_D = nt.days[0].d; trRender(); trSave("새 여행을 만들었어요", true); window.scrollTo(0, 0); return;
  }
  if (a === "tab") { if (TR_EDIT) trKeepHead(); TR_TAB = el.getAttribute("data-v"); TR_EDIT = false; TR_FORM = null; TR_CF = null; TR_PL = false; TRIP_JUMP = true; trRender(); return; }
  // 준비
  var P = TRIP && TRIP.prep;
  if (a === "pedit") { TR_PE = TR_PE === s ? "" : s; trRender(); return; }
  if (a === "pchk") { P[s].forEach(function (x) { if (x.id === id) x.done = !x.done; }); trRender(); trSave(); return; }
  if (a === "psug") { P.pack = P.pack || []; P.pack.push({ id: trId(), cat: "날씨", text: el.getAttribute("data-v") }); trRender(); trSave("짐에 넣었어요"); return; }
  if (a === "lchk") { TRIP.days.forEach(function (x) { if (x.d === el.getAttribute("data-d") && x.lodge) x.lodge.booked = !x.lodge.booked; }); trRender(); trSave(); return; }
  if (a === "pdel") { P[s] = P[s].filter(function (x) { return x.id !== id; }); trRender(); trSave("뺐어요"); return; }
  if (a === "padd") {
    var tx = $("pa-" + s).value.trim(), it = { id: trId(), text: tx };
    if (s === "links") { var u = $("pu-links").value.trim(); if (!u) { $("pu-links").focus(); return; } it.url = u; if (!tx) it.text = u; }
    else if (!tx) { $("pa-" + s).focus(); return; }
    if (s === "pack") it.cat = $("pc-pack").value;
    if (s === "money") { it.amount = +$("pv-money").value.replace(/[^0-9]/g, "") || 0; it.cat = $("pc-money").value; }
    if (s === "contact") { it.to = $("pt-contact").value.trim(); it.msg = $("pm-contact").value.trim(); }
    P[s] = P[s] || []; P[s].push(it); trRender(); var nx = $("pa-" + s); if (nx) nx.focus(); trSave("넣었어요"); return;
  }
  if (a === "info") { TR_INFO = true; trRender(); return; }
  if (a === "infocancel") { TR_INFO = false; trRender(); return; }
  if (a === "infosave") {
    var t2 = $("ti-title").value.trim(), s2 = $("ti-start").value, e2 = $("ti-end").value;
    if (!t2 || !s2 || !e2 || e2 < s2) { $("tr-msg").className = "msg err"; $("tr-msg").textContent = "이름과 날짜를 확인해 주세요"; return; }
    TRIP.title = t2; TRIP.emoji = $("ti-emoji").value.trim() || "✈️"; TRIP.start = s2; TRIP.end = e2; TRIP.days = trDaysFor(s2, e2, TRIP.days);
    TR_INFO = false; trRender(); trSave("여행 정보를 고쳤어요", true); return;
  }
  if (a === "tripdel") {
    if (TR_DEL !== "trip") { TR_DEL = "trip"; trRender(); return; }
    var gone = TRIP.id; TRIPS = TRIPS.filter(function (x) { return x.id !== gone; }); TR_DEL = ""; TR_INFO = false; TR_VIEW = "list"; TRIP = null; trRender(); trSave("여행을 지웠어요", true); return;
  }
  // 후보
  var c = id && TRIP && trCand(id), C = TRIP && (TRIP.cands = TRIP.cands || []);
  if (a === "ask") { var d0 = trDay(); TR_AQ = { day: d0.d, area: trWxCity(d0), cat: "", n: 10, o: [], note: "" }; trRender(); return; }
  if (a === "askcancel") { TR_AQ = null; trRender(); return; }
  if (/^aq/.test(a)) {   // 고르기 버튼: 누를 때마다 바로 표시 (입력한 지역·메모는 지킴)
    trAqKeep(); var v = el.getAttribute("data-v");
    if (a === "aqday") { TR_AQ.day = v; var dd = TRIP.days.filter(function (x) { return x.d === v; })[0]; if (dd && trWxCity(dd)) TR_AQ.area = trWxCity(dd); }
    if (a === "aqcat") TR_AQ.cat = v;
    if (a === "aqn") TR_AQ.n = +v;
    if (a === "aqo") { var oi = TR_AQ.o.indexOf(v); if (oi < 0) TR_AQ.o.push(v); else TR_AQ.o.splice(oi, 1); }
    trRender(); return;
  }
  if (a === "asksend") {
    trAqKeep(); var Q = TR_AQ;
    if (!Q.cat || !Q.area) { $("tr-msg").className = "msg err"; $("tr-msg").textContent = !Q.cat ? "무엇을 추천받을지 골라 주세요" : "지역을 적어 주세요"; return; }
    el.disabled = true; el.textContent = "요청하는 중…";
    call("type=trip&ask=" + encodeURIComponent(JSON.stringify({ trip: TRIP.id, day: Q.day, area: Q.area, cats: [Q.cat], count: Q.n, note: Q.o.concat(Q.note ? [Q.note] : []).join(", ") })), function (r) {
      if (!r || r.error) { el.disabled = false; el.textContent = "다시 요청하기"; $("tr-msg").className = "msg err"; $("tr-msg").textContent = "요청하지 못했어요. " + (r && r.error ? r.error : "연결을 확인해 주세요"); return; }
      TR_ASKS = r.asks || TR_ASKS; TR_AQ = null; trRender(); $("tr-msg").className = "msg ok"; $("tr-msg").textContent = "요청했어요 · 찾으면 ⭐ 후보에 들어와요";
    });
    return;
  }
  if (a === "goodpast") {
    trGoodPast().forEach(function (x) { var c = { id: trId(), status: "cand", from: "지난 여행", cat: "기타", why: "지난 여행에서 👍" + (x.memo ? " · " + x.memo : "") };
      ["name", "addr", "hours", "tel", "ig", "src", "tags"].forEach(function (k) { if (x[k]) c[k] = x[k]; }); TRIP.cands.push(c); });
    trRender(); trSave("지난 여행 좋았던 곳을 후보로 가져왔어요", true); return;
  }
  if (a === "ccat") { TR_CAT = el.getAttribute("data-v"); TR_CF = null; trRender(); return; }
  if (a === "cfold") { TR_OUT = !TR_OUT; trRender(); return; }
  if (a === "cnew") { TR_CF = { id: "", m: "edit" }; trRender(); var c0 = $("tr").querySelector(".tr-form input"); if (c0) c0.focus(); return; }
  if (a === "cedit" || a === "cput" || a === "cout") { TR_CF = { id: id, m: a === "cedit" ? "edit" : a.slice(1), d: TR_PL ? TRIP_D : "" }; trRender(); return; }
  if (a === "place") { TR_PL = true; TR_FORM = null; TR_CF = null; trRender(); return; }
  if (a === "placeclose") { TR_PL = false; TR_CF = null; trRender(); return; }
  if (a === "ccancel") { TR_CF = null; trRender(); return; }
  if (a === "csave") {
    var cc = TR_CF.id ? trCand(TR_CF.id) : { id: trId(), status: "cand" }, cin = $("tr").querySelectorAll(".tr-form input[data-c]");
    for (var z = 0; z < cin.length; z++) { var cv = cin[z].value.trim(), ck = cin[z].getAttribute("data-c");
      if (ck === "ig") cv = cv.replace(/^@/, ""); if (ck === "tags") cv = cv ? cv.split(/[,，]/).map(function (x) { return x.trim(); }).filter(String) : "";
      if (cv && cv.length) cc[ck] = cv; else delete cc[ck]; }
    if (!cc.name) { $("tr-msg").className = "msg err"; $("tr-msg").textContent = "이름을 적어 주세요"; return; }
    cc.cat = $("cf-cat").value; if (!TR_CF.id) C.push(cc);
    TR_CF = null; trRender(); trSave("후보를 저장했어요", true); return;
  }
  if (a === "cdel") { if (TR_DEL !== "c:" + id) { TR_DEL = "c:" + id; trRender(); return; } TRIP.cands = C.filter(function (x) { return x.id !== id; }); TR_DEL = ""; TR_CF = null; trRender(); trSave("후보를 지웠어요", true); return; }
  if (a === "cputsave") {
    var pc = trCand(TR_CF.id), pd = $("cf-day").value, pt = $("cf-t").value.trim(), dy = TRIP.days.filter(function (x) { return x.d === pd; })[0], ni = { cid: pc.id, icon: TR_CICO[pc.cat] || "📌", kind: TR_C2K[pc.cat] || "기타" };
    ["name", "addr", "hours", "tel", "ig", "src", "tags", "limit"].forEach(function (k) { if (pc[k] && pc[k].length) ni[k] = pc[k]; });
    if (pt) ni.t = pt; if (pc.why) ni.memo = pc.why;
    trInsert(dy, ni); pc.status = "in"; pc.day = pd; if (pt) pc.t = pt; else delete pc.t;
    TR_CF = null; TR_PL = false; trRender(); trSave("일정 " + dy.label + "에 넣었어요", true); return;
  }
  if (a === "coutsave") { var oc = trCand(TR_CF.id), ow = $("cf-why").value.trim(); oc.status = "out"; if (ow) oc.outWhy = ow; else delete oc.outWhy; TR_CF = null; trRender(); trSave("뺐어요", true); return; }
  if (a === "cback") { c.status = "cand"; delete c.outWhy; delete c.day; delete c.t; trRender(); trSave("후보로 되돌렸어요", true); return; }
  // 일정
  var d = TRIP && trDay();
  if (a === "share") {
    var tx = trShareText(trDay());
    if (navigator.share) navigator.share({ text: tx }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(tx).then(function () { $("tr-msg").className = "msg ok"; $("tr-msg").textContent = "복사했어요 · 카톡에 붙여 넣으세요"; });
    return;
  }
  if (a === "ics") {
    var bl = new Blob([trIcs()], { type: "text/calendar" }), lk = document.createElement("a");
    lk.href = URL.createObjectURL(bl); lk.download = TRIP.title + ".ics"; document.body.appendChild(lk); lk.click(); setTimeout(function () { URL.revokeObjectURL(lk.href); lk.remove(); }, 1000);
    $("tr-msg").className = "msg ok"; $("tr-msg").textContent = "캘린더 파일을 열면 일정이 들어가요 (시간 있는 일정만)"; return;
  }
  if (a === "time") { TR_TM = tm0 === i ? -1 : i; trRender(); return; }
  if (a === "tmclose") { trRender(); return; }
  if (a === "tmnow") { TR_TM = tm0; var nw = new Date(); $("tm-a").value = ("0" + nw.getHours()).slice(-2) + ":" + ("0" + nw.getMinutes()).slice(-2); return; }
  if (a === "tmsave") {
    var D1 = trDay().items, x1 = D1[i], s1 = $("tm-s").value, e1 = $("tm-e").value, a1 = $("tm-a").value;
    if (e1 && (!s1 || e1 <= s1)) { TR_TM = tm0; $("tm-msg").textContent = s1 ? "끝 시간이 시작보다 빨라요" : "시작 시간을 넣어 주세요"; return; }
    if (s1) x1.t = s1 + (e1 ? "~" + e1 : ""); else if (trMins(x1) >= 0) delete x1.t;
    if (a1) x1.at = a1; else if (x1.at) x1.at = "";   // ''로 남겨야 자동 기록이 다시 채우지 않음
    var mv1 = trResort(D1, i); trRender(); trSave(mv1 ? "시간을 바꾸고 시간순 자리로 옮겼어요" : "시간을 저장했어요", true); return;
  }
  if (a === "artog") {
    AR_ON = !AR_ON; AR_MSG = ""; try { localStorage.setItem("tr_ar", AR_ON ? "1" : "0"); } catch (e) {}
    if (AR_ON) { if (navigator.geolocation) arStart(); else AR_MSG = "이 휴대폰에서는 위치를 쓸 수 없어요"; } else arStop();
    trRender(); return;
  }
  if (a === "went" || a === "rate") {
    var w = trDay().items[i]; if (a === "went") { w.went = !w.went; if (!w.went) delete w.rate; } else { var rv = +el.getAttribute("data-v"); if (w.rate === rv) delete w.rate; else w.rate = rv; }
    trRender(); trSave(); return;
  }
  if (a === "diary") { var dv = $("tr-diary").value.trim(), dd2 = trDay(); if (dv) dd2.diary = dv; else delete dd2.diary; trSave("기록했어요", true); return; }
  if (a === "day") { if (TR_EDIT) trKeepHead(); TRIP_D = el.getAttribute("data-d"); TRIP_JUMP = true; TR_FORM = null; TR_PL = false; TR_CF = null; trRender(); if (TRIP_D !== ymd(new Date())) window.scrollTo(0, 0); return; }
  if (a === "mode") { if (TR_EDIT) { trKeepHead(); TR_EDIT = false; TR_FORM = null; trRender(); trSave("고쳤어요", true); return; } TR_EDIT = true; trRender(); return; }
  trKeepHead();
  if (a === "edit") { TR_FORM = { i: i }; trRender(); return; }
  if (a === "add") { TR_FORM = { i: -1 }; TR_PL = false; TR_CF = null; trRender(); var f0 = $("tr").querySelector(".tr-form input"); if (f0) f0.focus(); return; }
  if (a === "cancel") { TR_FORM = null; trRender(); return; }
  if (a === "save") {
    var it2 = TR_FORM.i < 0 ? {} : d.items[TR_FORM.i], ins = $("tr").querySelectorAll(".tr-form input"), nm0 = it2.name;
    for (var k = 0; k < ins.length; k++) { var v = ins[k].value.trim(), key = ins[k].getAttribute("data-f"); if (key === "ig") v = v.replace(/^@/, "");
      if (key === "tags") v = v ? v.split(/[,，]/).map(function (x) { return x.trim(); }).filter(String) : "";
      if (key === "move" && v !== (it2.move || "")) delete it2.mp;
      if ((key === "addr" || key === "q") && v !== (it2[key] || "")) delete it2.ll;
      if (v && v.length) it2[key] = v; else delete it2[key]; }
    var ks = $("tr").querySelector(".tr-form select[data-f=kind]"); if (ks) it2.kind = ks.value;
    if (!it2.name) { $("tr-msg").className = "msg err"; $("tr-msg").textContent = "이름을 적어 주세요"; return; }
    d.items.forEach(function (x) { if (nm0 && x.mp === nm0) x.mp = it2.name; });
    if (TR_FORM.i < 0) trInsert(d, it2);
    TR_FORM = null; trRender(); trSave("저장했어요", true); return;
  }
  var back = trBack;
  if (a === "tocand") { back(d.items.splice(i, 1)[0]); TR_FORM = null; trRender(); trSave("후보로 옮겼어요 · [후보] 탭에 있어요", true); return; }
  if (a === "del") { var dk = TRIP_D + ":" + i; if (TR_DEL !== dk) { TR_DEL = dk; trRender(); return; } var gx = d.items.splice(i, 1)[0]; if (gx.cid && trCand(gx.cid)) back(gx); TR_DEL = ""; TR_FORM = null; trRender(); trSave("뺐어요", true); return; }
  if (a === "up" || a === "down") { var j = a === "up" ? i - 1 : i + 1; if (j < 0 || j >= d.items.length) return; 
    var row = function (n) { return $("tr").querySelector("[data-e=" + a + "][data-i='" + n + "']"); }, y0 = row(i).getBoundingClientRect().top, sw = trSwap(d.items, i, j);
    trRender(); var nb = row(j); window.scrollBy(0, nb.getBoundingClientRect().top - y0); nb.focus({ preventScroll: true });   // 옮긴 일정의 단추가 손가락 밑에 그대로 있게
    trSave(sw ? "순서와 시간을 바꿨어요. 예약 시간이 있으면 '고치기'에서 맞춰 주세요" : "순서를 바꿨어요"); return; }
};
$("tr").onkeydown = function (ev) {   // 준비 칸에서 엔터 = 넣기
  if (ev.keyCode === 13 && ev.target.id === "ps-q") { ev.preventDefault(); $("tr").querySelector("[data-e=spq]").click(); return; }
  if (ev.keyCode !== 13 || !ev.target.id || !/^p[auvt]-/.test(ev.target.id)) return;
  var s = ev.target.id.replace(/^p[auvt]-/, ""), b = $("tr").querySelector("[data-e=padd][data-s=" + s + "]"); if (b) { ev.preventDefault(); b.click(); }
};
function trLoad() {
  call("type=trip", function (d) {
    if (TR_DIRTY) return;   // 받아 오는 사이 고친 내용을 덮어쓰지 않게
    var cache = null; try { cache = JSON.parse(localStorage.getItem("tr_cache") || "null"); } catch (e) {}
    if (!d || d.error) {
      if (!cache) { $("tr").innerHTML = "<div class='card' id='tr-er'></div>"; retryBox("tr-er", "여행을 불러오지 못했어요", trLoad); return; }
      if (TRIPS) { TR_OFF = true; trRender(); return; }   // 이미 보고 있는 것 그대로 (고친 내용 지키기)
      d = { trips: cache }; TR_OFF = true;
    } else { TR_OFF = false; if (d.trips) try { localStorage.setItem("tr_cache", JSON.stringify(d.trips)); } catch (e) {} }
    var migrated = false;
    if (d.trips) TRIPS = d.trips;
    else if (d.legacy && d.legacy.days) { TRIPS = [trMigrate(d.legacy)]; migrated = true; }
    else if (d.days) { TRIPS = [trMigrate(d)]; migrated = true; }   // 예전 서버
    else TRIPS = [];
    arSync(); arStart();
    TR_ASKS = d.asks || [];
    if (d.spotasks) SP_ASKS = d.spotasks;
    if (d.spots && !SP_BUSY) { SPOTS = d.spots; try { localStorage.setItem("tr_spots", JSON.stringify(SPOTS)); } catch (e) {} }
    else if (TR_OFF && !SPOTS.length) try { SPOTS = JSON.parse(localStorage.getItem("tr_spots") || "[]"); } catch (e) {}
    var seen = [];   // 맥 스튜디오가 찾아 둔 추천 → 그 여행 후보에 넣고 저장한 뒤 서버에서 지움
    (d.found || []).forEach(function (f) {
      var t = TRIPS.filter(function (x) { return x.id === f.trip; })[0];
      if (t && !(t.cands = t.cands || []).some(function (c) { return c.id === f.cand.id; })) t.cands.push(f.cand);
      seen.push(f.cand.id);
    });
    if (seen.length) post({ type: "tripsave", trip: TRIPS }, function (r) { if (r && !r.error) call("type=trip&seen=" + encodeURIComponent(seen.join(",")), function () {}); });
    if (TR_VIEW === "trip" && TRIP) TRIP = TRIPS.filter(function (x) { return x.id === TRIP.id; })[0] || null;
    if (!TRIP && TR_VIEW !== "spots") {   // 지금 여행 중인 여행이 있으면 바로 그 일정으로
      var on = TRIPS.filter(function (t) { return trStatus(t).k === "during"; })[0];
      if (on) { TRIP = on; TR_VIEW = "trip"; TR_TAB = "plan"; TRIP_D = ymd(new Date()); } else TR_VIEW = "list";
    }
    trRender();
    if (migrated) trSave("여행 묶음으로 옮겼어요", true);
  });
}
if (API && TOKEN) {
  $("tb-trip").style.display = "";
  trLoad();
  setInterval(function () {   // 1분마다: 가족이 고친 내용 받아 오기 (고치는 중·입력 중이면 건너뜀)
    if (!TRIPS || TR_EDIT || TR_TM >= 0 || TR_FORM || TR_CF || TR_PL || TR_AQ || TR_NEW || TR_INFO || TR_DIRTY || SP_BUSY || SP_FORM || (document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) return;
    if (document.querySelector("[data-tab=trip].off")) return;
    trLoad();
  }, 60000);
}

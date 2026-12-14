/* 공지 보내기 앱의 알림 담당 (아침 8시 알림). 화면 캐시는 하지 않음.
 * 서버는 내용 없는 푸시만 보냄 → 여기서 오늘 공지·일정·준비물을 받아 알림으로 띄움 */
self.addEventListener("install", function () { self.skipWaiting(); });
self.addEventListener("activate", function (e) { e.waitUntil(self.clients.claim()); });
function cfg() { return caches.open("hd-cfg").then(function (c) { return c.match("cfg"); }).then(function (r) { return r ? r.json() : null; }); }
self.addEventListener("push", function (e) {
  e.waitUntil(cfg().then(function (c) {
    if (!c) throw new Error("no cfg");
    return fetch(c.api + "?type=pushmsg&token=" + encodeURIComponent(c.token) + "&callback=m&t=" + Date.now()).then(function (r) { return r.text(); })
      .then(function (t) { return JSON.parse(t.slice(t.indexOf("(") + 1, t.lastIndexOf(")"))); });
  }).catch(function () { return { title: "우리집 아침 알림", body: "오늘 공지와 일정을 확인해 주세요" }; }).then(function (m) {
    return self.registration.showNotification(m.title || "우리집 아침 알림", { body: m.body || "", icon: "notice-icon.png", badge: "notice-icon.png", tag: "morning", data: { url: m.url || "" } });
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var u = (e.notification.data && e.notification.data.url) || "";   // 예: notice.html#tab=jian (테니스 알림)
  e.waitUntil(self.clients.matchAll({ type: "window" }).then(function (l) {
    for (var i = 0; i < l.length; i++) if (l[i].url.indexOf("notice.html") > -1) { if (u) l[i].postMessage({ tab: u.split("tab=")[1] }); return l[i].focus(); }
    return self.clients.openWindow(u || "notice.html");
  }));
});

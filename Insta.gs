/* 인스타 '오늘 반응할 글' — 맥의 콘텐츠 스튜디오가 매일 아침 보내 주고, 공지 보내기 화면에서 열어 봐요.
 * 스튜디오 → doPost {token, picks}   (picks: [{handle, url, at, comments, likes, caption}] 최대 5개)
 * 공지 화면 → ?type=insta (목록) · ?type=insta&done=주소 ('했어요')
 * 좋아요·댓글은 사람이 직접 해요. 여기는 목록만 보관해요. */
function doPost(e) {
  var b = {};
  try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) {}
  if (b.token !== TOKEN) return ContentService.createTextOutput(JSON.stringify({ error: 'unauthorized' })).setMimeType(ContentService.MimeType.JSON);
  var picks = (b.picks || []).slice(0, 5).map(function (x) {
    return { handle: String(x.handle || '').slice(0, 30), url: String(x.url || '').slice(0, 200), at: String(x.at || '').slice(0, 10),
      comments: +x.comments || 0, likes: x.likes == null ? null : +x.likes, caption: String(x.caption || '').slice(0, 80) };
  }).filter(function (x) { return /^https:\/\/www\.instagram\.com\//.test(x.url); });
  var props = PropertiesService.getScriptProperties(), done = instaDoneList();
  props.setProperty('insta', JSON.stringify({ at: Date.now(), picks: picks }));
  props.deleteProperty('insta_done');   // 스튜디오가 받아 갔으니 비움
  return ContentService.createTextOutput(JSON.stringify({ ok: 1, done: done })).setMimeType(ContentService.MimeType.JSON);
}
function instaDoneList() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('insta_done') || '[]'); } catch (e) { return []; } }
function instaGet() {
  var d = {};
  try { d = JSON.parse(PropertiesService.getScriptProperties().getProperty('insta') || '{}'); } catch (e) {}
  var done = instaDoneList();
  return { at: d.at || 0, picks: (d.picks || []).filter(function (x) { return done.indexOf(x.url) < 0; }) };
}
function instaDone(url) {
  var done = instaDoneList();
  if (done.indexOf(url) < 0) done.push(String(url).slice(0, 200));
  PropertiesService.getScriptProperties().setProperty('insta_done', JSON.stringify(done.slice(-20)));
  return instaGet();
}
// 아침 8시 알림 한 줄 (글이 있을 때만)
function instaLine() {
  var g = instaGet();
  return g.picks.length && Date.now() - g.at < 24 * 3600000 ? '🌿 인스타 반응할 글 ' + g.picks.length + '개' : '';
}

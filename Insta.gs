/* 인스타 '오늘 반응할 글' — 맥의 콘텐츠 스튜디오가 매일 아침 보내 주고, 공지 보내기 화면에서 열어 봐요.
 * 스튜디오 → doPost {token, picks} (Code.gs doPost → instaPost)   (picks: [{handle, url, at, comments, likes, kind, caption}] 최대 10개 · kind = 인기 | 신규)
 * 공지 화면 → ?type=insta (목록) · ?type=insta&done=주소 ('했어요') · ?type=insta&more=1 ('더 추천해 주세요': 맥 스튜디오가 5분마다 보고 다시 찾아 보냄)
 * 좋아요·댓글은 사람이 직접 해요. 여기는 목록만 보관해요. */
// Code.gs의 doPost가 토큰을 확인한 뒤 picks가 있으면 여기로 보냄 (doPost는 한 프로젝트에 하나만 있어야 해서 따로 두지 않음)
function instaPost(b) {
  var picks = (b.picks || []).slice(0, 10).map(function (x) {
    return { handle: String(x.handle || '').slice(0, 30), url: String(x.url || '').slice(0, 200), at: String(x.at || '').slice(0, 10),
      comments: +x.comments || 0, likes: x.likes == null ? null : +x.likes, kind: x.kind === '신규' ? '신규' : '인기', caption: String(x.caption || '').slice(0, 80) };
  }).filter(function (x) { return /^https:\/\/www\.instagram\.com\//.test(x.url); });
  var props = PropertiesService.getScriptProperties(), done = instaDoneList();
  props.setProperty('insta', JSON.stringify({ at: Date.now(), picks: picks }));
  props.deleteProperty('insta_done');   // 스튜디오가 받아 갔으니 비움
  props.deleteProperty('insta_more');   // 새 목록이 왔으니 '더 추천' 요청도 끝
  return { ok: 1, done: done };
}
function instaDoneList() { try { return JSON.parse(PropertiesService.getScriptProperties().getProperty('insta_done') || '[]'); } catch (e) { return []; } }
function instaGet() {
  var d = {};
  try { d = JSON.parse(PropertiesService.getScriptProperties().getProperty('insta') || '{}'); } catch (e) {}
  var done = instaDoneList();
  var more = +PropertiesService.getScriptProperties().getProperty('insta_more') || 0;
  return { at: d.at || 0, more: more, picks: (d.picks || []).filter(function (x) { return done.indexOf(x.url) < 0; }) };
}
function instaDone(url) {
  var done = instaDoneList();
  if (done.indexOf(url) < 0) done.push(String(url).slice(0, 200));
  PropertiesService.getScriptProperties().setProperty('insta_done', JSON.stringify(done.slice(-40)));
  return instaGet();
}
// Code.gs doGet의 type=insta가 여기로
function instaRoute(p) {
  if (p.done) return instaDone(p.done);
  if (p.more) { PropertiesService.getScriptProperties().setProperty('insta_more', String(Date.now())); return instaGet(); }
  return instaGet();
}
// 아침 8시 알림 한 줄 (글이 있을 때만)
function instaLine() {
  var g = instaGet();
  return g.picks.length && Date.now() - g.at < 24 * 3600000 ? '🌿 인스타 반응할 글 ' + g.picks.length + '개' : '';
}

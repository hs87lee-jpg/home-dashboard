/* 인스타 '오늘 반응할 글' — 맥의 콘텐츠 스튜디오가 매일 아침 보내 주고, 공지 보내기 화면에서 열어 봐요.
 * 스튜디오 → doPost {token, picks} (Code.gs doPost → instaPost)   (picks: [{handle, url, at, comments, likes, kind, caption}] 최대 10개 · kind = 인기 | 신규)
 * 공지 화면 → ?type=insta (목록) · ?type=insta&done=주소 ('했어요') · ?type=insta&more=1 ('더 추천해 주세요': 맥 스튜디오가 5분마다 보고 다시 찾아 보냄)
 * 좋아요·댓글은 사람이 직접 해요. 여기는 목록만 보관해요. */
// Code.gs의 doPost가 토큰을 확인한 뒤 picks가 있으면 여기로 보냄 (doPost는 한 프로젝트에 하나만 있어야 해서 따로 두지 않음)
function instaPost(b) {
  if (b.ask) return shootAsk(b.ask);   // 휴대폰에서 소재 넣기·빼기·기획서
  if (b.shoot) return shootPost(b.shoot, b.got);   // 식물 촬영 노트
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
  if (p.shoot) return shootGet();
  if (p.done) return instaDone(p.done);
  if (p.more) { PropertiesService.getScriptProperties().setProperty('insta_more', String(Date.now())); return instaGet(); }
  return instaGet();
}
// 아침 8시 알림 한 줄 (글이 있을 때만)
function instaLine() {
  var g = instaGet();
  return g.picks.length && Date.now() - g.at < 24 * 3600000 ? '🌿 인스타 반응할 글 ' + g.picks.length + '개' : '';
}

/* 식물 촬영 노트 (shoot.html): 스튜디오가 내용이 바뀔 때마다 doPost {type:'insta', shoot}로 보내고, 휴대폰은 ?type=insta&shoot=1로 읽어요.
 * 속성 하나에 9KB까지만 들어가서(한글 1자 = 3바이트) 잘라 넣어요. shoot = {n: 조각 수}, shoot_0… = 조각 */
/* 촬영 노트와 부탁(shoot, shoot_*, shootask_*)은 사용자 속성에 둬요 (learnProps_와 같은 까닭: 스크립트 속성 화면은 50개까지).
 * 예전에 스크립트 속성에 있던 것은 처음 부를 때 옮겨요. */
function shootProps_() {
  var up = PropertiesService.getUserProperties();
  if (up.getProperty('shoot_moved')) return up;
  var sp = PropertiesService.getScriptProperties(), all = sp.getProperties(), mv = {}, n = 0;
  for (var k in all) if (/^shoot(_|ask_|$)/.test(k)) { mv[k] = all[k]; n++; }
  if (n) up.setProperties(mv);
  for (var k2 in mv) sp.deleteProperty(k2);
  up.setProperty('shoot_moved', String(n));
  return up;
}
function shootPost(d, got) {
  var s = JSON.stringify(d), props = shootProps_(), size = 2900, v = {}, n = Math.ceil(s.length / size);
  if (n > 40) return { error: '촬영 노트가 너무 길어요' };
  var old = 0; try { old = JSON.parse(props.getProperty('shoot') || '{}').n || 0; } catch (e) {}
  for (var i = 0; i < n; i++) v['shoot_' + i] = s.substr(i * size, size);
  v.shoot = JSON.stringify({ n: n });
  props.setProperties(v);
  for (; i < old; i++) props.deleteProperty('shoot_' + i);
  (got || []).forEach(function (id) { shootAskDel(props, String(id)); });   // 스튜디오가 반영한 부탁은 비움
  return { ok: 1 };
}
function shootGet() {
  var all = shootProps_().getProperties(), s = '', asks = shootAsks(all);
  try { for (var i = 0, n = JSON.parse(all.shoot).n; i < n; i++) s += all['shoot_' + i]; return { shoot: JSON.parse(s), asks: asks }; } catch (e) { return { shoot: null, asks: asks }; }
}

/* 휴대폰의 부탁: shoot.html → doPost {type:'insta', ask:{op, text}} (op = add 소재 넣기 · off 빼기 · on 되돌리기 · plan 뮤즈 기획서 · sync 노션 기획 DB 맞추기 · redo 뮤즈에게 다시 요청)
 * shootask_번호 = {op, n}, shootask_번호_0… = 글 조각. 맥 스튜디오가 5분마다 ?shoot=1로 가져가 반영하고 got으로 알려 주면 지워요. */
function shootAsk(a) {
  var op = String(a.op || ''), text = String(a.text || '').trim(), max = op === 'plan' ? 12000 : 500, size = 2900;
  if (['add', 'off', 'on', 'plan', 'sync', 'redo'].indexOf(op) < 0 || !text) return { error: '알 수 없는 부탁이에요' };
  if (text.length > max) return { error: max + '자 안으로 나눠서 넣어 주세요' };
  var props = shootProps_();
  if (shootAsks(props.getProperties()).length >= 20) return { error: '맥이 아직 못 받은 부탁이 많아요. 맥을 켠 뒤 다시 해 주세요' };
  var id = Date.now() + '-' + Math.floor(Math.random() * 1e6), v = {}, n = Math.ceil(text.length / size);
  for (var i = 0; i < n; i++) v['shootask_' + id + '_' + i] = text.substr(i * size, size);
  v['shootask_' + id] = JSON.stringify({ op: op, n: n });
  props.setProperties(v);
  return { ok: 1, asks: shootAsks(props.getProperties()) };
}
function shootAsks(all) {
  return Object.keys(all).filter(function (k) { return /^shootask_\d+-\d+$/.test(k); }).sort().map(function (k) {
    var h = JSON.parse(all[k]), s = '';
    for (var i = 0; i < h.n; i++) s += all[k + '_' + i] || '';
    return { id: k.slice(9), op: h.op, text: s };
  });
}
function shootAskDel(props, id) {
  var k = 'shootask_' + id, h = props.getProperty(k);
  if (!h) return;
  for (var i = 0, n = JSON.parse(h).n; i < n; i++) props.deleteProperty(k + '_' + i);
  props.deleteProperty(k);
}

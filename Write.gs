/* ✍️ 글쓰기 — 가족앱 '글쓰기' 화면(write.js)이 쓰는 서버. 저장하는 곳은 노션뿐이고, 송국 보드와 같은 표를 씀
 * 스크립트 속성: NOTION_WRITE_TOKEN(노션 통합 키) · BOOK_DB('책 쓰기 진행' ID) · IDEA_DB('자유 수집함' ID). 코드에는 적지 않음
 * GET ?type=write (보기) · POST {type:'write', act:'idea'|'answer'|'pass'|'safe', text, src, id, st, keep(이어 쓸 한 줄), safe(회원 보호 확인)} */
var WRITE_ST = ['1일째 장면 고르기', '2일째 빈 곳 채우기', '3일째 초고 쓰기', '4일째 손보고 마감', '완료'];
var WRITE_PT = ['1일째 샘플 고르기', '2일째 기획서', '3일째 소개·목차', '4일째 출판사 찾기', '완료'];
function writeProp(k) { var v = PropertiesService.getScriptProperties().getProperty(k); if (!v) throw new Error('스크립트 속성 ' + k + '가 아직 없어요.'); return v; }
function writeApi(method, path, body) {
  var r = UrlFetchApp.fetch('https://api.notion.com/v1/' + path, { method: method, contentType: 'application/json', muteHttpExceptions: true,
    headers: { Authorization: 'Bearer ' + writeProp('NOTION_WRITE_TOKEN'), 'Notion-Version': '2022-06-28' }, payload: JSON.stringify(body) });
  if (r.getResponseCode() !== 200) throw new Error('노션에 닿지 못했어요 (' + r.getResponseCode() + ').');
  return JSON.parse(r.getContentText());
}
function writeToday() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd'); }
function writeTxt(a) { return (a || []).map(function (x) { return x.plain_text; }).join(''); }
function writeRich(s) { var o = []; for (var i = 0; i < s.length; i += 1900) o.push({ type: 'text', text: { content: s.substr(i, 1900) } }); return o; }
function writeCut(t, n) { var o = t.split('\n')[0].trim(); return o.length > n ? o.slice(0, n) + '…' : o; }
function writeGet() {
  var R = writeApi('post', 'databases/' + writeProp('BOOK_DB') + '/query', { page_size: 100, sorts: [{ property: '번호', direction: 'ascending' }] }).results.map(function (x) {
    var p = x.properties, s = function (k) { return p[k] && p[k].select ? p[k].select.name : ''; }, d = p['목표일'] && p['목표일'].date;
    return { id: x.id, n: p['번호'].number, q: s('큰 질문'), st: s('단계'), due: d ? d.start.slice(0, 10) : '', ask: writeTxt(p['오늘 질문'] && p['오늘 질문'].rich_text), wait: !!(p['답 기다림'] && p['답 기다림'].checkbox),
      keep: writeTxt(p['이어 쓸 한 줄'] && p['이어 쓸 한 줄'].rich_text), safe: !!(p['회원 보호'] && p['회원 보호'].checkbox) };
  });
  var I = writeApi('post', 'databases/' + writeProp('IDEA_DB') + '/query', { page_size: 5, filter: { property: '출처', rich_text: { starts_with: '본인 · 글감' } }, sorts: [{ timestamp: 'created_time', direction: 'descending' }] }).results.map(function (x) {
    var k = writeTxt(x.properties['출처'].rich_text).split(' · ')[2];
    return { k: ['장면', '들은 말', '내 생각'].indexOf(k) > -1 ? k : '', t: writeTxt(x.properties['내용'].title), d: Utilities.formatDate(new Date(x.created_time), 'Asia/Seoul', 'yyyy-MM-dd') };
  });
  var W = R.filter(function (r) { return r.n !== 10; }), c = R.filter(function (r) { return r.st !== '완료'; })[0] || null;
  return { cur: c && { id: c.id, n: c.n, st: c.st, q: c.q, due: c.due }, done: W.filter(function (r) { return r.st === '완료'; }).length, total: W.length,
    pre: R.filter(function (r) { return r.n < 10 && r.st !== '완료'; }).length, ask: c ? { text: c.ask, wait: c.wait } : {},
    keep: c ? c.keep : '', unsafe: W.filter(function (r) { return r.st === '완료' && !r.safe; }).map(function (r) { return { id: r.id, n: r.n }; }), next: writeToday() < '2027-01-06' ? '첫 질문은 1월 6일 오후 5시 무렵에 와요.' : '', ideas: I };
}
function writePage(title, src, body) {
  var L = body ? body.split('\n').filter(function (x) { return x.trim(); }) : [], kids = [];
  L.forEach(function (x) { kids.push({ object: 'block', type: 'paragraph', paragraph: { rich_text: writeRich(x) } }); });
  var pg = writeApi('post', 'pages', { parent: { database_id: writeProp('IDEA_DB') }, properties: { '내용': { title: writeRich(title) }, '유형': { select: { name: '아이디어' } },
    '관련꼭지': { multi_select: [{ name: '미정' }] }, '출처': { rich_text: writeRich(src) } }, children: kids.slice(0, 100) });
  for (var i = 100; i < kids.length; i += 100) writeApi('patch', 'blocks/' + pg.id + '/children', { children: kids.slice(i, i + 100) });
}
function writeStep(c, len, x) {
  var L = c.n === 10 ? WRITE_PT : WRITE_ST, to = L[L.indexOf(c.st) + 1], t = writeToday();
  var p = { '단계': { select: { name: to } }, '마지막 진행일': { date: { start: t } }, '오늘 질문': { rich_text: [] }, '답 기다림': { checkbox: false }, '이어 쓸 한 줄': { rich_text: writeRich(String(x.keep || '').trim().slice(0, 300)) } };
  if (x.safe === true) p['회원 보호'] = { checkbox: true };
  if (c.n !== 10 && len && /^[34]/.test(c.st)) p['글자 수'] = { number: len };
  if (to === '완료') p['완료일'] = { date: { start: t } };
  writeApi('patch', 'pages/' + c.id, { properties: p });
  return to;
}
function writeNote(note) { var s = writeGet(); s.note = note; return s; }
function writePost(p) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var t = String(p.text || '').trim(), c = CacheService.getScriptCache(), key = 'w' + Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, p.act + '|' + p.id + '|' + p.st + '|' + t, Utilities.Charset.UTF_8));
    if ((p.act === 'idea' || p.act === 'answer') && !t) return { error: '적은 내용이 없어요.' };
    if (c.get(key)) return writeNote('이미 저장되어 있어요.');   // 연결이 끊겨 다시 눌렀을 때 두 번 저장하지 않음
    if (p.act === 'idea') {
      var src = String(p.src || '').trim();
      writePage(writeCut(t, 60), '본인 · 글감' + (src ? ' · ' + src : ''), t.length > 60 || t.indexOf('\n') > -1 ? t : '');
      c.put(key, '1', 600);
      return writeNote('');
    }
    var s = writeGet(), cur = s.cur, same = cur && cur.id === p.id && cur.st === p.st;
    if (p.act === 'safe') {
      if (!s.unsafe.some(function (u) { return u.id === p.id; })) { s.note = '이미 확인되어 있어요.'; return s; }
      writeApi('patch', 'pages/' + p.id, { properties: { '회원 보호': { checkbox: true } } }); return writeNote('회원 보호 확인을 적었어요.');
    }
    if (p.act === 'pass') {
      if (!same) { s.note = '이미 다음 단계로 넘어가 있어요.'; return s; }
      var np = writeStep(cur, 0, p); return writeNote(np === '완료' ? '이 꼭지를 마쳤어요.' : '다음 단계: ' + np);
    }
    if (p.act !== 'answer') return { error: '알 수 없는 요청' };
    var n = +p.n || (cur && cur.n) || 0, fin = n !== 10 && /^4/.test(p.st);
    writePage('꼭지 ' + ('0' + n).slice(-2) + ' — ' + writeCut(t, 50) + (fin ? ' [초고 완료]' : ''), '본인 · 꼭지 쓰기',
      String(p.st).slice(0, 3) + ' ' + writeToday() + '\n' + (same && s.ask.text ? '질문: ' + s.ask.text.replace(/\n+/g, ' ') + '\n' : '') + t);
    c.put(key, '1', 600);
    if (!same) return writeNote('노션에 저장했어요. 단계는 이미 넘어가 있었어요.');
    var to;
    try { to = writeStep(cur, t.length, p); } catch (e) { s.note = "답은 저장했는데 단계를 넘기지 못했어요. '다른 곳에 썼어요'를 눌러 주세요."; return s; }
    return writeNote(to === '완료' ? '저장했어요. 이 꼭지를 마쳤어요.' : '노션에 저장했어요. 다음 단계: ' + to);
  } finally { lock.releaseLock(); }
}

/**
 * 독심클럽 (kalc.kr/reading/) — 글 올리기 · 비밀번호 · 수정 · 삭제 API
 * 한국액션러닝센터 · 독심클럽
 *
 * ■ 하는 일
 *   POST  { action: "post",   name, title, author, cover, story, quote, password }
 *   POST  { action: "update", id, password, title, author, cover, story, quote }
 *   POST  { action: "delete", id, password }
 *   GET   →  상태 확인용 JSON
 *
 * ■ 저장 구조
 *   · 공개 응답 시트(설문지 응답 시트1)의 A~H열은 기존 구글폼 구조 그대로 쓴다.
 *        A 타임스탬프 | B 이름 (서재 이름) | C 책 제목 | D 지은이 | E 표지 사진 주소 (선택)
 *        F 들려주고 싶은 이야기 | G 들려주고 싶은 문장 (선택) | H 독후모임(사람이 적는 칸)
 *   · I열(9열) 머리글 '글 ID'에만 글마다의 무작위 ID를 적는다(비밀번호·해시 아님, 공개돼도 안전).
 *   · 비밀번호는 시트에 전혀 쓰지 않는다. 스크립트 속성(PropertiesService, 비공개)에만
 *        rc_pw_<글ID> = {"v":1,"salt":"...","hash":"sha256(salt + ':' + 비밀번호)"}
 *     로 저장한다. 응답에는 salt·hash를 절대 담지 않는다.
 *
 * ■ 배포 방법 (처음 한 번)
 *   1) Google 계정 actionlearningceo@gmail.com 으로 https://script.google.com 접속 → 새 프로젝트
 *   2) 이 Code.gs 전체를 Code.gs 편집기에 붙여넣고 저장(💾)
 *   3) [배포] → [새 배포] → 유형 '웹 앱'
 *        · 설명: 독심클럽 비밀번호·삭제 API
 *        · 실행 계정: 나
 *        · 액세스 권한이 있는 사용자: 모든 사용자
 *      → [배포] → [액세스 승인] (Google 본인 인증이 나올 수 있음)
 *   4) 나온 웹 앱 주소(https://script.google.com/macros/s/.../exec)를
 *      reading/index.html · reading/write/index.html 의 API_URL 에 넣는다.
 *   5) 시트 '설문지 응답 시트1'의 I1 칸에 '글 ID' 머리글이 없으면 이 스크립트가 첫 글 저장 때 만든다.
 */

var SHEET_ID = '1bQFNgMXEcxqMuO43B_MXQOIkQk_2K34SWfsjbqtHVuA';
var SHEET_NAME = '설문지 응답 시트1';
var ID_HEADER = '글 ID';
var PROP_PREFIX = 'rc_pw_';
var MIN_PASSWORD = 4;
var MAX_PASSWORD = 100;
var MAX_BODY_CHARS = 120000;

var LIMITS = {
  name: 40,
  title: 120,
  author: 120,
  cover: 3000,
  story: 20000,
  quote: 5000
};

var MESSAGES = {
  wrong_password: '비밀번호가 맞지 않아요.',
  no_password: '이 글은 비밀번호 없이 올라간 글이에요. 관리자에게 요청해 주세요.',
  not_found: '글을 찾지 못했어요. 이미 삭제된 글일 수 있어요.',
  busy: '잠시 뒤 다시 시도해 주세요.',
  server_error: '잠시 문제가 생겼어요. 조금 뒤 다시 시도해 주세요.',
  bad_action: '알 수 없는 요청이에요.'
};

/* ===================== 진입점 ===================== */

function doGet(e) {
  return jsonOut_({
    ok: true,
    service: 'reading-club-api',
    time: new Date().toISOString()
  });
}

function doPost(e) {
  var res;
  try {
    var raw = (e && e.postData && e.postData.contents) ? String(e.postData.contents) : '';
    if (!raw) return jsonOut_(fail_('bad_action', MESSAGES.bad_action));
    if (raw.length > MAX_BODY_CHARS) return jsonOut_(fail_('too_large', '글이 너무 길어 저장할 수 없어요.'));

    var body;
    try { body = JSON.parse(raw); } catch (err) { body = null; }
    if (!body || typeof body !== 'object') return jsonOut_(fail_('bad_action', MESSAGES.bad_action));

    var action = String(body.action || '');
    if (action === 'post') res = createPost_(body);
    else if (action === 'update') res = updatePost_(body);
    else if (action === 'delete') res = deletePost_(body);
    else res = fail_('bad_action', MESSAGES.bad_action);
  } catch (err) {
    try { console.error(err && err.stack ? err.stack : err); } catch (e2) {}
    res = fail_('server_error', MESSAGES.server_error);
  }
  return jsonOut_(res);
}

/* ===================== 글 올리기 ===================== */

function createPost_(body) {
  var v = readFields_(body, false);
  if (!v.ok) return v;

  var pwResult = checkNewPassword_(body.password);
  if (pwResult) return pwResult;
  var pw = String(body.password == null ? '' : body.password);

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return fail_('busy', MESSAGES.busy);
  try {
    var sheet = getSheet_();
    var layout = readLayout_(sheet);
    if (layout.id < 0) ensureIdColumn_(sheet, layout);

    var props = PropertiesService.getScriptProperties();
    var id = '';
    for (var tries = 0; tries < 5; tries++) {
      var candidate = randomHex_(16);
      if (findRowById_(sheet, layout, candidate) < 0 && !props.getProperty(PROP_PREFIX + candidate)) {
        id = candidate;
        break;
      }
    }
    if (!id) return fail_('busy', MESSAGES.busy);

    var width = Math.max(layout.width, layout.id + 1);
    var row = [];
    for (var i = 0; i < width; i++) row.push('');
    row[layout.time] = new Date();
    row[layout.name] = v.name;
    row[layout.title] = v.title;
    row[layout.author] = v.author;
    row[layout.cover] = v.cover;
    row[layout.review] = v.story;
    row[layout.quote] = v.quote;
    row[layout.id] = id;

    var rowIndex = Math.max(sheet.getLastRow(), 1) + 1;
    sheet.getRange(rowIndex, 1, 1, width).setValues([row]);

    var salt = randomHex_(32);
    props.setProperty(PROP_PREFIX + id, JSON.stringify({
      v: 1,
      salt: salt,
      hash: sha256Hex_(salt + ':' + pw)
    }));

    return { ok: true, id: id };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

/* ===================== 글 수정 ===================== */

function updatePost_(body) {
  var id = clean_(body.id);
  if (!id) return fail_('not_found', MESSAGES.not_found);

  var v = readFields_(body, true);   // 수정할 때는 이름(B열)은 바꾸지 않는다
  if (!v.ok) return v;

  var pw = String(body.password == null ? '' : body.password);
  if (!pw) return fail_('wrong_password', MESSAGES.wrong_password);

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return fail_('busy', MESSAGES.busy);
  try {
    var sheet = getSheet_();
    var layout = readLayout_(sheet);
    var row = findRowById_(sheet, layout, id);
    if (row < 0) return fail_('not_found', MESSAGES.not_found);

    var check = verifyPost_(id, pw);
    if (!check.ok) return check;

    // 이름(B)과 타임스탬프(A)는 그대로 두고, 책 소개 칸만 바꾼다.
    var cells = [
      [layout.title, v.title],
      [layout.author, v.author],
      [layout.cover, v.cover],
      [layout.review, v.story],
      [layout.quote, v.quote]
    ];
    for (var i = 0; i < cells.length; i++) {
      sheet.getRange(row, cells[i][0] + 1).setValue(cells[i][1]);
    }
    return { ok: true, id: id };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

/* ===================== 글 삭제 ===================== */

function deletePost_(body) {
  var id = clean_(body.id);
  if (!id) return fail_('not_found', MESSAGES.not_found);

  var pw = String(body.password == null ? '' : body.password);
  if (!pw) return fail_('wrong_password', MESSAGES.wrong_password);

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return fail_('busy', MESSAGES.busy);
  try {
    var sheet = getSheet_();
    var layout = readLayout_(sheet);
    var row = findRowById_(sheet, layout, id);
    if (row < 0) return fail_('not_found', MESSAGES.not_found);

    var check = verifyPost_(id, pw);
    if (!check.ok) return check;

    sheet.deleteRow(row);
    PropertiesService.getScriptProperties().deleteProperty(PROP_PREFIX + id);
    return { ok: true, id: id };
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
}

/* ===================== 비밀번호 ===================== */

function checkNewPassword_(pwRaw) {
  var pw = String(pwRaw == null ? '' : pwRaw);
  if (pw.trim().length < MIN_PASSWORD) {
    return fail_('invalid_password', '비밀번호는 4자 이상으로 정해 주세요.');
  }
  if (pw.length > MAX_PASSWORD) {
    return fail_('invalid_password', '비밀번호는 ' + MAX_PASSWORD + '자 이하로 정해 주세요.');
  }
  return null;
}

// 글 ID의 비밀번호 기록과 대조한다. 실패하면 fail_ 결과를, 맞으면 { ok: true } 를 돌려준다.
function verifyPost_(id, pw) {
  var raw = PropertiesService.getScriptProperties().getProperty(PROP_PREFIX + id);
  if (!raw) return fail_('no_password', MESSAGES.no_password);

  var rec = null;
  try { rec = JSON.parse(raw); } catch (e) { rec = null; }
  if (!rec || !rec.salt || !rec.hash) return fail_('no_password', MESSAGES.no_password);

  var got = sha256Hex_(String(rec.salt) + ':' + String(pw));
  if (got !== rec.hash) return fail_('wrong_password', MESSAGES.wrong_password);
  return { ok: true };
}

function sha256Hex_(text) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text, Utilities.Charset.UTF_8);
  var out = '';
  for (var i = 0; i < bytes.length; i++) {
    var b = bytes[i] < 0 ? bytes[i] + 256 : bytes[i];
    out += ('0' + b.toString(16)).slice(-2);
  }
  return out;
}

function randomHex_(length) {
  var s = '';
  while (s.length < length) s += Utilities.getUuid().replace(/-/g, '');
  return s.slice(0, length);
}

/* ===================== 입력 검사 ===================== */

function readFields_(body, forUpdate) {
  var name = clean_(body.name).replace(/\s+/g, ' ');
  var title = clean_(body.title);
  var author = clean_(body.author);
  var cover = clean_(body.cover);
  var story = clean_(body.story);
  var quote = clean_(body.quote);

  if (!forUpdate && !name) return fail_('invalid_name', '이름(서재 이름)을 적어 주세요.');
  if (!title) return fail_('invalid_title', '책 제목을 적어 주세요.');
  if (!author) return fail_('invalid_author', '지은이를 적어 주세요.');
  if (!story) return fail_('invalid_story', '들려주고 싶은 이야기를 적어 주세요.');

  if (!forUpdate && name.length > LIMITS.name) return fail_('invalid_name', '이름은 ' + LIMITS.name + '자 이하로 적어 주세요.');
  if (title.length > LIMITS.title) return fail_('invalid_title', '책 제목은 ' + LIMITS.title + '자 이하로 적어 주세요.');
  if (author.length > LIMITS.author) return fail_('invalid_author', '지은이는 ' + LIMITS.author + '자 이하로 적어 주세요.');
  if (cover.length > LIMITS.cover) return fail_('invalid_cover', '표지 사진 주소가 너무 길어요.');
  if (story.length > LIMITS.story) return fail_('invalid_story', '이야기는 ' + LIMITS.story + '자 이하로 적어 주세요.');
  if (quote.length > LIMITS.quote) return fail_('invalid_quote', '문장은 ' + LIMITS.quote + '자 이하로 적어 주세요.');

  return { ok: true, name: name, title: title, author: author, cover: cover, story: story, quote: quote };
}

/* ===================== 시트 ===================== */

function getSheet_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('시트를 찾을 수 없습니다: ' + SHEET_NAME);
  return sheet;
}

function normHeader_(s) {
  return String(s == null ? '' : s).replace(/\s+/g, '');
}

function findCol_(labels, keys, fallbackIndex) {
  for (var k = 0; k < keys.length; k++) {
    for (var i = 0; i < labels.length; i++) {
      if (labels[i].indexOf(keys[k]) >= 0) return i;
    }
  }
  return fallbackIndex;
}

// 1행 머리글을 보고 각 칸의 0-기준 열 번호를 찾는다. (reading/index.html 의 parseGviz 와 같은 규칙)
function readLayout_(sheet) {
  var width = Math.max(sheet.getLastColumn(), 9);
  var header = sheet.getRange(1, 1, 1, width).getValues()[0];
  var labels = header.map(normHeader_);
  return {
    width: width,
    time: findCol_(labels, ['타임스탬프'], 0),
    name: findCol_(labels, ['서재', '이름'], 1),
    title: findCol_(labels, ['책제목', '제목'], 2),
    author: findCol_(labels, ['지은이', '저자'], 3),
    cover: findCol_(labels, ['표지'], 4),
    review: findCol_(labels, ['이야기', '소감', '리뷰'], 5),
    quote: findCol_(labels, ['문장'], 6),
    group: findCol_(labels, ['독후모임'], 7),
    id: findCol_(labels, ['글ID', '고유ID'], -1)
  };
}

// I열 '글 ID' 머리글이 없으면 만든다. (비밀번호나 해시가 아니므로 공개 시트에 있어도 안전)
function ensureIdColumn_(sheet, layout) {
  // 0-기준 열 번호 = 마지막으로 값이 있는 열 수 → 그 오른쪽 다음 칸(1-기준 col+1)에 머리글을 쓴다
  var col = sheet.getLastColumn();
  sheet.getRange(1, col + 1).setValue(ID_HEADER);
  layout.id = col;
  layout.width = Math.max(layout.width, col + 1);
}

function findRowById_(sheet, layout, id) {
  if (layout.id < 0) return -1;
  var last = sheet.getLastRow();
  if (last < 2) return -1;
  var vals = sheet.getRange(2, layout.id + 1, last - 1, 1).getValues();
  var target = String(id);
  for (var i = vals.length - 1; i >= 0; i--) {
    if (String(vals[i][0]).trim() === target) return i + 2;   // 인덱스 0 = 시트 2행
  }
  return -1;
}

/* ===================== 도우미 ===================== */

function clean_(v) {
  return String(v == null ? '' : v).replace(/\r\n?/g, '\n').trim();
}

function fail_(code, message) {
  return { ok: false, code: code, message: message };
}

function jsonOut_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

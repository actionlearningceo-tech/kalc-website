/**
 * 2026 평택시 주민참여예산 성과공유회 — 응원 보드 실시간 응답 API
 *
 * 구글폼 응답 시트를 '웹에 게시(pub?output=csv)'로 읽으면 구글 CDN 캐시 때문에
 * 새 응원이 늦게 보이거나 0건/1건이 번갈아 내려오는 일이 생긴다.
 * 이 스크립트는 실행될 때마다 시트를 직접 읽어 JSON으로 돌려주므로 캐시가 없다.
 *
 * 사용법: [배포] > [새 배포] > 웹 앱 / 실행 계정: 나 / 액세스 권한: 모든 사용자
 *   → 나온 https://script.google.com/macros/s/.../exec 주소를
 *     pyeongtaek-cheer-board/index.html 의 DATA_API_URL 에 넣는다.
 */

var SHEET_ID = '1cz77Nf0mLL5DhZPEBotxNTK6OTDYo4o-n3-FBYwP4YA';
var SHEET_NAME = '설문지 응답 시트1';

function doGet(e) {
  var out;
  try {
    out = buildResponse_();
  } catch (err) {
    out = { ok: false, error: String(err && err.message ? err.message : err) };
  }
  var body = JSON.stringify(out);

  // JSONP 요청(?callback=함수명)도 함께 지원한다
  var cb = e && e.parameter ? String(e.parameter.callback || '') : '';
  if (cb && /^[A-Za-z0-9_.]+$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + body + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(body)
    .setMimeType(ContentService.MimeType.JSON);
}

function buildResponse_() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) throw new Error('시트를 찾을 수 없습니다: ' + SHEET_NAME);

  var values = sheet.getDataRange().getValues();
  var header = values.length ? values[0].map(function (v) { return String(v); }) : [];
  var col = columnMap_(header);

  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var row = values[r] || [];
    var message = String(row[col.message] == null ? '' : row[col.message])
      .replace(/\r\n?/g, '\n').trim();
    if (!message) continue; // 빈 줄(설문 앞 빈 행 등)은 건너뛴다

    var ts = row[col.time];
    var tsText = '';
    if (ts instanceof Date && !isNaN(ts.getTime())) {
      tsText = ts.toISOString(); // UTC ISO 8601 (예: 2026-12-18T15:41:36.000Z)
    } else {
      tsText = String(ts == null ? '' : ts).trim();
    }

    rows.push({
      timestamp: tsText,
      project: String(row[col.project] == null ? '' : row[col.project]).trim(),
      message: message,
      author: String(row[col.author] == null ? '' : row[col.author]).trim()
    });
  }

  return {
    ok: true,
    generatedAt: new Date().toISOString(),
    timeZone: ss.getSpreadsheetTimeZone() || 'Asia/Seoul',
    sheetName: SHEET_NAME,
    header: header,
    rows: rows
  };
}

// 머리글 문구로 열 위치를 찾는다(머리글이 조금 바뀌어도 동작하도록)
function columnMap_(header) {
  function find(keyword, fallback) {
    for (var i = 0; i < header.length; i++) {
      var h = String(header[i]).replace(/\s+/g, '');
      if (h.indexOf(keyword) >= 0) return i;
    }
    return fallback;
  }
  return {
    time: find('타임스탬프', 0),
    // 2026-12-19 문항을 '선택된 우수사례 (자동 입력)'(단답형)으로 바꾸기 전 머리글은 '사업 번호 (자동 입력)'였다.
    project: find('우수사례', find('사업번호', 1)),
    message: find('응원', 2),
    author: find('작성자', 3)
  };
}

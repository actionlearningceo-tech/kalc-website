# 고등부 응원·축복 메시지 — 실시간 보드 (크롬 브라우저용)

고등부 스페셜 예배에서 쓰는 실시간 응원·축복 메시지 보드입니다. 피클 앱 없이 일반 크롬 브라우저에서 엽니다.

- 주소: **https://kalc.kr/youth-cheer-board/**
  - `kalc-website` 저장소(kalc.kr)의 하위 폴더 `youth-cheer-board/`로 배포함. 이 페이지는 `noindex, nofollow`이며 메인 사이트 어디에도 링크하지 않음.
- 15초마다 자동으로 새 메시지를 불러오고, `새로고침` 버튼으로 바로 당길 수도 있습니다.
- `QR 크게 보기` 버튼(또는 빈 화면의 QR)을 누르면 빔프로젝터에 띄울 큰 QR 화면이 열립니다(ESC·`닫기`로 닫힘).

## 데이터 흐름

1. 학생이 QR을 찍어 **구글폼** `고등부 응원·축복 메시지`
   (`formId: 1qYV3WA-SuDUhtkucPqY0PzXp4LVZvONrhUoovaGqasw`)에 남긴다.
   - 공개 응답 링크(QR 내용): `https://docs.google.com/forms/d/e/1FAIpQLSdkDlv_aVtF1heY_0PQIOrZOkJIpYa77J3dxZjh_fKwvXK56Q/viewform`
   - 설명: "소중한 친구·선후배·선생님께 따뜻한 한마디를 남겨 주세요 💛"
   - 문항 3개(모두 필수, 이메일 수집 안 함, 비로그인 응답 가능):
     1. `To.` — 단답형 (설명: 받는 사람 이름) · entry `1946729143`
     2. `내용` — 장문형 (설명: 따뜻한 응원이나 축복 메시지) · entry `1311061105`
     3. `From.` — 단답형 (설명: 보내는 사람 이름) · entry `1125252326`
2. 폼에 연결된 스프레드시트 **고등부 응원·축복 메시지 응답**
   (`1sArTs1YZzMCyA71TrOvzunAAtSw4oFXv7H4BYm7VJFI`, 탭 `설문지 응답 시트1`)에 응답 한 줄이 자동으로 쌓인다.
   - 열: `타임스탬프 | To. | 내용 | From.`
   - '링크가 있는 모든 사용자(뷰어)' 공유 → gviz JSONP로 로그인 없이 읽힘.
3. 보드(`index.html`)는 이 시트를 **Google Visualization(gviz) JSONP**로 읽는다.
   - `GVIZ_URL = https://docs.google.com/spreadsheets/d/1sArTs1YZzMCyA71TrOvzunAAtSw4oFXv7H4BYm7VJFI/gviz/tq?tqx=out:json&headers=1&sheet=설문지 응답 시트1`
   - `&headers=1`: 시트 1행을 항상 머리글로 지정. 응답이 0건일 때 머리글 줄이 카드로 뜨는 것을 막고, JS 파서도 머리글 값(`타임스탬프` / `To.` / `내용` / `From.`)이 보이면 그 행을 무조건 건너뛴다(이중 방어).
   - 응답 헤더가 `cache-control: no-cache, no-store, max-age=0, must-revalidate`라 CDN 캐시가 없다. 매번 `&_t=<ms>` 꼬리표를 붙여 `<script>` 태그(JSONP)로 불러온다.
   - 열 위치는 머리글 이름으로 찾는다(`타임스탬프` · `To.` · `내용` · `From.`). 문항 순서가 바뀌어도 열 이름만 맞으면 그대로 동작한다.
4. 화면: 최신 글이 맨 위, 넓은 화면은 3~4열 벽돌식(1920px에서 3열). 카드는 `To. {받는 사람}`(노랑 배지 강조) → 큰 `내용` → `From. {보낸 사람}` + 작성 시각(HH:MM, 한국 시간).
   - 깜빡임 방지: 15초 갱신 때 직전보다 적은 목록은 한 번 보류하고, 같은 결과가 다음 갱신에서도 이어질 때만 반영한다. 목록이 그대로면 DOM을 다시 그리지 않는다. `새로고침`을 직접 누르면 바로 반영한다.
   - 모든 글은 `textContent`로만 렌더링한다(XSS 방지).
   - 0건이면 "첫 번째 응원·축복 메시지를 남겨 주세요! 💛" 안내 카드와 QR이 보인다.

## 파일

- `index.html` — 보드 페이지 (스타일·스크립트 포함, 외부 라이브러리 없음)
- `qr.png` — 구글폼 응답 링크 QR (1200px+, `downloads/고등부-응원보드-QR.png`와 같은 파일)
- 빌드 스크립트·검증 기록: `work/youth-cheer-board/` (`build_qr.py`, `form-info.json`, `test_board.py`, `mock_test.py`, `mock_poll_test.py`)

## 초기화(행사 뒤 응답 비우기)

1. 응답 시트의 2행 이후를 지우거나 `gog sheets clear <sheetId> '설문지 응답 시트1!A2:D1000'`
2. 구글폼 응답 탭 → `답변 옵션 더보기` → `모든 응답 삭제` (폼 자체 응답 기록도 비움)
3. 보드의 `새로고침`을 누르면 바로 0건 안내 화면으로 돌아온다.

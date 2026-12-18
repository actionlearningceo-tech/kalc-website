# 평택시 주민자치회 2026 성과공유회 — 응원 한마디 보드 (크롬용)

행사장 스크린의 **일반 크롬 브라우저**에서 여는 실시간 응원 보드입니다. 피클 앱 없이 동작합니다.

- 주소(배포 중): **https://kalc.kr/pyeongtaek-cheer-board/**
  - 사용자 확인을 받아 기존 `kalc-website` 저장소(kalc.kr)의 하위 폴더 `pyeongtaek-cheer-board/index.html`로 배포함(2026-12-18, 커밋 `5b01dfe`). 기존 kalc.kr 페이지·파일은 변경 없음, 이 페이지는 `noindex`이며 메인 사이트 어디에도 링크하지 않음.
  - 나중에 별도 저장소로 옮기면 주소가 바뀜.
- 20초마다 자동으로 새 응원을 불러오고, `새로고침` 버튼으로 바로 당길 수도 있습니다.

## 데이터 흐름 (2026-12-19 갱신)

1. 참가자가 폼보드의 QR을 찍어 **구글폼** `평택시 주민자치회 2026 성과공유회 응원 메시지`
   (`formId: 18JrQQIKTxVfJX18Aadsh4Rxg-5tJT-75NSMBEZvm6QI`)에 응원을 남긴다.
   - 폼 1번 문항은 **한 줄 단답형** `선택된 우수사례 (자동 입력)`(설명: "QR로 연결된 사업이 자동으로 입력됩니다. 수정하지 마세요.", 필수)이다.
   - 각 QR(`qr-01.png`~`qr-24.png`, `pyeongtaek-24-qr-cards.pdf`)은 `entry.1295351050`에 `01번 · [제목]` ~ `24번 · [제목]` 값을 미리 채워 둔 링크다. 참가자 화면에는 이 칸 한 줄과 "응원·칭찬·격려 한마디" 입력칸·제출 버튼이 바로 이어진다.
   - 2026-12-19 이전에는 24개 선택지 객관식이었는데, 스크롤이 불편하다는 사용자 요청으로 같은 문항 자리에서 단답형으로 되돌렸다. entry ID(`1295351050`)·questionId(`4d357d0a`)·연결 시트의 열 위치는 그대로다.
2. 폼에 연결된 스프레드시트 **평택시 주민자치회 2026 성과공유회 응원 응답**
   (`1cz77Nf0mLL5DhZPEBotxNTK6OTDYo4o-n3-FBYwP4YA`, 시트 `설문지 응답 시트1`)에 응답 한 줄이 자동으로 쌓인다.
   - 열: `타임스탬프 | 선택된 우수사례 (자동 입력) | 응원·칭찬·격려 한마디 | 작성자 (이름 또는 닉네임, 선택)`
3. 보드(`index.html`)는 이 시트를 **'링크가 있는 모든 사용자(뷰어)'**로 공유한 뒤 **Google Visualization(gviz) JSONP**로 읽는다(2026-12-19 사용자 승인 후 공유).
   - `GVIZ_URL = https://docs.google.com/spreadsheets/d/1cz77Nf0mLL5DhZPEBotxNTK6OTDYo4o-n3-FBYwP4YA/gviz/tq?tqx=out:json&sheet=설문지 응답 시트1`
   - 응답 헤더가 `cache-control: no-cache, no-store, max-age=0, must-revalidate`라 CDN 캐시가 없고, 시트에 새 행이 들어오면 1~2초 안에 반영된다(실측 추가 1.64초 / 삭제 2.16초).
   - gviz는 CORS 헤더가 없어 `fetch` 대신 `<script>` 태그(JSONP, `google.visualization.Query.setResponse(...)`)로 불러온다.
   - 시트에 응답이 하나도 없으면 gviz가 머리글 줄(1행)을 데이터 행처럼 내려준다(`parsedNumHeaders:0`, cols.label 없음). 보드는 첫 칸이 `타임스탬프`인 행을 건너뛰어 0건 상태를 정확히 표시한다(2026-12-19 수정).
   - 예전 소스 `웹에 게시(pub?output=csv)` CSV는 구글 CDN 캐시 때문에 같은 주소가 0건/1건/3건을 번갈아 내려주고 최신 글이 한동안 누락되어 화면이 깜빡였다(2026-12-19 원인 확인 → 교체).
   - (대안) Apps Script 웹 앱 주소를 `DATA_API_URL`에 넣으면 그쪽을 먼저 쓴다. 코드는 `pyeongtaek-cheer-board/apps-script/Code.gs`에 있으나 현재는 쓰지 않는다.
4. 깜빡임 방지: 20초 갱신 때 직전에 보여 준 목록보다 응원이 적은 응답은 그 자리에서 반영하지 않고, 같은 결과가 다음 갱신에서도 이어질 때(진짜 삭제·정리)만 반영한다. 목록이 그대로면 DOM을 다시 그리지 않는다. `새로고침`을 직접 누르면 바로 반영한다.

## 사업명 바꾸기

`index.html`의 `PROJECTS` 객체만 고치면 배지와 상단 칩의 이름이 바뀝니다. QR·구글폼은 그대로입니다.

```js
var PROJECTS = {
  "01": "01번 · 취약계층 반려식물 정서지원 프로그램 운영",
  ...
  "24": "24번 · 고마워요 덕분에 영화제"
};
```

제목은 2026-12-18에 받은 `우수사례_판넬_24종(완결).pdf`에서 뽑아 `work/pyeongtaek-qr/titles.json`에 저장해 두었습니다.

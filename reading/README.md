# 한국액션러닝센터 독서 클럽 — 광장 · 참여자 서재 · 개인 서재

`kalc-website` 저장소(kalc.kr)의 하위 폴더 `reading/`으로 배포한 **독서 클럽** 첫 버전입니다.
기존 `kalc.kr` 홈페이지(`index.html`·메뉴·`sitemap.xml`·`llms.txt`)와 `pyeongtaek-cheer-board/`는 건드리지 않았습니다.
이 페이지는 `noindex`이며 사이트맵에 넣지 않았습니다(비공개 링크 상태).

- 주소: **https://kalc.kr/reading/**
- 글 올리기(구글폼): https://docs.google.com/forms/d/e/1FAIpQLSf0zknsdrhINNRAxXf9uaGZ7rtkbC0nJBuMJ12Gwrq1ieMkQw/viewform
- 파일: `reading/index.html` 하나로 끝(빌드·서버 없음). 글꼴 Pretendard(jsDelivr CDN).

## 보기 세 가지

| 보기 | 주소 | 내용 |
| --- | --- | --- |
| **광장** (기본) | `/reading/` | 모든 사람이 올린 책을 표지 카드로 한 번에. 표지 밑에 올린 사람 이름(누르면 그 서재로). 위쪽 칩으로 사람별로 걸러 볼 수도 있음 |
| **참여자 서재** | `/reading/#people` | 참여자 이름 목록(이름·책 권수·최근 날짜·작은 표지). 이름을 누르면 개인 서재로 |
| **개인 서재** | `/reading/?name=김주현` | 그 사람이 올린 책과 글 모아 보기. "이 서재에 책 올리기"는 이름을 미리 채운 폼을 연다 |

- 책 카드를 누르면 상세(모달): 큰 표지·제목·지은이·올린 사람·날짜·소감·기억하고 싶은 문장.
- 표지가 없으면 제목·지은이로 만든 **기본 표지**(네이비·블루·틸 계열 6가지 무드)가 걸린다. 이미지 주소가 깨져도 기본 표지로 떨어진다.
- 응답이 0건이면 "아직 첫 책이 없어요" 안내 + **예시 미리보기 3장**(카드와 모달에 '예시' 표시, `index.html`의 `EXAMPLES` 배열에만 있고 시트에는 저장되지 않음).

## 데이터 흐름

1. 참여자가 **구글폼 `독서 클럽 · 책 올리기`** 로 올린다(비로그인 응답 가능, 이메일 미수집, 로그인 없이 HTTP 200 확인).
   - formId `1MgT95f_NIya2w_qRYoPzBhAUXEnjGt0EeVVsoByc7fU`
   - 응답 링크 https://docs.google.com/forms/d/e/1FAIpQLSf0zknsdrhINNRAxXf9uaGZ7rtkbC0nJBuMJ12Gwrq1ieMkQw/viewform
   - 문항(순서대로)과 entry 번호:

   | # | 문항 | 형식 | 필수 | entry |
   | --- | --- | --- | --- | --- |
   | 1 | 이름 (서재 이름) | 단답 | O | `entry.1203333667` |
   | 2 | 책 제목 | 단답 | O | `entry.2132646534` |
   | 3 | 지은이 | 단답 | O | `entry.1091783603` |
   | 4 | 표지 사진 주소 (선택) | 단답 | – | `entry.1997370032` |
   | 5 | 소감·리뷰 | 장문 | O | `entry.1950400442` |
   | 6 | 기억하고 싶은 문장 (선택) | 장문 | – | `entry.1086784836` |

   `reading/?name=이름`의 "이 서재에 책 올리기" 버튼은 `?usp=pp_url&entry.1203333667=이름`으로 1번 칸을 미리 채운다.
2. 응답은 연결된 스프레드시트 **`독서 클럽 · 책 올리기(응답)`** (`1bQFNgMXEcxqMuO43B_MXQOIkQk_2K34SWfsjbqtHVuA`)의 `설문지 응답 시트1`에 한 줄씩 쌓인다.
   - 머리글(1행): `타임스탬프 | 이름 (서재 이름) | 책 제목 | 지은이 | 표지 사진 주소 (선택) | 소감·리뷰 | 기억하고 싶은 문장 (선택)`
3. `reading/index.html`은 이 시트를 **gviz JSONP**로 읽는다(시트는 "링크가 있는 모든 사용자 → 뷰어"로 공유).
   - `GVIZ_URL = https://docs.google.com/spreadsheets/d/1bQFNgMXEcxqMuO43B_MXQOIkQk_2K34SWfsjbqtHVuA/gviz/tq?tqx=out:json&headers=1&sheet=설문지 응답 시트1`
   - `&headers=1`: 1행을 항상 머리글로 지정(응답 0건일 때 머리글 줄이 책 1권처럼 내려오는 것을 막음). 코드에서도 머리글 행을 한 번 더 건너뛴다.
   - gviz는 CORS 헤더가 없어 `fetch` 대신 `<script>`(JSONP, `google.visualization.Query.setResponse(...)`)로 부른다. 응답 헤더가 no-store라 캐시 문제 없음.
   - 20초 자동 갱신은 하지 않는다(행사 보드가 아님). 화면에 다시 들어왔을 때 60초가 지났으면 한 번 다시 읽고, `새로고침` 버튼으로 바로 다시 읽는다.
   - **주의**: 시트 공유를 닫으면 페이지는 "서재를 불러오지 못했어요" 상태가 된다. 시트를 새로 만들면 `SHEET_ID`·`SHEET_NAME`을 바꾼다.

## 표지 사진에 대해 (중요)

- 구글폼 **'파일 업로드' 문항은 응답자 구글 로그인이 필수**라(구글 정책) 비로그인 원칙과 충돌해 넣지 않았다.
- 대신 4번 칸 **'표지 사진 주소 (선택)'** 에 이미지 주소를 붙여넣는다. 비워 두면 기본 표지가 걸린다.
  - 글 안에 주소가 섞여 있어도 첫 `http(s)://…` 주소를 꺼내 쓴다.
  - `http://`는 `https://`로 바꾼다. 알라딘 주소가 작은 썸네일(`cover150` 등)이면 큰 표지(`cover500`)로 바꾼다.
  - 구글 드라이브 링크(`drive.google.com/file/d/…`, `…?id=…`)는 썸네일 주소로 바꾼다(공개 공유된 파일만 보임).
  - `referrerpolicy="no-referrer"`로 불러와 외부 사이트의 핫링크 차단을 덜 받는다.

## 문구·구성 바꾸기

- 히어로 문구·안내 문구는 `index.html`의 `<section class="hero">`와 `empty-state` 블록에 있다.
- 0건일 때 보이는 예시는 `index.html`의 `EXAMPLES` 배열.
- 색·글꼴은 `:root` 변수(`--navy:#00316B`, `--blue:#0058A7`, `--teal:#0086B1`, `--sans`, `--serif`).
- 문항 제목을 바꾸면 `parseGviz()`의 라벨 탐색 키워드(`타임스탬프`, `서재`/`이름`, `책제목`/`제목`, `지은이`/`저자`, `표지`, `소감`/`리뷰`, `문장`)가 자동으로 찾는다. 문항을 더하거나 바꾸면 키워드·`HEADER_TEXTS`도 함께 손본다.
- 사람은 **이름 문자열**로 묶는다. 같은 사람이 이름을 다르게 적으면 다른 서재가 되고, 시트에서 이름을 고치면 페이지에도 반영된다.
- `reading/_preview/`는 렌더링 확인용 임시 파일이었다(배포 전 미리보기, 현재는 삭제). 필요하면 `work/reading-club/make_preview.py`로 다시 만든다.

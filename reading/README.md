# 한국액션러닝센터 독심클럽 — 모두의 책장 · 참여자 서재 · 독후모임 · 개인 서재 · 글쓰기 보드

`kalc-website` 저장소(kalc.kr)의 하위 폴더 `reading/`으로 배포한 **독심클럽**입니다.
기존 `kalc.kr` 홈페이지(`index.html`·메뉴·`sitemap.xml`·`llms.txt`)와 `pyeongtaek-cheer-board/`는 건드리지 않았습니다.
이 페이지는 `noindex`이며 사이트맵에 넣지 않았습니다(비공개 링크 상태).

- 모두의 책장·서재: **https://kalc.kr/reading/** (`reading/index.html`)
- 글쓰기 보드: **https://kalc.kr/reading/write/** (`reading/write/index.html`)
- 원본 구글폼(백업·직접 응답용): https://docs.google.com/forms/d/e/1FAIpQLSf0zknsdrhINNRAxXf9uaGZ7rtkbC0nJBuMJ12Gwrq1ieMkQw/viewform
- 파일: `reading/index.html`, `reading/write/index.html` 두 개로 끝(빌드·서버 없음). 글꼴 Pretendard(jsDelivr CDN).

## 보기 여섯 가지

| 보기 | 주소 | 내용 |
| --- | --- | --- |
| **모두의 책장** (기본) | `/reading/` | 모든 사람이 올린 책을 표지 카드로 한 번에. 표지 밑에 올린 사람 이름(누르면 그 서재로). 위쪽 칩으로 사람별로 걸러 볼 수 있음 |
| **참여자 서재** | `/reading/#people` | 참여자 이름 목록(이름·책 권수·최근 날짜·작은 표지). 이름을 누르면 개인 서재로 |
| **독후모임** | `/reading/#club` | 응답 시트 **H열(독후모임)**에 모임 이름을 적은 글만 모임별로 묶어 보기. 모임이 있으면 탭에 숫자 배지. 0개면 안내·시트 열기 링크·사용법 3단계와 **예시 카드 1장**(`CLUB_EXAMPLE`, 시트에 저장되지 않음)을 보여 줌 |
| **독후모임 상세** | `/reading/?club=1기 · 듣기의 기술` | 그 모임 사람들의 글(표지·올린 사람·이야기·문장)을 카드로 나란히 모아 읽기. 카드를 누르면 책 상세 모달 |
| **개인 서재** | `/reading/?name=김주현` | 그 사람이 올린 책과 글 모아 보기. "이 서재에 책 올리기"는 이름을 미리 채운 글쓰기 보드(`/reading/write/?name=김주현`)를 연다 |
| **글쓰기 보드** | `/reading/write/` | 이름·책 제목·지은이·표지 사진 주소·들려주고 싶은 이야기·들려주고 싶은 문장을 넓은 네모 칸에 써서 올린다. `?name=`으로 이름 미리 채움 |

- 책 카드를 누르면 상세(모달): 큰 표지·제목·지은이·올린 사람·날짜·**들려주고 싶은 이야기**·**들려주고 싶은 문장**.
- 표지가 없으면 제목·지은이로 만든 **기본 표지**(네이비·블루·틸 계열 6가지 무드)가 걸린다. 이미지 주소가 깨져도 기본 표지로 떨어진다.
- 응답이 0건이면 "아직 첫 책이 없어요" 안내 + **예시 미리보기 3장**(카드와 모달에 '예시' 표시, `index.html`의 `EXAMPLES` 배열에만 있고 시트에는 저장되지 않음).
- 모두의 책장·서재의 모든 CTA(`글 올리기`, `책 올리기`, `첫 책 올리기`, `이 서재에 책 올리기`, `이 이름으로 책 올리기`)는 같은 탭에서 `./write/`로 이동한다(개인 서재에서는 `./write/?name=이름`).

## 데이터 흐름

1. 참여자가 **글쓰기 보드**(`/reading/write/`)에서 올린다. 보드의 `<form>`은 숨김 `iframe`을 대상으로
   구글폼 `formResponse`에 `entry.*` 필드를 그대로 `POST`한다(로그인 없음, CORS 없음, 별도 서버 없음).
   - 폼 이름 `독심클럽 · 책 올리기`, formId `1MgT95f_NIya2w_qRYoPzBhAUXEnjGt0EeVVsoByc7fU`
   - 응답 링크 https://docs.google.com/forms/d/e/1FAIpQLSf0zknsdrhINNRAxXf9uaGZ7rtkbC0nJBuMJ12Gwrq1ieMkQw/viewform
   - 제출 주소 https://docs.google.com/forms/d/e/1FAIpQLSf0zknsdrhINNRAxXf9uaGZ7rtkbC0nJBuMJ12Gwrq1ieMkQw/formResponse
   - 문항(순서대로)과 entry 번호 (**문항 제목을 바꿔도 entry 번호는 그대로**):

   | # | 문항(2026-12-24 문구 개편 후) | 형식 | 필수 | entry |
   | --- | --- | --- | --- | --- |
   | 1 | 이름 (서재 이름) | 단답 | O | `entry.1203333667` |
   | 2 | 책 제목 | 단답 | O | `entry.2132646534` |
   | 3 | 지은이 | 단답 | O | `entry.1091783603` |
   | 4 | 표지 사진 주소 (선택) | 단답 | – | `entry.1997370032` |
   | 5 | 들려주고 싶은 이야기 | 장문 | O | `entry.1950400442` |
   | 6 | 들려주고 싶은 문장 (선택) | 장문 | – | `entry.1086784836` |

   - 5·6번의 예전 제목은 `소감·리뷰`, `기억하고 싶은 문장 (선택)`이었다. `parseGviz()`의 라벨 탐색이
     두 이름 모두를 찾는다(`이야기`/`소감`/`리뷰`, `문장`).
   - 글쓰기 보드의 표지 미리보기는 `coverUrl()` 규칙(알라딘 `cover150→cover500`, 드라이브 링크→썸네일, `http→https`)을
     모두의 책장 페이지와 똑같이 쓴다. 표지 주소 입력칸 옆 **교보문고 책 검색 바로가기**는
     `https://search.kyobobook.co.kr/search?keyword=책제목`(책 제목을 입력하면 그 제목으로, 비어 있으면 `https://search.kyobobook.co.kr/`).
2. 응답은 연결된 스프레드시트 **`독심클럽 · 책 올리기(응답)`** (`1bQFNgMXEcxqMuO43B_MXQOIkQk_2K34SWfsjbqtHVuA`)의 `설문지 응답 시트1`에 한 줄씩 쌓인다.
   - 머리글(1행): `타임스탬프 | 이름 (서재 이름) | 책 제목 | 지은이 | 표지 사진 주소 (선택) | 들려주고 싶은 이야기 | 들려주고 싶은 문장 (선택) | 독후모임`
   - **H열 `독후모임`은 구글폼 문항이 아니라 사람이 직접 적는 칸**이다(2026-12-24 추가). 같은 모임 이름을 적은 행끼리 `독후모임` 탭에서 묶이고, H열이 비어 있으면 책 제목이 같아도 어느 모임에도 나오지 않는다. `parseGviz()`가 H열 머리글 `독후모임`을 찾아 `item.group`에 담는다.
   - 시트는 구글폼이 만든 `Form_Responses` 테이블(머리글 1행 + 데이터 행)이다. 응답은 테이블의 다음 빈 행에 쌓인다.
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
  - 교보문고 표지 주소 예: `https://contents.kyobobook.co.kr/sih/fit-in/400x0/pdt/9791199849303.jpg?t=2996834`

## 문구·구성 바꾸기

- 히어로 문구·안내 문구는 `index.html`의 `<section class="hero">`와 `empty-state` 블록, 글쓰기 보드의 문구는 `write/index.html`에 있다.
- 확정 문구(2026-12-24): 5번 칸 **들려주고 싶은 이야기** — "이 책을 읽으며 스친 생각이나 나누고 싶은 이야기를 편하게 적어 주세요." / 6번 칸 **들려주고 싶은 문장** — "책 속에서 오래 남은 문장을 그대로 옮겨 적어 주세요. (쪽수도 함께 적으면 좋아요)" / 표지 — "책 표지 링크를 복사해서 올리세요." + 복사 방법(PC: 표지 우클릭 → ‘이미지 주소 복사’ / 폰: 표지 길게 누르기 → ‘이미지 주소 복사’).
- 0건일 때 보이는 예시는 `index.html`의 `EXAMPLES` 배열.
- 색·글꼴은 `:root` 변수(`--navy:#00316B`, `--blue:#0058A7`, `--teal:#0086B1`, `--sans`, `--serif`).
- 문항 제목을 바꾸면 `parseGviz()`의 라벨 탐색 키워드(`타임스탬프`, `서재`/`이름`, `책제목`/`제목`, `지은이`/`저자`, `표지`, `이야기`/`소감`/`리뷰`, `문장`)가 자동으로 찾는다. 문항을 더하거나 바꾸면 키워드·`HEADER_TEXTS`도 함께 손본다.
- 글쓰기 보드의 `entry.*` 이름은 폼 문항에 붙은 번호라 **문항을 지우고 새로 만들면 번호가 바뀐다**. 문항을 새로 만들면 `write/index.html`의 `<input name="entry.…">`와 `reading/index.html`의 `parseGviz()` 열 매핑을 함께 손본다.
- 사람은 **이름 문자열**로 묶는다. 같은 사람이 이름을 다르게 적으면 다른 서재가 되고, 시트에서 이름을 고치면 페이지에도 반영된다.

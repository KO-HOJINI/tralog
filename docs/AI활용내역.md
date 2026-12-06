# AI 활용 내역 (결과보고서용)

평가기준 5번 "AI 활용 명시 및 적절성(10점)"을 위해 정리. 사용 도구: Claude Code(Anthropic).
코드에서는 `※ AI 도움` 주석으로 같은 위치를 표시했다. 목록을 다시 뽑으려면 프로젝트 폴더에서:

```
grep -rn "AI 도움" server client/src --include=*.js --include=*.ts --include=*.tsx --include=*.css --exclude-dir=node_modules --exclude-dir=assets
```

## 보고서에 쓸 때 주의

- 평가기준은 "핵심 기능을 AI에게 맡기지 않고 본인이 직접 구현했는지"를 본다. 아래 표는 코드에 표시한 **강의 범위 밖 기법**만 모은 것이고, 이번 학기 서버 전체와 `client/src/api`, 훅 분리 작업도 Claude Code와 함께 작성했다.
- 보고서에는 **실제로 누가 무엇을 했는지 사실대로** 적는다. 예) 설계(스키마, API, 권한표)와 계획서는 팀이 정하고, 코드 작성과 검토에 AI를 썼다면 그대로 쓰고, 직접 이해하고 수정한 부분을 구체적으로 적는다.
- 발표 코드 리뷰에서 질문받을 수 있으니 표의 항목은 무엇을 하는 코드인지 설명할 수 있어야 한다.

## 이번 학기 서버 (server/)

| 위치 | 강의 범위 밖이라 AI 도움을 받은 내용 |
|---|---|
| app.js | `express.json`의 `limit` 옵션(사진 Base64 크기), `app.use`에 경로 배열, `res.sendFile`로 React 화면 제공 |
| middlewares/checkScheduleAccess.js | 허용 역할을 받아 미들웨어를 만들어 돌려주는 함수 형태 |
| middlewares/errorHandler.js | 몽구스 에러 이름(ValidationError, CastError)과 중복 키 코드 11000을 상태 코드로 변환 |
| controllers/authController.js | 로그인 입력의 `typeof` 검사(객체로 DB 조건을 바꾸는 요청 차단), 쿠키 `sameSite` 옵션 |
| controllers/scheduleController.js, adminController.js | 배열 안 필드로 찾는 점 표기 조건 `"companions.user"` |
| controllers/placeController.js | 시간 형식 정규식, 서버에서 `fetch`로 네이버 검색 API 호출과 응답 변환 |
| scripts/createAdmin.js | `process.argv`로 명령줄 인자 받기 |
| tests/smoke.js | 테스트 파일 전체 |
| public/css/admin.css | React(Tailwind, DaisyUI) 디자인 값을 일반 CSS로 옮김 |

강의 실습 코드에는 안 나오지만 자바스크립트 기본 문법이라 표시하지 않은 것: 배열 `filter`, `map`, `includes`, `sort`, `find`, 삼항 연산자, 전개 구문(`...`), 템플릿 문자열. 질문받으면 설명할 수 있게 `docs/코드설명.md`에 정리했다.

강의 코드를 그대로 따른 부분(표시 안 함): Express 라우터와 컨트롤러 구조(ch6, ch9), express-async-handler와 에러 미들웨어(ch7), Mongoose 스키마와 CRUD(ch8, ch9), EJS와 include(ch10), 폼과 method-override(ch11), bcrypt(ch12), JWT 쿠키와 로그인 확인 미들웨어(ch13), insertMany(blog/seed.js).

## 지난학기 React (client/src, 지난학기 표시 그대로)

| 위치 | 내용 |
|---|---|
| App.tsx | History API(pushState/popstate)로 브라우저 뒤로가기 연동 |
| auth/LoginPage.tsx | 로그인/회원가입 카드 높이 애니메이션 |
| auth/RegisterForm.tsx | 비밀번호 규칙 정규식(전방탐색) |
| mymap/InteractiveMap.tsx | GeoJSON을 SVG로 그리는 d3 투영, 본토/섬 분리, 대표사진 패턴 |
| mymap/MyMapPage.tsx, hooks/useMapHistory.ts | useCallback, setTimeout(0), isMounted 패턴 |
| schedule/hooks/useNaverMap.ts | 파일 전체 (네이버 지도 SDK 로드, 마커, 경로) |
| schedule/hooks/useSchedule.ts, useCompanion.ts | useCallback으로 의존성 문제 해결, isMounted 패턴 |
| schedule/timeline/TimelineSection.tsx | 네이버 지도 길찾기 링크 형식 |
| schedule/header/PhotoUploadModal.tsx, api/photos.ts | FileReader로 이미지를 Base64로 변환 |
| styles/index.css | DaisyUI 테마 설정 |

## 이번 학기에 React에서 바뀐 부분

| 위치 | 내용 |
|---|---|
| client/src/api/ | 지난학기 서버 호출을 이번 학기 서버에 맞춰 한 폴더로 모음 (Claude Code와 함께 작성) |
| schedule/hooks/useTimeline.ts, useAccountBook.ts | 지난학기 감점(컴포넌트에 fetch 핸들러 과밀) 보완을 위해 서버 호출을 훅으로 분리. isMounted 패턴 |
| schedule/hooks/useNaverMap.ts | 처음 열 때 모든 장소가 보이게 지도 범위 조정 |
| dashboard/hooks/useScheduleList.ts | 대시보드 일정 목록의 서버 호출과 D-Day 계산을 훅으로 분리, 일정 검색 연결 |
| schedule/hooks/useSchedule.ts, useCompanion.ts | isMounted 값을 함수로 넘겨 화면을 떠난 뒤 setState가 실제로 막히게 수정, 일정 복사 연결 |

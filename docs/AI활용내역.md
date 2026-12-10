# AI 활용 내역 (결과보고서용)

평가기준 5번 "AI 활용 명시 및 적절성(10점)"을 위해 정리. 사용 도구: Claude Code(Anthropic).
코드에서는 `※ AI 도움` 주석으로 같은 위치를 표시했다. 목록을 다시 뽑으려면 프로젝트 폴더에서:

```
grep -rn "AI 도움" server client/src --include=*.js --include=*.ts --include=*.tsx --include=*.css --exclude-dir=node_modules --exclude-dir=assets
```

## 보고서에 쓸 때 주의

- 평가기준은 "핵심 기능을 AI에게 맡기지 않고 본인이 직접 구현했는지"를 본다. 아래 표는 코드에 표시한 **강의 범위 밖 기법**과 **강의 범위지만 혼자 짜기 어려웠던 부분**을 모은 것이고, 이번 학기 서버 전체와 `client/src/api`, 훅 분리 작업도 Claude Code와 함께 작성했다.
- 보고서에는 **실제로 누가 무엇을 했는지 사실대로** 적는다. 예) 설계(스키마, API, 권한표)와 계획서는 팀이 정하고, 코드 작성과 검토에 AI를 썼다면 그대로 쓰고, 직접 이해하고 수정한 부분을 구체적으로 적는다.
- 발표 코드 리뷰에서 질문받을 수 있으니 표의 항목은 무엇을 하는 코드인지 설명할 수 있어야 한다.

## 이번 학기 서버 (server/)

코드 주석에도 같은 형식(`※ AI 도움 - 무엇` 다음 줄에 `이유: …`)으로 적었다.

### 강의 범위 밖이라 AI 도움을 받은 부분

| 위치 | 내용 | 이유 (하려던 것과 막힌 점) |
|---|---|---|
| app.js | `express.json`, `express.urlencoded`의 `limit` 옵션 | 사진을 Base64 글자로 보내려 했는데 기본 크기 제한(100kb)을 늘리는 방법을 몰랐음 |
| middlewares/checkScheduleAccess.js | 허용 역할을 받아 미들웨어를 돌려주는 함수 형태 | 라우터마다 권한 검사를 복사하지 않고 한 곳에서 하고 싶었는데 고정된 미들웨어만 배움 |
| middlewares/errorHandler.js | 몽구스 에러 이름과 중복 키 코드 11000 구분, `Object.values`로 검증 메시지 모으기 | 잘못된 id를 보내면 500이 나서 404로 바꾸고 싶었는데 몽구스 에러를 구분하는 방법을 몰랐음 |
| middlewares/errorHandler.js | `req.originalUrl`로 관리자 화면 요청 구분 | React에는 JSON, 관리자 화면에는 에러 화면을 보여 주고 싶었는데 요청 주소로 나누는 방법을 몰랐음 |
| controllers/authController.js, scheduleController.js `addCompanion` | 로그인, 회원가입, 일행 초대 입력의 `typeof` 검사 | 아이디 자리에 객체(`{ "$ne": null }`)를 보내면 DB 검색 조건이 바뀌는 문제를 검토 중 알게 되어 막는 방법을 물어봄 |
| controllers/authController.js | 쿠키 `sameSite` 옵션 | 다른 사이트에서 관리자 삭제 폼을 몰래 보내는 걸 막고 싶었는데 강의는 httpOnly까지만 다룸 |
| controllers/scheduleController.js, adminController.js | 점 표기 조건 `"companions.user"` | 내가 일행으로 들어간 일정을 찾고 싶었는데 배열 안을 찾는 방법을 몰랐음 |
| controllers/placeController.js | 시간 형식 정규식 | 25:99 같은 시간이 저장되지 않게 하고 싶었는데 정규식을 직접 짜기 어려웠음 |
| controllers/placeController.js | 서버에서 `fetch`로 네이버 검색 호출 | 검색 키를 브라우저에 노출하지 않으려 했는데 서버에서 외부 API를 부르는 방법을 몰랐음 |
| scripts/createAdmin.js | `process.argv`, `process.exitCode` | 관리자 등록 화면을 열어 두지 않고 명령어로 만들고 싶었는데 명령줄 값을 받는 방법을 몰랐음 |
| models/*.js | `mongoose.Schema.Types.ObjectId`, 일행 내장 배열(`companions`), id를 `String()`으로 바꿔 비교 | 일정과 회원, 장소를 연결하고 싶었는데 강의 스키마는 String, Number, Date만 다뤘음 |
| views/admin/users.ejs, schedules.ejs | `confirm()` 삭제 확인창, `toLocaleDateString`, `aria-label`/`role`, `String()` 비교, 구조 분해 forEach | 실수로 누른 삭제를 한 번 더 묻고 날짜를 읽기 쉽게 보이고 싶었는데 강의 EJS에는 없는 방법이었음 |
| views/admin/login.ejs, include/_tabs.ejs | `role="alert"`, `aria-label`, `aria-current` | 화면 읽기 프로그램에서도 오류 문구와 지금 탭을 알 수 있게 하고 싶었음 |
| tests/smoke.js | 테스트 파일 전체 | 고칠 때마다 Postman으로 76개 요청을 다시 보내기 어려웠고 테스트 작성은 강의에 없음 |
| public/css/admin.css | Tailwind 디자인 값을 일반 CSS로 | 관리자 화면을 사용자 화면과 같은 느낌으로 만들고 싶었는데 바꾸는 방법을 몰랐음 |

### 강의에 있는 문법이지만 혼자 짜기 어려워 AI 도움을 받은 부분

| 위치 | 내용 | 이유 (하려던 것과 막힌 점) |
|---|---|---|
| middlewares/checkScheduleAccess.js `getRole` | 주인, 일행, 관리자 순서로 역할 판단 | 계획서 권한표를 코드로 옮기려 했는데 일행 배열에서 내 역할을 찾는 데서 막힘 |
| controllers/adminController.js `loginAdmin` | try/catch로 잡아 로그인 화면에 메시지 다시 표시 | 비밀번호가 틀리면 에러 화면 대신 로그인 화면에 안내를 띄우고 싶었음 |
| controllers/adminController.js `getDashboard`, mapController.js `getMap` | 지역별 개수, 방문 여부 집계 | find만으로 지역마다 개수를 모으는 방법이 떠오르지 않았음 |
| controllers/scheduleController.js `addCompanion` | 일행 배열을 복사해 고친 뒤 통째로 저장 | 있으면 권한만 바꾸고 없으면 추가하고 싶었는데 배열 값 하나를 고치는 방법을 몰랐음 |
| controllers/scheduleController.js `copySchedule` | `map`으로 새 일정 id를 붙여 `insertMany` | 장소를 새 일정에 복사하려 했는데 schedule만 바꿔 여러 개 저장하는 방법을 몰랐음 |
| controllers/scheduleController.js `deleteScheduleCascade` | 연쇄 삭제 (하위 문서는 강의 ch9의 `deleteMany`) | 일정을 지워도 장소, 지출, 사진이 남았는데 MongoDB가 자동으로 지우지 않는다는 걸 몰랐음 |
| controllers/photoController.js `deletePhotoAndCover` | 사진을 지울 때 그 사진을 쓰던 대표사진도 정리 | 대표사진은 복사본이라 원본을 지워도 지도에 남았는데, 같은 사진이 남았는지 확인해 지우는 방법을 몰랐음 |
| utils/pick.js | 허용한 필드만 받기 | req.body를 그대로 넣으면 owner까지 바뀔 수 있다는 걸 검토 중 알게 되어 막는 방법을 물어봄 |
| controllers/photoController.js `canDeletePhoto` | 일정 사진과 개인 사진 삭제 권한 구분 | 일정 없는 개인 사진은 checkScheduleAccess로 확인할 수 없었음 |

강의 실습 코드에는 안 나오지만 자바스크립트 기본 문법이라 표시하지 않은 것: 배열 `filter`, `map`, `includes`, `sort`, `find`, 삼항 연산자, 전개 구문(`...`), 템플릿 문자열. 질문받으면 설명할 수 있게 `docs/코드설명.md`에 정리했다.

강의 코드를 그대로 따른 부분(표시 안 함): Express 라우터와 컨트롤러 구조(ch6, ch9), express-async-handler와 에러 미들웨어(ch7), Mongoose 스키마와 CRUD, deleteMany(ch8, ch9), EJS와 include(ch10), 폼과 method-override(ch11), bcrypt(ch12), JWT 쿠키와 로그인 확인 미들웨어(ch13), insertMany(blog/seed.js), 관리자 로그인과 로그아웃, 관리자 화면 CRUD(ch15).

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

| 위치 | 내용 | 이유 (하려던 것과 막힌 점) |
|---|---|---|
| client/src/api/client.ts | 파일 전체 (제네릭 `request<T>`, `ApiError`, 쿠키 전송, 401 처리) | 흩어진 fetch를 이번 학기 서버에 맞춰 한 곳으로 모으려 했는데 쿠키를 보내는 방법과 응답 타입 지정을 몰랐음 |
| client/src/api/ 나머지 | 서버 주소별 호출 함수 | 위 request()를 쓰는 짧은 함수들 (Claude Code와 함께 작성) |
| schedule/hooks/useTimeline.ts, useAccountBook.ts | 서버 호출을 훅으로 분리, isMounted | 지난학기 감점(컴포넌트에 fetch 핸들러 과밀)을 고치려 했는데 훅으로 옮기는 방법을 몰랐음 |
| schedule/hooks/useTimeline.ts | 장소 카드 비용 태그 복원 | 다시 들어와도 카드에 비용이 보이게 하고 싶었는데 가계부 데이터로 되살리는 방법을 몰랐음 |
| dashboard/hooks/useScheduleList.ts | 훅 분리, 검색어가 바뀌면 다시 불러오기 | 같은 감점을 고치고 서버에만 있던 일정 검색을 화면에 연결하고 싶었음 |
| schedule/hooks/useNaverMap.ts | 처음 열 때 모든 장소가 보이게 지도 범위 조정 | 장소가 지도 밖에 있어 안 보이는 문제를 고치고 싶었음 (파일 전체가 지난학기 AI 도움) |
| schedule/hooks/useSchedule.ts, useCompanion.ts | isMounted가 실제로 동작하게 수정, 일정 복사 연결 | 코드 검토에서 지난학기 isMounted가 동작하지 않는다는 걸 알게 됨 |

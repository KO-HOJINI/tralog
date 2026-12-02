# Tralog 서버

Express 5 + MongoDB(Mongoose) 백엔드. React 사용자 화면(`/api`)과 EJS 관리자 화면(`/admin`)을 한 서버에서 제공한다.

## 실행

```
npm install
cp .env.example .env        # DB_CONNECT, JWT_SECRET 채우기 (네이버 키는 장소 검색에만 필요)
npm run create-admin -- <아이디> <비밀번호>   # 관리자 계정 (이미 있는 아이디면 권한만 admin으로)
npm run dev                 # nodemon, http://localhost:3000
npm test                    # 스모크 테스트 (tralog_test DB를 비우고 사용, 실제 DB는 건드리지 않음)
```

## 공통 규칙

- 구조: `routes` → `middlewares` → `controllers`(express-async-handler) → `models`
- 에러: 컨트롤러에서 `throw httpError(상태코드, "메시지")` → `errorHandler`가 API는 `{ title, message }` JSON, 관리자 화면은 `error.ejs`로 응답
  - 몽구스 검증 실패 400, 잘못된 id 404, 중복 키 409로 자동 변환
- 로그인: `/api/auth/login`이 JWT를 httpOnly 쿠키 `token`에 담음. `checkLogin`이 검증해 `req.user = { id, username, role }`
- 일정 권한: `checkScheduleAccess(허용 역할 목록, 모델?)` 한 곳에서 판단. 역할은 `owner | edit | read | admin`
  - 장소·가계부·사진처럼 `:id`가 일정이 아니면 모델을 넘김 → 그 문서의 `schedule`로 권한 확인, 문서는 `req.doc`
- 요청 본문은 `pick(req.body, 필드목록)`으로 허용한 필드만 저장 (`schedule`, `owner` 변경 방지)

## API

| 기능 | 메서드 · 주소 | 권한 |
|---|---|---|
| 회원가입 | POST /api/auth/register | 누구나 (중복 409) |
| 로그인 / 로그아웃 | POST /api/auth/login, /api/auth/logout | 누구나 |
| 내 정보 (계획서 외 추가) | GET /api/auth/me | 로그인 |
| 일정 목록 · 검색 | GET /api/schedules, ?q=제목·지역 | 내 일정 + 공유받은 일정 |
| 일정 생성 | POST /api/schedules | 로그인 |
| 일정 상세 | GET /api/schedules/:id → `{ schedule, myRole, companions, places, expenses, photos }` | 주인 · 일행 · 관리자 |
| 일정 수정 | PUT /api/schedules/:id | 주인 · 편집 일행 |
| 일정 삭제 | DELETE /api/schedules/:id | 주인 · 관리자 (장소·가계부·사진 함께 삭제) |
| 장소 추가 | POST /api/schedules/:id/places | 주인 · 편집 일행 |
| 장소 수정 · 삭제 | PUT · DELETE /api/places/:id | 주인 · 편집 일행 |
| 장소 검색 (네이버) | GET /api/places/search?query= | 로그인 |
| 지출 추가 | POST /api/schedules/:id/expenses | 주인 · 편집 일행 |
| 지출 삭제 | DELETE /api/expenses/:id | 주인 · 편집 일행 |
| 일행 초대 · 권한 변경 | POST /api/schedules/:id/companions `{ username, role }` | 주인 |
| 일행 해제 | DELETE /api/schedules/:id/companions/:userId | 주인 |
| 일정 복사 | POST /api/schedules/:id/copy | 주인 · 일행 (장소만 복사) |
| 사진 업로드 | POST /api/photos `{ scheduleId?, region, imageData }` | 일정 사진: 주인 · 편집 일행 / `scheduleId` 없으면 개인 사진 |
| 사진 삭제 | DELETE /api/photos/:id | 일정 사진: 주인 · 편집 일행 / 개인 사진: 올린 사람 |
| 나만의 지도 | GET /api/map → `{ regions: [{ region, count, visited }], covers }` | 로그인 |
| 지역 사진 (계획서 외 추가) | GET /api/map/:region → `{ region, photos: [{ _id, imageData, schedule, canDelete }], coverImage }` | 로그인 (내 일정 사진 + 내 개인 사진) |
| 대표사진 등록 · 교체 | PUT /api/map/covers/:region `{ imageData }` | 로그인 |

## 관리자 화면

`/admin/login` → `/admin`(대시보드) · `/admin/users` · `/admin/schedules`. 회원 권한 변경(`PUT /admin/users/:id`, 일반 회원 ↔ 관리자, 자기 자신 제외)과 삭제는 폼 POST + `?_method=PUT`·`?_method=DELETE`(method-override).
회원 삭제 시 그 회원의 일정과 하위 데이터, 대표사진을 지우고 다른 일정의 일행 목록에서도 뺀다.

## React 화면 (`../client`)

```
cd ../client
npm install
npm run dev     # http://localhost:5173, /api는 3000번 서버로 프록시 (서버를 먼저 켜기)
npm run build   # 결과를 server/public에 씀 → npm start 한 서버가 http://localhost:3000 에서 바로 제공
```

서버 호출은 모두 `client/src/api/`에 모여 있다. 네이버 지도는 NCP 콘솔의 Web 서비스 URL에 접속 주소(`http://localhost:3000` 등)가 등록돼 있어야 뜬다.

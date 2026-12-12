# HANDOFF

## 목표
지난학기(크로스플랫폼프로그래밍2) Tralog React 프론트에 이번 학기 고급웹프로그래밍 백엔드(Express + MongoDB)를 새로 만들어 기말 프로젝트로 제출. 발표 2026-12-15(16주차).

## 완료
- 지난학기 기능 전체 시연 + 대표사진 수정 [C]: 테스트 DB에서 두 계정으로 지난학기 기능(회원가입·로그인 오류, 일정 생성·수정·여러 날·복사·삭제, 장소 검색·추가·메모·비용·시간·삭제·길찾기, 가계부, 일행 읽기/편집 권한·해제, 사진 업로드, 나만의 지도 히스토리·갤러리·대표사진·직접 추가, 달성률, 일정 검색, 로그아웃)을 Playwright(Edge)로 직접 써 보고 모두 동작 확인. 다른 점 하나만 고침: 대표사진으로 쓰던 사진을 지우거나 일정을 지우면 지도에 지운 사진이 남던 것 → `photoController.deletePhotoAndCover`로 대표사진도 함께 지움(지난학기 동작), 스모크에 확인 추가
- 결과보고서에 대표사진 수정 반영 [C]: 13번 ERD 메모, 14번 photos 삭제 규칙, 19번 사진 삭제 설명, 21번 연쇄 삭제 코드(`deletePhotoAndCover` 반복문), 38번 문제 해결 표에 한 줄 추가, 자동 점검 74개 -> 76개(3, 6, 12, 33, 34번). `docs/코드설명.md`에도 반영, PDF 다시 저장. 사용자가 시연 사진 출처 슬라이드를 빼서 43장
- 발표 준비 [C]: 결과보고서 표지 뺀 모든 장에 쪽 번호(PowerPoint 슬라이드 번호), PDF 다시 저장. `docs/발표대본.md`에 장별 대본 초안: 5분 = 말하기 약 2분 40초 + 시연영상 2분, 1, 3, 11, 21, 23(영상), 34, 38, 42번만 발표하고 나머지는 번호+Enter로 넘김
- Gemini 피드백 반영 [C]: 코드는 `utils/deleteAll.js`를 지우고 강의(ch9) `deleteMany`로 바꿈(스모크 76개 통과), 강의 밖 코드에 `※ AI 도움` 추가(ObjectId 모델, errorHandler originalUrl/Object.values, deletePhotoAndCover, typeof 2곳, exitCode, EJS confirm/toLocaleDateString/aria), EJS 첫 줄 `<%# %>` 주석은 HTML 주석으로, 주석의 챕터 표기 모두 제거. 결과보고서: 3쪽 지난학기 비교(Express 5, 일행 역할 있었음), 4쪽 PR 일부 달성, 5, 21쪽 deleteMany, 7~9쪽 AI 표 15곳/9곳, 15~19쪽 사실 정정과 (추가) 표시, 26, 27쪽 화면 설명, 33쪽 GitHub 브랜치 주소, 35~39쪽 smoke.js와 같은 입력값(객체 로그인은 username), 40쪽 계획서 주차, 43쪽 AI 문구, 한 글자 줄바꿈 정리, PDF 다시 저장. 코드설명/발표대본/AI활용내역도 정정
- 시연영상 [C]: `docs/시연영상.mp4`(1분 52초, 1920x1080, 소리 없음, 장면마다 화면 위 자막). 테스트 DB `tralog_test`에 시연 데이터(minjun/jaehyun/waksu/admin)를 넣고 Playwright로 브라우저를 조작하며 Chrome 화면을 프레임으로 받아 ffmpeg로 합침. 순서: 로그인 -> 대시보드, 검색 -> 일정 상세 -> 편집에서 광안리해수욕장 추가 -> 일행 초대(김재현 편집, 김왁수 읽기) -> 가계부 -> 나만의 지도에서 부산 사진 올리고 대표사진 -> 김왁수로 읽기 전용 확인과 복사 -> 관리자 EJS. 입력, 로그인, 로딩 구간은 1.3~4배속. 영상은 용량 때문에 git에 넣지 않음

## 진행 중
- 없음

## 남은 일
- 김재현에게 `server/README.md` 공유 → 김재현 담당 API(회원가입·가계부·사진·지도·검색·관리자 EJS)는 이미 구현돼 있으니 검토·Postman 테스트·보완으로 역할 조정 필요(사용자와 김재현이 결정)
- 실제 DB(tralog)에 관리자 계정 만들기: `cd server; npm run create-admin -- <아이디> <비밀번호>`
- (보류) 좁은 화면에서 일행 "추가" 버튼·가계부 입력칸이 눌림(지난학기부터 있던 레이아웃). 주소창 해시를 직접 바꾸면 화면이 안 바뀜(기존 동작)
- 결과보고서 최종 검토 후 PDF로 다시 저장해 제출(pptx를 고치면 PDF도 다시 만들 것)
- 발표(16주 12/15): 대본 다듬기, 결과보고서 23번 장에 `docs/시연영상.mp4` 넣기(PowerPoint 삽입 > 비디오, 슬라이드 쇼에서 자동 재생 권장)

## 결정과 이유
- 연쇄 삭제는 강의 ch9의 `deleteMany` 사용(사용자 결정 2026-12-11). 강의에 있는 걸 돌아가지 않기 위해. 관리자 EJS의 강의 밖 문법(confirm, aria 등)은 지우지 않고 `※ AI 도움`으로 표시만(삭제 확인과 접근성 유지). 코드 주석에는 강의 챕터를 적지 않고, 보고서 42쪽 강의-프로젝트 대응표에만 남김
- 하이브리드: 사용자 화면은 기존 React 재사용, 관리자 화면만 EJS. 평가기준의 EJS 렌더링 점수 + 지난 작업 활용
- DB는 MongoDB Atlas + Mongoose: 강의자료(ch8~9)에 있는 DB가 이것뿐이고, 지난학기 MySQL 서버와 달라야 재평가 위험이 줄어듦. 접속 주소는 ch13 실습 클러스터, DB 이름 `tralog`(테스트는 `tralog_test`)
- Express 5(계획서대로). 강의 실습 코드(ch13)는 Express 4지만 ch6은 최신 설치. React는 주소 `#` 뒤로만 페이지를 바꿔서 서버는 `/`만 받음 → `express.static`으로 충분해 sendFile 처리는 지움(사용자 결정 2026-12-08)
- 에러 응답은 ch7 강의 형식 `{ title, message }` (사용자 결정, 계획서의 `{ message }`를 포함)
- 권한 판단은 `checkScheduleAccess(허용 역할 배열, 모델?)` 한 곳. 장소·가계부·사진은 문서의 schedule로 권한 확인. 관리자는 API에서 일정 조회·삭제만 가능(계획서 권한표)
- 서버는 강의 코드 방식만 사용(사용자 결정): 쿼리는 find·findOne·findById·create·findByIdAndUpdate({new:true})·findByIdAndDelete·sort·insertMany, 스키마는 type·required·unique·default·timestamps만. 검색·포함 여부·여러 개 삭제는 JS(filter·includes, `utils/deleteAll.js`)로, enum·범위·형식 검증은 컨트롤러 if문(400)으로. 몽구스는 강의와 같은 8.x(9.x는 {new:true} 경고)
- 사진의 schedule은 선택 항목(사용자 결정): 나만의 지도 갤러리에서 일정 없이 올린 사진은 개인 사진(올린 사람만 보고 지움). 지역 사진은 `GET /api/map/:region`
- 로그인 쿠키에 sameSite: "lax" 추가(사용자 결정): 관리자 삭제 폼이 다른 사이트에서 몰래 제출되는 것 방지. 강의 밖이라 AI 도움 표시
- AI 도움 표시 기준(사용자 결정 2026-12-08): 강의에 없는 것 + 강의에 있어도 학생이 짜기 어려워 보이는 것. 표시 다음 줄에 `이유:`로 하려던 것과 막힌 점을 적음. 지난학기 React 표시는 그대로
- 서버 코드는 강의 코드처럼 보이게 정리: 주석의 가운뎃점 대신 쉼표, `?.`·`??` 대신 `req.body || {}` 구조 분해, `!(x >= 0)` 대신 isNaN
- 화면은 PC 우선, 모바일 대응은 보류(사용자 결정 2026-12-02)
- React 빌드 결과(`server/public/index.html`, `assets/`)는 커밋(사용자 결정): 서버만 받아도 화면이 뜨게
- `GET /api/auth/me` 추가(계획서 외): httpOnly 쿠키라 React가 새로고침 후 로그인 상태를 알 방법이 필요
- 일정 상세에 photos와 myRole 포함: 사진 목록 API가 계획서에 없고, 읽기 일행 편집 버튼 숨김에 필요
- 관리자 계정은 `scripts/createAdmin.js`로 생성(ch12처럼 등록 라우트를 열어 두지 않기 위해)
- 관리자 화면 디자인: React와 같은 토큰(Noto Sans KR·Urbanist 로고, 주색 #0d9488, 둥근 흰 박스·알약 버튼, 민트 요약 카드, 회색 탭), CSS는 `public/css/admin.css` 하나

## 주의점
- 사용자 지시: 모든 계획·코드는 강의자료(`C:\Users\KMinJ\Documents\건국대학교\3학년_2026\고급웹프로그래밍\강의자료`) 범위를 벗어나면 안 됨. 남은 강의 밖 요소: 점 표기 필터(`{"companions.user": id}`), 서버의 fetch(네이버 중계, fetch 자체는 ch02) — 보고서에서 설명 필요. 강의 밖 코드는 서버 주석에 `※ AI 도움 - …`으로 표시함(사용자 지시: 강의자료에 없는 건 표시. 지난학기 React 주석은 그대로)
- 평가기준: 타 과목에서 평가받은 작품은 재평가 불가(0점 위험). 지난학기 `tralog-server`(Express+MySQL)는 재사용 금지, 새로 작성
- 지난학기 감점: 타입 미명시, 한 컴포넌트에 fetch 핸들러 과밀, 보고서의 데이터 흐름 설명 부족 → 이번에 보완
- 강의 PDF는 `pdftotext -enc UTF-8`로 한글이 뽑힘(띄어쓰기는 일부 사라짐). 코드 스크린샷은 텍스트로 안 나오므로 강의 실습 코드 `../ch08`~`../ch13` 폴더를 함께 참고
- 팀: 고민준(202220961), 김재현(202220987)
- `npm test`는 `tralog_test` DB를 매번 비움. 실제 DB 주소로 바꾸지 말 것
- 결과보고서 생성 스크립트·시연 데이터 넣기·캡처 스크립트는 임시 폴더(scratchpad)에만 있어 지워질 수 있음. 이후 수정은 pptx를 PowerPoint에서 직접 고치는 것을 기준으로 함. 테스트 DB의 보고서 시연 데이터는 2026-12-09 `npm test`로 지워짐(캡처를 다시 하려면 시연 데이터를 새로 넣어야 함)
- `docs/프로젝트 결과보고서 양식.pptx`는 사용자가 받은 양식 원본(커밋 안 함)
- `docs/지난학기/`(지난학기 보고서·피드백)는 사용자 결정으로 저장소에서 제외(`.gitignore`). 로컬에서 참고만 함

### 보류
- 없음

### 커밋 상태
- 원격: `origin` = github.com/KO-HOJINI/tralog (공개, 지난학기 저장소). 로컬 main → 원격 `2026-2-advanced-web` 브랜치로 push(사용자 결정 2026-12-09). 원격 main은 지난학기 코드(tralog-server 포함)라 건드리지 않음, 합치거나 강제 push 금지

## 다음 명령
- `cd server; npm install; npm test` (스모크)
- 화면 확인: `cd server; npm run dev` + `cd client; npm run dev` → http://localhost:5173

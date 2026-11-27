# HANDOFF

## 목표
지난학기(크로스플랫폼프로그래밍2) Tralog React 프론트에 이번 학기 고급웹프로그래밍 백엔드(Express + MongoDB)를 새로 만들어 기말 프로젝트로 제출. 발표 2026-12-15(16주차).

## 완료
- 프로젝트 계획서 확정: `docs/프로젝트 계획서_고민준_김재현.pptx`, 제출용 `docs/프로젝트 계획서_고민준_김재현.pdf` (15장, 양식 서식 유지) [C]
- 강의자료 ch0~ch14 전부 확인, 계획서 결정과 대조 완료 (method-override·bcrypt·JWT 쿠키 모두 강의 방식과 일치) [C]
- `server/` 전체 구현: 모델 6개, 미들웨어 4개(checkLogin·checkScheduleAccess·checkAdmin·errorHandler), 계획서 API 전부(김재현 담당분 포함), 관리자 EJS 4화면 + error.ejs, 관리자 생성 스크립트, 스모크 테스트 56개 통과. API 목록·공통 규칙은 `server/README.md` [C]

## 진행 중
- 없음

## 남은 일
- 김재현에게 `server/README.md` 공유 → 김재현 담당 API(회원가입·가계부·사진·지도·검색·관리자 EJS)는 이미 구현돼 있으니 검토·Postman 테스트·보완으로 역할 조정 필요(사용자와 김재현이 결정)
- GitHub 저장소 만들고 연결 → push (지금은 로컬 git만)
- 네이버 검색 API 키를 `server/.env`의 NAVER_CLIENT_ID·SECRET에 넣기 (없으면 /api/places/search가 500)
- 실제 DB(tralog)에 관리자 계정 만들기: `cd server; npm run create-admin -- <아이디> <비밀번호>`
- 14주: 지난학기 React(`2026_1st_Semester/Cross_Platform_Programming_2/project/Tralog`)를 `client/`로 복사, fetch를 `src/api/` 모듈로 정리, 빌드 결과를 `server/public/`에 두기. React가 기대하는 응답 형식과 다르면 서버 쪽을 맞춤
- 15주: Postman 통합 테스트, 결과보고서, 발표 자료

## 결정과 이유
- 하이브리드: 사용자 화면은 기존 React 재사용, 관리자 화면만 EJS. 평가기준의 EJS 렌더링 점수 + 지난 작업 활용
- DB는 MongoDB Atlas + Mongoose: 강의자료(ch8~9)에 있는 DB가 이것뿐이고, 지난학기 MySQL 서버와 달라야 재평가 위험이 줄어듦. 접속 주소는 ch13 실습 클러스터, DB 이름 `tralog`(테스트는 `tralog_test`)
- Express 5(계획서대로). 강의 실습 코드(ch13)는 Express 4지만 ch6은 최신 설치. React 새로고침 처리는 경로 문법 차이를 피하려고 마지막 `app.use`에서 index.html 전송
- 에러 응답은 ch7 강의 형식 `{ title, message }` (사용자 결정, 계획서의 `{ message }`를 포함)
- 권한 판단은 `checkScheduleAccess(허용 역할 배열, 모델?)` 한 곳. 장소·가계부·사진은 문서의 schedule로 권한 확인. 관리자는 API에서 일정 조회·삭제만 가능(계획서 권한표)
- 일정 수정은 findById + save(ch9): "종료일 ≥ 시작일" 검증이 문서 기준으로 돌게 하려고. 장소 수정은 findByIdAndUpdate(runValidators)
- `GET /api/auth/me` 추가(계획서 외): httpOnly 쿠키라 React가 새로고침 후 로그인 상태를 알 방법이 필요
- 일정 상세에 photos와 myRole 포함: 사진 목록 API가 계획서에 없고, 읽기 일행 편집 버튼 숨김에 필요
- 관리자 계정은 `scripts/createAdmin.js`로 생성(ch12처럼 등록 라우트를 열어 두지 않기 위해)
- 관리자 화면 디자인: Bootstrap 대신 `public/css/admin.css` 하나, IBM Plex Sans KR, 대시보드는 요약 문장 + 지역별 막대

## 주의점
- 사용자 지시: 모든 계획·코드는 강의자료(`C:\Users\KMinJ\Documents\건국대학교\3학년_2026\고급웹프로그래밍\강의자료`) 범위를 벗어나면 안 됨. 강의 범위 밖으로 쓴 것: populate, countDocuments, $or·$regex·$pull, fetch(네이버 중계), select:false — 보고서에서 설명 필요
- 평가기준: 타 과목에서 평가받은 작품은 재평가 불가(0점 위험). 지난학기 `tralog-server`(Express+MySQL)는 재사용 금지, 새로 작성
- 지난학기 감점: 타입 미명시, 한 컴포넌트에 fetch 핸들러 과밀, 보고서의 데이터 흐름 설명 부족 → 이번에 보완
- 강의 PDF는 `pdftotext -enc UTF-8`로 한글이 뽑힘(띄어쓰기는 일부 사라짐). 코드 스크린샷은 텍스트로 안 나오므로 강의 실습 코드 `../ch08`~`../ch13` 폴더를 함께 참고
- 팀: 고민준(202220961), 김재현(202220987)
- `npm test`는 `tralog_test` DB를 매번 비움. 실제 DB 주소로 바꾸지 말 것
- `docs/지난학기/`(지난학기 보고서·피드백)는 사용자 결정으로 저장소에서 제외(`.gitignore`). 로컬에서 참고만 함

### 커밋 상태
- 로컬 git만 사용(main). GitHub 원격 없음

## 다음 명령
- `cd server; npm install; npm test` → 통과 확인 후 React `client/` 연결 작업

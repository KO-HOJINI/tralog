# HANDOFF 완료 이력

- 프로젝트 계획서 확정: `docs/프로젝트 계획서_고민준_김재현.pptx`, 제출용 `docs/프로젝트 계획서_고민준_김재현.pdf` (15장, 양식 서식 유지) [C]
- 강의자료 ch0~ch14 전부 확인, 계획서 결정과 대조 완료 (method-override·bcrypt·JWT 쿠키 모두 강의 방식과 일치) [C]
- 평가기준·지난학기 감점 보완 [C]: TimelineSection·AccountBookSection의 서버 호출을 useTimeline·useAccountBook 훅으로 분리(감점: 컴포넌트에 fetch 핸들러 과밀), 관리자 회원 권한 변경 폼(PUT, EJS 수정 폼, 스모크 4개 추가), 보고서용 `docs/데이터흐름.md`(감점: 데이터 흐름 서술 부족)·`docs/AI활용내역.md`(평가기준 5번), 지도 범위 여백 수정. 브라우저로 확인
- 코드 전체 검토 + 공부용 `docs/코드설명.md` 작성 [C]: 코드는 안 바꿈. 검토에서 나온 고칠 후보는 "### 보류" 참고
- 검토 수정 후보 7가지 반영 [C]: 대시보드 일정 검색창과 일정 화면 "복사" 버튼(서버 API를 화면에 연결), ScheduleList의 서버 호출과 D-Day 계산을 `useScheduleList` 훅으로 분리, useSchedule·useCompanion의 isMounted가 실제로 동작하게 수정, MapRecord 타입을 `api/types.ts`로 이동, errorHandler에 502 제목, 머리 주석 2곳 정정, AI 활용 내역에 JS 기본 문법 설명 추가

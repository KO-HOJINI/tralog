// pick.js - 요청 본문에서 허용한 필드만 꺼내기
// req.body에서 허용한 필드만 꺼냄 (schedule, owner 같은 필드를 요청으로 바꾸지 못하게)
// ※ AI 도움 - 허용 필드만 받는 처리
//   이유: req.body를 그대로 update에 넣으면 일정 주인(owner)까지 바뀔 수 있다는 걸 검토 중 알게 되어, 막는 방법을 도움받음
const pick = (obj, keys) => {
  const result = {};
  keys.forEach((key) => {
    if (obj && obj[key] !== undefined) {
      result[key] = obj[key];
    }
  });
  return result;
};

module.exports = pick;

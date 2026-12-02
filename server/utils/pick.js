// pick.js - 요청 본문에서 허용한 필드만 꺼내기
// req.body에서 허용한 필드만 꺼냄 (schedule, owner 같은 필드를 요청으로 바꾸지 못하게)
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

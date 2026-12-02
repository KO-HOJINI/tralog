// httpError.js - 상태 코드가 붙은 에러 만들기
// ch7 강의 방식(new Error + err.status)을 한 줄로 쓰기 위한 함수
const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

module.exports = httpError;

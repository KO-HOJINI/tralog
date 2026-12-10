// httpError.js - 상태 코드가 붙은 에러 만들기
const httpError = (status, message) => {
  const err = new Error(message);
  err.status = status;
  return err;
};

module.exports = httpError;

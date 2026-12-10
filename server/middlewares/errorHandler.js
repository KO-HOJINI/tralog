// errorHandler.js - 에러 처리 미들웨어

const titles = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  409: "Conflict",
  413: "Payload Too Large",
  500: "Internal Server Error",
  502: "Bad Gateway",
};

// 모든 에러가 모이는 곳: API는 { title, message } JSON, 관리자 화면은 error.ejs
const errorHandler = (err, req, res, next) => {
  let status = err.status || err.statusCode || 500;
  let message = err.message;

  // 몽구스 에러를 상태 코드로 바꿈 (검증 실패 400, 잘못된 id 404, 중복 409)
  // ※ AI 도움 - 몽구스 에러 이름(ValidationError, CastError), 중복 키 코드 11000, Object.values로 검증 메시지 모으기
  //   이유: 잘못된 id를 보내면 500 에러가 나서 404로 바꾸고 싶었는데, 몽구스 에러를 구분하는 방법을 몰라 도움받음
  if (err.name === "ValidationError") {
    status = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(" ");
  } else if (err.name === "CastError") {
    status = 404;
    message = "잘못된 id입니다.";
  } else if (err.code === 11000) {
    status = 409;
    message = "이미 등록된 값입니다.";
  }

  if (status >= 500) {
    console.error(err);
    message = "서버 오류가 발생했습니다.";
  }

  const title = titles[status] || "Error";
  // 주소가 /admin으로 시작하면 EJS 에러 화면, 아니면 JSON
  // ※ AI 도움 - req.originalUrl로 관리자 화면 요청 구분
  //   이유: React에는 JSON, 관리자 화면에는 에러 화면을 보여 주고 싶었는데, 요청 주소로 나누는 방법을 몰라 도움받음
  if (req.originalUrl.startsWith("/admin")) {
    return res.status(status).render("error",{ title, message, status });
  }
  res.status(status).json({ title, message });
};

module.exports = errorHandler;

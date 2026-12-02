// checkLogin.js - API 로그인 확인 미들웨어

const jwt = require("jsonwebtoken");
require("dotenv").config();
const httpError = require("../utils/httpError");
const jwtSecret = process.env.JWT_SECRET;

// ch13 checkLogin을 API용으로 바꿈: 화면 이동(redirect) 대신 401 JSON을 보내면 React가 로그인 화면으로 이동
const checkLogin = (req, res, next) => {
  const token = req.cookies.token;
  if (!token) {
    return next(httpError(401, "로그인이 필요합니다."));
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    req.user = { id: decoded.id, username: decoded.username, role: decoded.role };
    next();
  } catch (error) {
    return next(httpError(401, "로그인이 만료되었습니다. 다시 로그인해 주세요."));
  }
};

module.exports = checkLogin;

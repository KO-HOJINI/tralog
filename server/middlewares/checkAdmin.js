// checkAdmin.js - 관리자 화면 접근 확인 미들웨어

const jwt = require("jsonwebtoken");
require("dotenv").config();
const jwtSecret = process.env.JWT_SECRET;

// 관리자 화면용 (ch13 checkLogin과 같은 흐름): 로그인 안 했거나 admin이 아니면 관리자 로그인 화면으로
const checkAdmin = (req, res, next) => {
  // 로그아웃 후 [뒤로 가기]로 이전 화면이 보이지 않게 캐시를 막음
  res.setHeader("Cache-Control", "no-cache, no-store, must-revalidate");
  const token = req.cookies.token;
  if (!token) {
    return res.redirect("/admin/login");
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    if (decoded.role !== "admin") {
      return res.redirect("/admin/login");
    }
    req.user = { id: decoded.id, username: decoded.username, role: decoded.role };
    next();
  } catch (error) {
    return res.redirect("/admin/login");
  }
};

module.exports = checkAdmin;

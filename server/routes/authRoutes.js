// authRoutes.js - 회원가입, 로그인 API 라우터

const express = require("express");
const router = express.Router();
const checkLogin = require("../middlewares/checkLogin");
const { registerUser, loginUser, logout, getMe } = require("../controllers/authController");

router.route("/register").post(registerUser);
router.route("/login").post(loginUser);
router.route("/logout").post(logout);
router.route("/me").get(checkLogin, getMe);

module.exports = router;

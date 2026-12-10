// authController.js - 회원가입, 로그인, 로그아웃

const asyncHandler = require("express-async-handler");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
require("dotenv").config();
const User = require("../models/userModel");
const httpError = require("../utils/httpError");
const jwtSecret = process.env.JWT_SECRET;

// 응답에 넣을 회원 정보 (비밀번호 제외)
const toUserJson = (user) => ({
  id: user._id,
  username: user.username,
  name: user.name,
  birth: user.birth,
  email: user.email,
  role: user.role,
});

// 아이디, 비밀번호를 확인하고 사용자 문서를 돌려줌 (API 로그인과 관리자 로그인이 함께 사용)
const findUserByLogin = async (username, password) => {
  // 문자열이 아닌 값(객체)으로 DB 검색 조건을 바꾸지 못하게 typeof로 확인
  // ※ AI 도움 - typeof 검사
  //   이유: 로그인에 { "$ne": null } 같은 객체를 보내면 비밀번호 없이 회원이 찾아지는 문제를 몰랐고, 검토 중 알게 되어 막는 방법을 도움받음
  if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
    throw httpError(400, "아이디와 비밀번호를 입력해 주세요.");
  }
  const user = await User.findOne({ username });
  if (!user) {
    throw httpError(401, "일치하는 사용자가 없습니다.");
  }
  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw httpError(401, "비밀번호가 일치하지 않습니다.");
  }
  return user;
};

// JWT를 만들어 httpOnly 쿠키에 담음
// sameSite: "lax" - 다른 사이트에서 보낸 POST 요청에는 쿠키가 실리지 않게 함
// ※ AI 도움 - 쿠키의 sameSite 옵션
//   이유: 다른 사이트에서 관리자 삭제 폼을 몰래 보내는 걸 막고 싶었는데, 강의의 쿠키 옵션은 httpOnly까지만 있어 도움받음
const setTokenCookie = (res, user) => {
  const token = jwt.sign({ id: user._id, username: user.username, role: user.role }, jwtSecret, {
    expiresIn: "1d",
  });
  res.cookie("token", token, { httpOnly: true, sameSite: "lax" });
};

//@desc Register user
//@route POST /api/auth/register
const registerUser = asyncHandler(async (req, res) => {
  // Express 5는 본문이 없으면 req.body가 undefined라서 || {}
  const { username, password, password2, name, birth, email } = req.body || {};
  // ※ AI 도움 - typeof 검사 (로그인과 같은 이유)
  //   이유: 아이디에 객체가 들어와 DB 검색 조건이 바뀌지 않게 문자열만 받고 싶었는데, 값의 종류를 확인하는 방법을 몰라 도움받음
  if (typeof username !== "string" || typeof password !== "string" || !username || !password) {
    throw httpError(400, "아이디와 비밀번호를 입력해 주세요.");
  }
  if (password2 !== undefined && password !== password2) {
    throw httpError(400, "비밀번호가 일치하지 않습니다.");
  }
  if (await User.findOne({ username })) {
    throw httpError(409, "이미 사용 중인 아이디입니다.");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({ username, password: hashedPassword, name, birth, email });
  res.status(201).json({ message: "회원가입이 완료되었습니다.", user: toUserJson(user) });
});

//@desc Login user
//@route POST /api/auth/login
const loginUser = asyncHandler(async (req, res) => {
  const { username, password } = req.body || {};
  const user = await findUserByLogin(username, password);
  setTokenCookie(res, user);
  res.status(200).json({ message: "로그인되었습니다.", user: toUserJson(user) });
});

//@desc Logout
//@route POST /api/auth/logout
const logout = (req, res) => {
  res.clearCookie("token");
  res.status(200).json({ message: "로그아웃되었습니다." });
};

//@desc 현재 로그인한 회원 (React가 새로고침 후 로그인 상태를 확인할 때 사용)
//@route GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    res.clearCookie("token");
    throw httpError(401, "회원 정보가 없습니다. 다시 로그인해 주세요.");
  }
  res.status(200).json(toUserJson(user));
});

module.exports = { registerUser, loginUser, logout, getMe, findUserByLogin, setTokenCookie };

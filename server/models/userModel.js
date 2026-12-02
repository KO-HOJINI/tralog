// userModel.js - 회원 스키마
// 검증은 required만 쓰고, 값 범위·형식은 컨트롤러에서 확인

const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "아이디를 입력해 주세요."],
      unique: true,
    },
    // bcrypt 해시 (ch12). 응답에는 authController의 toUserJson으로 비밀번호를 빼고 보냄
    password: {
      type: String,
      required: [true, "비밀번호를 입력해 주세요."],
    },
    name: {
      type: String,
      required: [true, "이름을 입력해 주세요."],
    },
    birth: {
      type: String,
    },
    email: {
      type: String,
      required: [true, "이메일을 입력해 주세요."],
    },
    // "user" 또는 "admin"
    role: {
      type: String,
      default: "user",
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);
module.exports = User;

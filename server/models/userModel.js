const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, "아이디를 입력해 주세요."],
      unique: true,
      trim: true,
    },
    // bcrypt 해시. select: false라서 조회 결과에 기본으로 빠짐 (로그인할 때만 +password로 가져옴)
    password: {
      type: String,
      required: [true, "비밀번호를 입력해 주세요."],
      select: false,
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
    role: {
      type: String,
      enum: ["user", "admin"],
      default: "user",
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);
module.exports = User;

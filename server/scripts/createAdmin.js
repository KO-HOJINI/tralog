// createAdmin.js - 관리자 계정 만들기: npm run create-admin -- <아이디> <비밀번호>
// 이미 있는 아이디면 비밀번호는 그대로 두고 권한만 admin으로 바꿈 (ch12처럼 등록 화면을 따로 열지 않기 위해)
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const dbConnect = require("../config/dbConnect");
const User = require("../models/userModel");

// ※ AI 도움 - process.argv로 명령줄 인자 받기
//   이유: 관리자 등록 화면을 열어 두지 않고 명령어로만 만들고 싶었는데, 명령줄에서 값을 받는 방법을 몰라 도움받음
const [username, password] = process.argv.slice(2);

const main = async () => {
  if (!username || !password) {
    console.log("사용법: npm run create-admin -- <아이디> <비밀번호>");
    process.exitCode = 1;
    return;
  }
  await dbConnect();

  const user = await User.findOne({ username });
  if (user) {
    user.role = "admin";
    await user.save();
    console.log(`${username} 계정을 관리자로 바꿨습니다.`);
  } else {
    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ username, password: hashedPassword, name: "관리자", email: "admin@tralog.local", role: "admin" });
    console.log(`관리자 ${username} 계정을 만들었습니다.`);
  }
  await mongoose.disconnect();
};

main();

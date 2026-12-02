// dbConnect.js - MongoDB 연결 (ch8 강의 코드)

const dns = require("dns");
const mongoose = require("mongoose");
require("dotenv").config();

// SRV 조회가 막히는 네트워크 대비: 공용 DNS 사용 (ch8, ch14 강의 코드)
dns.setServers(["8.8.8.8", "1.1.1.1"]);

const dbConnect = async () => {
  try {
    await mongoose.connect(process.env.DB_CONNECT);
    console.log("DB connected");
  } catch (err) {
    console.log(err);
  }
};

module.exports = dbConnect;

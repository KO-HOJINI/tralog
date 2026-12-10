// dbConnect.js - MongoDB 연결

const dns = require("dns");
const mongoose = require("mongoose");
require("dotenv").config();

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

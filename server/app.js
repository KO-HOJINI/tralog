// app.js - 서버 시작 파일
// 미들웨어 등록, 라우터 연결, 404 처리, 에러 핸들러 순서

const express = require("express");
const path = require("path");
const cookieParser = require("cookie-parser");
const methodOverride = require("method-override");
require("dotenv").config();
const dbConnect = require("./config/dbConnect");
const errorHandler = require("./middlewares/errorHandler");
const httpError = require("./utils/httpError");

const app = express();
const port = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

dbConnect();

// 사진을 Base64 글자로 보내서 기본 크기 제한(100kb)을 10mb로 늘림
// ※ AI 도움 - express.json, express.urlencoded의 limit 옵션
//   이유: 사진을 Base64 글자로 보내려 했는데, 기본 크기 제한(100kb)을 늘리는 방법을 몰라 도움받음
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());
// 관리자 화면 폼(POST)에서 ?_method=DELETE로 DELETE 요청 보내기
app.use(methodOverride("_method"));
// React 빌드 결과(public/index.html, assets)와 관리자 화면 CSS
app.use(express.static(path.join(__dirname, "public")));

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/schedules", require("./routes/scheduleRoutes"));
app.use("/api/places", require("./routes/placeRoutes"));
app.use("/api/expenses", require("./routes/expenseRoutes"));
app.use("/api/photos", require("./routes/photoRoutes"));
app.use("/api/map", require("./routes/mapRoutes"));
app.use("/admin", require("./routes/adminRoutes"));

// 위에서 처리되지 않은 주소는 404 (React 화면은 주소가 항상 "/"라 위의 static이 보냄)
app.use((req, res, next) => {
  next(httpError(404, "요청한 주소를 찾을 수 없습니다."));
});

app.use(errorHandler);

app.listen(port, () => {
  console.log(`${port}번 포트에서 서버 실행 중`);
});

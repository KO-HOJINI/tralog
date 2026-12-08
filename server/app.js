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
// ※ AI 도움 - express.json의 limit 옵션
//   이유: 사진을 Base64 글자로 보내려 했는데, 기본 크기 제한(100kb)을 늘리는 방법을 몰라 도움받음
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());
// 관리자 화면 폼(POST)에서 ?_method=DELETE로 DELETE 요청 보내기 (ch11)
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

// /api, /admin 아래에서 처리되지 않은 주소는 404
// ※ AI 도움 - app.use에 경로 배열을 넘기는 방법
//   이유: 없는 API 주소에 React 화면 대신 JSON 404를 주고 싶었는데, 두 경로를 한 번에 묶는 방법을 몰라 도움받음
app.use(["/api", "/admin"], (req, res, next) => {
  next(httpError(404, "요청한 주소를 찾을 수 없습니다."));
});

// 그 외 GET 요청은 React 화면(index.html)을 보냄 (새로고침해도 React가 주소를 처리)
// ※ AI 도움 - res.sendFile로 React 화면을 보내는 방법
//   이유: React 빌드 결과를 Express 서버 하나로 보여 주고 싶었는데, 강의는 EJS 렌더링만 다뤄서 HTML 파일을 보내는 방법을 도움받음
app.use((req, res, next) => {
  if (req.method !== "GET") {
    return next(httpError(404, "요청한 주소를 찾을 수 없습니다."));
  }
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.use(errorHandler);

app.listen(port, () => {
  console.log(`${port}번 포트에서 서버 실행 중`);
});

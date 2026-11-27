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

// 사진 Base64가 커서 본문 크기 제한을 10mb로 늘림
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());
// 관리자 화면 폼(POST)에서 ?_method=DELETE로 DELETE 요청 보내기 (ch11)
app.use(methodOverride("_method"));
// React 빌드 결과(client/dist)와 관리자 화면 CSS
app.use(express.static(path.join(__dirname, "public")));

app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/schedules", require("./routes/scheduleRoutes"));
app.use("/api/places", require("./routes/placeRoutes"));
app.use("/api/expenses", require("./routes/expenseRoutes"));
app.use("/api/photos", require("./routes/photoRoutes"));
app.use("/api/map", require("./routes/mapRoutes"));
app.use("/admin", require("./routes/adminRoutes"));

// /api·/admin 아래에서 처리되지 않은 주소는 404
app.use(["/api", "/admin"], (req, res, next) => {
  next(httpError(404, "요청한 주소를 찾을 수 없습니다."));
});

// 그 외 GET 요청은 React 화면을 보냄 (새로고침해도 React 라우터가 주소를 처리)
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

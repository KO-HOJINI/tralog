// smoke.js - 스모크 테스트: npm test
// ※ AI 도움 - 테스트 파일 전체 (child_process로 서버 실행, fetch로 요청, assert로 결과 확인)
//   이유: 코드를 고칠 때마다 Postman으로 70개 넘는 요청을 다시 보내기 어려워 자동으로 확인하고 싶었는데, 테스트 작성은 강의에 없어 도움받음
// .env의 DB 주소에서 DB 이름만 tralog_test로 바꿔 서버를 띄우고, 주요 API와 권한 규칙을 요청으로 확인한다.
// 매번 tralog_test DB를 비우고 시작하므로 실제 tralog DB에는 영향 없음
require("dotenv").config();
const assert = require("assert/strict");
const { spawn } = require("child_process");
const path = require("path");
const dns = require("dns");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

dns.setServers(["8.8.8.8", "1.1.1.1"]);
const url = new URL(process.env.DB_CONNECT);
url.pathname = "/tralog_test";
const TEST_DB = url.toString();
const PORT = 3100;
const BASE = `http://localhost:${PORT}`;

// 사용자별 쿠키를 들고 요청하는 함수
const cookies = {};
const call = async (who, method, route, body, form) => {
  const headers = {};
  if (cookies[who]) headers.Cookie = cookies[who];
  if (body !== undefined) headers["Content-Type"] = form ? "application/x-www-form-urlencoded" : "application/json";
  const res = await fetch(BASE + route, {
    method,
    headers,
    body: body === undefined ? undefined : form ? new URLSearchParams(body) : JSON.stringify(body),
    redirect: "manual",
  });
  const token = res.headers.getSetCookie().find((c) => c.startsWith("token="));
  if (token) cookies[who] = token.split(";")[0];
  const text = await res.text();
  let data = text;
  try {
    data = JSON.parse(text);
  } catch {}
  return { status: res.status, data, location: res.headers.get("location") };
};

const expect = async (label, promise, status) => {
  const res = await promise;
  assert.equal(res.status, status, `${label}: ${res.status} ${JSON.stringify(res.data).slice(0, 200)}`);
  console.log(`  ok  ${label} (${status})`);
  return res;
};

const main = async () => {
  await mongoose.connect(TEST_DB);
  await mongoose.connection.dropDatabase();
  const User = require("../models/userModel");
  const Place = require("../models/placeModel");
  const Expense = require("../models/expenseModel");
  await User.create({
    username: "admin",
    password: await bcrypt.hash("admin1234", 10),
    name: "관리자",
    email: "admin@test.com",
    role: "admin",
  });

  const server = spawn(process.execPath, [path.join(__dirname, "..", "app.js")], {
    env: { ...process.env, DB_CONNECT: TEST_DB, PORT: String(PORT) },
  });
  let log = "";
  server.stdout.on("data", (d) => (log += d));
  server.stderr.on("data", (d) => (log += d));
  for (let i = 0; i < 100 && !(log.includes("DB connected") && log.includes("서버 실행 중")); i++) {
    await new Promise((r) => setTimeout(r, 200));
  }
  assert.ok(log.includes("DB connected"), `서버가 뜨지 않음:\n${log}`);

  try {
    console.log("회원");
    for (const name of ["alice", "bob", "carol"]) {
      await expect(`${name} 가입`, call(name, "POST", "/api/auth/register", { username: name, password: "pw1234", name, email: `${name}@test.com` }), 201);
    }
    await expect("중복 아이디", call("x", "POST", "/api/auth/register", { username: "alice", password: "a", name: "a", email: "a" }), 409);
    await expect("이메일 누락", call("x", "POST", "/api/auth/register", { username: "dave", password: "a", name: "a" }), 400);
    await expect("본문 없이 로그인", call("x", "POST", "/api/auth/login"), 400);
    await expect("객체로 로그인 시도", call("x", "POST", "/api/auth/login", { username: { $ne: null }, password: "x" }), 400);
    await expect("틀린 비밀번호", call("x", "POST", "/api/auth/login", { username: "alice", password: "nope" }), 401);
    for (const name of ["alice", "bob", "carol"]) {
      await expect(`${name} 로그인`, call(name, "POST", "/api/auth/login", { username: name, password: "pw1234" }), 200);
    }
    const me = await expect("내 정보", call("alice", "GET", "/api/auth/me"), 200);
    assert.equal(me.data.password, undefined, "비밀번호가 응답에 포함됨");
    const noLogin = await expect("로그인 없이 일정 목록", call("x", "GET", "/api/schedules"), 401);
    assert.ok(noLogin.data.title && noLogin.data.message, "에러 형식은 { title, message }");

    console.log("일정");
    await expect("종료일 < 시작일", call("alice", "POST", "/api/schedules", { title: "a", region: "제주", startDate: "2026-12-05", endDate: "2026-12-01" }), 400);
    const s = await expect("일정 생성", call("alice", "POST", "/api/schedules", { title: "제주 여행 (2박)", region: "제주", startDate: "2026-12-01", endDate: "2026-12-03" }), 201);
    const sid = s.data._id;
    await expect("시작일을 종료일 뒤로 수정", call("alice", "PUT", `/api/schedules/${sid}`, { startDate: "2026-12-10" }), 400);
    const search = await expect("정규식 기호 검색", call("alice", "GET", `/api/schedules?q=${encodeURIComponent("(2박)")}`), 200);
    assert.equal(search.data.length, 1);
    await expect("잘못된 id", call("alice", "GET", "/api/schedules/abc"), 404);

    console.log("장소, 가계부, 사진");
    await expect("방문 시간 형식 오류", call("alice", "POST", `/api/schedules/${sid}/places`, { day: 1, visitTime: "25:00", placeName: "성산" }), 400);
    const p = await expect("장소 추가", call("alice", "POST", `/api/schedules/${sid}/places`, { day: 1, order: 1, visitTime: "09:30", placeName: "성산일출봉", lat: 33.46, lng: 126.94 }), 201);
    await expect("카테고리 오류", call("alice", "POST", `/api/schedules/${sid}/expenses`, { category: "쇼핑", detail: "a", amount: 1 }), 400);
    const e = await expect("지출 추가", call("alice", "POST", `/api/schedules/${sid}/expenses`, { category: "식비", detail: "고기국수", amount: 9000, day: 1 }), 201);
    const ph = await expect("사진 업로드", call("alice", "POST", "/api/photos", { scheduleId: sid, region: "제주", imageData: "data:image/png;base64,AAAA" }), 201);

    console.log("권한");
    await expect("남의 일정 조회", call("bob", "GET", `/api/schedules/${sid}`), 403);
    await expect("bob 읽기 초대", call("alice", "POST", `/api/schedules/${sid}/companions`, { username: "bob", role: "read" }), 201);
    await expect("carol 편집 초대", call("alice", "POST", `/api/schedules/${sid}/companions`, { username: "carol", role: "edit" }), 201);
    await expect("잘못된 권한값", call("alice", "POST", `/api/schedules/${sid}/companions`, { username: "bob", role: "owner" }), 400);
    await expect("없는 아이디 초대", call("alice", "POST", `/api/schedules/${sid}/companions`, { username: "ghost" }), 404);
    const detail = await expect("읽기 일행 조회", call("bob", "GET", `/api/schedules/${sid}`), 200);
    assert.equal(detail.data.myRole, "read");
    assert.equal(detail.data.places.length, 1);
    assert.equal(detail.data.companions[0].user.username, "bob");
    const shared = await expect("공유받은 일정 목록", call("bob", "GET", "/api/schedules"), 200);
    assert.equal(shared.data.length, 1);
    await expect("읽기 일행 수정", call("bob", "PUT", `/api/schedules/${sid}`, { title: "x" }), 403);
    await expect("읽기 일행 장소 수정", call("bob", "PUT", `/api/places/${p.data._id}`, { memo: "x" }), 403);
    await expect("잘못된 상태값", call("carol", "PUT", `/api/schedules/${sid}`, { status: "done" }), 400);
    await expect("제목 비우기", call("carol", "PUT", `/api/schedules/${sid}`, { title: "" }), 400);
    await expect("편집 일행 수정", call("carol", "PUT", `/api/schedules/${sid}`, { title: "제주 여행", status: "completed" }), 200);
    const up = await expect("편집 일행 장소 수정", call("carol", "PUT", `/api/places/${p.data._id}`, { memo: "일출 보기", schedule: "000000000000000000000000" }), 200);
    assert.equal(up.data.memo, "일출 보기");
    assert.equal(up.data.schedule, sid, "schedule 필드는 요청으로 바뀌면 안 됨");
    await expect("편집 일행이 초대", call("carol", "POST", `/api/schedules/${sid}/companions`, { username: "alice" }), 403);
    await expect("편집 일행이 삭제", call("carol", "DELETE", `/api/schedules/${sid}`), 403);
    await expect("관리자 일정 조회", call("admin", "POST", "/api/auth/login", { username: "admin", password: "admin1234" }), 200);
    await expect("관리자 API 조회", call("admin", "GET", `/api/schedules/${sid}`), 200);
    await expect("관리자 API 수정", call("admin", "PUT", `/api/schedules/${sid}`, { title: "x" }), 403);

    console.log("복사, 지도");
    const copy = await expect("읽기 일행이 복사", call("bob", "POST", `/api/schedules/${sid}/copy`), 201);
    const copyDetail = await expect("복사본 조회", call("bob", "GET", `/api/schedules/${copy.data._id}`), 200);
    assert.equal(copyDetail.data.places.length, 1);
    assert.equal(copyDetail.data.expenses.length, 0);
    assert.equal(copyDetail.data.myRole, "owner");
    await expect("대표사진 등록", call("alice", "PUT", `/api/map/covers/${encodeURIComponent("제주")}`, { imageData: "data:image/png;base64,BBBB" }), 201);
    await expect("대표사진 교체", call("alice", "PUT", `/api/map/covers/${encodeURIComponent("제주")}`, { imageData: "data:image/png;base64,CCCC" }), 200);
    const map = await expect("나만의 지도", call("alice", "GET", "/api/map"), 200);
    assert.deepEqual(map.data.regions, [{ region: "제주", count: 1, visited: true }]);
    assert.equal(map.data.covers.length, 1);
    assert.equal(map.data.covers[0].imageData, "data:image/png;base64,CCCC");

    console.log("개인 사진");
    const mine = await expect("일정 없이 개인 사진 업로드", call("alice", "POST", "/api/photos", { region: "부산", imageData: "data:image/png;base64,DDDD" }), 201);
    await expect("지역 없이 개인 사진", call("alice", "POST", "/api/photos", { imageData: "data:image/png;base64,DDDD" }), 400);
    const busan = await expect("지역 사진 조회", call("alice", "GET", `/api/map/${encodeURIComponent("부산")}`), 200);
    assert.equal(busan.data.photos.length, 1);
    assert.equal(busan.data.photos[0].canDelete, true);
    const jeju = await expect("일정 사진 조회", call("bob", "GET", `/api/map/${encodeURIComponent("제주")}`), 200);
    assert.equal(jeju.data.photos.length, 1, "읽기 일행도 일정 사진을 봄");
    assert.equal(jeju.data.photos[0].canDelete, false, "읽기 일행은 삭제 불가");
    const bobBusan = await expect("남의 개인 사진은 안 보임", call("bob", "GET", `/api/map/${encodeURIComponent("부산")}`), 200);
    assert.equal(bobBusan.data.photos.length, 0);
    await expect("남의 개인 사진 삭제", call("bob", "DELETE", `/api/photos/${mine.data._id}`), 403);
    const map2 = await expect("개인 사진 지역도 방문 표시", call("alice", "GET", "/api/map"), 200);
    assert.ok(map2.data.regions.some((r) => r.region === "부산" && r.visited));
    await expect("개인 사진을 대표사진으로", call("alice", "PUT", `/api/map/covers/${encodeURIComponent("부산")}`, { imageData: "data:image/png;base64,DDDD" }), 201);
    await expect("개인 사진 삭제", call("alice", "DELETE", `/api/photos/${mine.data._id}`), 200);
    const map3 = await expect("지운 사진은 대표사진에서도 빠짐", call("alice", "GET", "/api/map"), 200);
    assert.ok(!map3.data.covers.some((c) => c.region === "부산"), "지운 사진이 지도에 남으면 안 됨");
    assert.ok(map3.data.covers.some((c) => c.region === "제주"), "다른 지역 대표사진은 그대로");

    console.log("삭제");
    await expect("일행 해제", call("alice", "DELETE", `/api/schedules/${sid}/companions/${detail.data.companions[0].user._id}`), 200);
    await expect("해제된 일행 조회", call("bob", "GET", `/api/schedules/${sid}`), 403);
    await expect("지출 삭제", call("carol", "DELETE", `/api/expenses/${e.data._id}`), 200);
    await expect("사진 삭제", call("carol", "DELETE", `/api/photos/${ph.data._id}`), 200);
    await expect("주인이 일정 삭제", call("alice", "DELETE", `/api/schedules/${sid}`), 200);
    assert.equal(await Place.countDocuments({ schedule: sid }), 0, "장소가 함께 지워져야 함");
    assert.equal(await Expense.countDocuments({ schedule: sid }), 0);

    console.log("관리자 화면");
    await expect("비로그인 대시보드", call("x", "GET", "/admin"), 302);
    await expect("일반 회원 대시보드", call("bob", "GET", "/admin"), 302);
    await expect("일반 회원 관리자 로그인", call("x", "POST", "/admin/login", { username: "bob", password: "pw1234" }, true), 403);
    const login = await expect("관리자 로그인", call("admin2", "POST", "/admin/login", { username: "admin", password: "admin1234" }, true), 302);
    assert.equal(login.location, "/admin");
    const dash = await expect("대시보드", call("admin2", "GET", "/admin"), 200);
    assert.ok(dash.data.includes(">4</span>명"), "회원 수 표시");
    await expect("회원 목록", call("admin2", "GET", "/admin/users?q=bo"), 200);
    await expect("일정 목록", call("admin2", "GET", "/admin/schedules"), 200);
    const bob = await User.findOne({ username: "bob" });
    await expect("회원 권한 변경 (폼 + method-override)", call("admin2", "POST", `/admin/users/${bob._id}?_method=PUT`, { role: "admin" }, true), 302);
    assert.equal((await User.findById(bob._id)).role, "admin");
    await expect("잘못된 권한 값", call("admin2", "POST", `/admin/users/${bob._id}?_method=PUT`, { role: "owner" }, true), 400);
    const adminUser = await User.findOne({ username: "admin" });
    await expect("자기 권한 변경", call("admin2", "POST", `/admin/users/${adminUser._id}?_method=PUT`, { role: "user" }, true), 400);
    await expect("권한 되돌리기", call("admin2", "POST", `/admin/users/${bob._id}?_method=PUT`, { role: "user" }, true), 302);
    await expect("회원 삭제 (폼 + method-override)", call("admin2", "POST", `/admin/users/${bob._id}?_method=DELETE`, {}, true), 302);
    await expect("삭제된 회원의 일정", call("alice", "GET", `/api/schedules/${copy.data._id}`), 404);
    const notFound = await expect("관리자 없는 회원 삭제", call("admin2", "POST", `/admin/users/${bob._id}?_method=DELETE`, {}, true), 404);
    assert.ok(notFound.data.includes("회원을 찾을 수 없습니다"), "error.ejs 렌더링");
    await expect("없는 API 주소", call("alice", "GET", "/api/nothing"), 404);

    console.log("\n모든 스모크 테스트 통과");
  } finally {
    server.kill();
    await mongoose.disconnect();
    if (/DeprecationWarning|Error/.test(log)) console.log("\n서버 로그:\n" + log);
  }
};

main().catch((err) => {
  console.error(err.message);
  process.exitCode = 1;
});

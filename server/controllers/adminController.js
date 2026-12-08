// adminController.js - 관리자 화면 (로그인, 대시보드, 회원, 일정 관리)
// 화면은 views/admin의 EJS로 렌더링

const asyncHandler = require("express-async-handler");
const User = require("../models/userModel");
const Schedule = require("../models/scheduleModel");
const MapCover = require("../models/mapCoverModel");
const Photo = require("../models/photoModel");
const httpError = require("../utils/httpError");
const deleteAll = require("../utils/deleteAll");
const { findUserByLogin, setTokenCookie } = require("./authController");
const { deleteScheduleCascade } = require("./scheduleController");

// 검색어가 들어 있는지 (대소문자 무시)
const includesText = (text, q) => String(text).toLowerCase().includes(q.toLowerCase());

//@desc 관리자 로그인 화면
//@route GET /admin/login
const getLogin = (req, res) => {
  res.render("admin/login", { error: null });
};

//@desc 관리자 로그인 (admin 계정만)
//@route POST /admin/login
// ※ AI 도움 - try/catch로 에러를 잡아 로그인 화면에 메시지를 다시 보여 주는 부분
//   이유: 비밀번호가 틀리면 에러 화면 대신 로그인 화면에 안내를 띄우고 싶었는데, 에러 미들웨어로 넘기지 않고 직접 처리하는 방법을 몰라 도움받음
const loginAdmin = asyncHandler(async (req, res) => {
  try {
    const { username, password } = req.body || {};
    const user = await findUserByLogin(username, password);
    if (user.role !== "admin") {
      throw httpError(403, "관리자 계정이 아닙니다.");
    }
    setTokenCookie(res, user);
    res.redirect("/admin");
  } catch (err) {
    if (!err.status) throw err;
    res.status(err.status).render("admin/login", { error: err.message });
  }
});

//@desc Logout
//@route GET /admin/logout
const logout = (req, res) => {
  res.clearCookie("token");
  res.redirect("/admin/login");
};

//@desc 대시보드: 회원 수, 일정 수, 지역별 일정 수
//@route GET /admin
// ※ AI 도움 - 지역별 일정 수를 배열에 모으는 집계 로직
//   이유: 지역마다 일정이 몇 개인지 세고 싶었는데, 강의 범위(find)만으로 개수를 모으는 방법이 떠오르지 않아 도움받음
const getDashboard = asyncHandler(async (req, res) => {
  const users = await User.find();
  const schedules = await Schedule.find();
  const regions = [];
  schedules.forEach((s) => {
    const item = regions.find((r) => r.region === s.region);
    if (item) {
      item.count += 1;
    } else {
      regions.push({ region: s.region, count: 1 });
    }
  });
  regions.sort((a, b) => b.count - a.count);

  res.render("admin/dashboard", {
    title: "대시보드",
    admin: req.user,
    userCount: users.length,
    scheduleCount: schedules.length,
    regions,
  });
});

//@desc 회원 목록 (?q=아이디 검색)
//@route GET /admin/users
const getUsers = asyncHandler(async (req, res) => {
  const q = req.query.q ? String(req.query.q) : "";
  let users = await User.find().sort({ createdAt: -1 });
  if (q) {
    users = users.filter((u) => includesText(u.username, q) || includesText(u.name, q));
  }
  res.render("admin/users", { title: "회원 관리", admin: req.user, users, q });
});

//@desc 회원 권한 변경 (회원 목록의 폼에서 "user" 또는 "admin" 선택)
//@route PUT /admin/users/:id
const updateUserRole = asyncHandler(async (req, res) => {
  const { role } = req.body || {};
  if (role !== "user" && role !== "admin") {
    throw httpError(400, "권한은 user 또는 admin입니다.");
  }
  const user = await User.findById(req.params.id);
  if (!user) {
    throw httpError(404, "회원을 찾을 수 없습니다.");
  }
  // 로그인한 관리자가 자기 권한을 내려 관리자 화면에서 쫓겨나는 일을 막음
  if (String(user._id) === String(req.user.id)) {
    throw httpError(400, "로그인한 관리자 자신의 권한은 바꿀 수 없습니다.");
  }
  await User.findByIdAndUpdate(user._id, { role }, { new: true });
  res.redirect("/admin/users");
});

//@desc 회원 삭제: 소유 일정과 하위 데이터, 대표사진 삭제, 다른 일정의 일행에서 제거
//@route DELETE /admin/users/:id
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw httpError(404, "회원을 찾을 수 없습니다.");
  }
  if (String(user._id) === String(req.user.id)) {
    throw httpError(400, "로그인한 관리자 자신은 삭제할 수 없습니다.");
  }

  const owned = await Schedule.find({ owner: user._id });
  for (const s of owned) {
    await deleteScheduleCascade(s._id);
  }
  // 다른 사람 일정의 일행 목록에서 빼기
  // ※ AI 도움 - 배열 안 필드로 찾는 점 표기 조건 "companions.user"
  //   이유: 회원을 지울 때 다른 일정의 일행 목록에서도 빼고 싶었는데, 배열 안을 찾는 방법을 몰라 도움받음
  const shared = await Schedule.find({ "companions.user": user._id });
  for (const s of shared) {
    const companions = s.companions.filter((c) => String(c.user) !== String(user._id));
    await Schedule.findByIdAndUpdate(s._id, { companions });
  }
  await deleteAll(Photo, { uploader: user._id, schedule: null });
  await deleteAll(MapCover, { user: user._id });
  await User.findByIdAndDelete(user._id);
  res.redirect("/admin/users");
});

//@desc 전체 일정 목록 (?q=제목, 지역 검색)
//@route GET /admin/schedules
const getSchedules = asyncHandler(async (req, res) => {
  const q = req.query.q ? String(req.query.q) : "";
  const users = await User.find();
  let schedules = await Schedule.find().sort({ startDate: -1 });
  if (q) {
    schedules = schedules.filter((s) => includesText(s.title, q) || includesText(s.region, q));
  }
  // 일정 주인의 아이디를 붙임
  const rows = schedules.map((s) => {
    const owner = users.find((u) => String(u._id) === String(s.owner));
    return { schedule: s, ownerName: owner ? owner.username : "(탈퇴한 회원)" };
  });
  res.render("admin/schedules", { title: "일정 관리", admin: req.user, rows, q });
});

//@desc 일정 삭제 (장소, 가계부, 사진도 함께)
//@route DELETE /admin/schedules/:id
const deleteSchedule = asyncHandler(async (req, res) => {
  const schedule = await Schedule.findById(req.params.id);
  if (!schedule) {
    throw httpError(404, "일정을 찾을 수 없습니다.");
  }
  await deleteScheduleCascade(schedule._id);
  res.redirect("/admin/schedules");
});

module.exports = {
  getLogin,
  loginAdmin,
  logout,
  getDashboard,
  getUsers,
  updateUserRole,
  deleteUser,
  getSchedules,
  deleteSchedule,
};

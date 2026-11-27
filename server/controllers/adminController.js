const asyncHandler = require("express-async-handler");
const User = require("../models/userModel");
const Schedule = require("../models/scheduleModel");
const MapCover = require("../models/mapCoverModel");
const httpError = require("../utils/httpError");
const { findUserByLogin, setTokenCookie } = require("./authController");
const { deleteScheduleCascade } = require("./scheduleController");

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

//@desc 관리자 로그인 화면
//@route GET /admin/login
const getLogin = (req, res) => {
  res.render("admin/login", { error: null });
};

//@desc 관리자 로그인 (admin 계정만)
//@route POST /admin/login
const loginAdmin = asyncHandler(async (req, res) => {
  try {
    const user = await findUserByLogin(req.body?.username, req.body?.password);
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
const getDashboard = asyncHandler(async (req, res) => {
  const [userCount, schedules] = await Promise.all([User.countDocuments(), Schedule.find({}, "region")]);
  const counts = {};
  schedules.forEach((s) => {
    counts[s.region] = (counts[s.region] || 0) + 1;
  });
  const regions = Object.entries(counts)
    .map(([region, count]) => ({ region, count }))
    .sort((a, b) => b.count - a.count);

  res.render("admin/dashboard", {
    title: "대시보드",
    admin: req.user,
    userCount,
    scheduleCount: schedules.length,
    regions,
  });
});

//@desc 회원 목록 (?q=아이디 검색)
//@route GET /admin/users
const getUsers = asyncHandler(async (req, res) => {
  const q = req.query.q ? String(req.query.q) : "";
  const filter = q ? { username: new RegExp(escapeRegex(q), "i") } : {};
  const users = await User.find(filter).sort({ createdAt: -1 });
  res.render("admin/users", { title: "회원 관리", admin: req.user, users, q });
});

//@desc 회원 삭제: 소유 일정과 하위 데이터, 대표사진 삭제, 다른 일정의 일행에서 제거
//@route DELETE /admin/users/:id
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw httpError(404, "회원을 찾을 수 없습니다.");
  }
  if (user._id.equals(req.user.id)) {
    throw httpError(400, "로그인한 관리자 자신은 삭제할 수 없습니다.");
  }

  const owned = await Schedule.find({ owner: user._id }, "_id");
  await Promise.all(owned.map((s) => deleteScheduleCascade(s._id)));
  await Schedule.updateMany({ "companions.user": user._id }, { $pull: { companions: { user: user._id } } });
  await MapCover.deleteMany({ user: user._id });
  await user.deleteOne();
  res.redirect("/admin/users");
});

//@desc 전체 일정 목록 (?q=제목·지역 검색)
//@route GET /admin/schedules
const getSchedules = asyncHandler(async (req, res) => {
  const q = req.query.q ? String(req.query.q) : "";
  const keyword = new RegExp(escapeRegex(q), "i");
  const filter = q ? { $or: [{ title: keyword }, { region: keyword }] } : {};
  const schedules = await Schedule.find(filter).populate("owner", "username").sort({ startDate: -1 });
  res.render("admin/schedules", { title: "일정 관리", admin: req.user, schedules, q });
});

//@desc 일정 삭제 (장소·가계부·사진도 함께)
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
  deleteUser,
  getSchedules,
  deleteSchedule,
};

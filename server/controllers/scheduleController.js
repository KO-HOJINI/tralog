// scheduleController.js - 일정 목록, 상세, 생성, 수정, 삭제, 일행 초대, 해제, 일정 복사

const asyncHandler = require("express-async-handler");
const Schedule = require("../models/scheduleModel");
const Place = require("../models/placeModel");
const Expense = require("../models/expenseModel");
const Photo = require("../models/photoModel");
const User = require("../models/userModel");
const httpError = require("../utils/httpError");
const pick = require("../utils/pick");
const { deletePhotoAndCover } = require("./photoController");

const SCHEDULE_FIELDS = ["title", "region", "startDate", "endDate", "status"];
const STATUS = ["planning", "completed"];
const ROLES = ["read", "edit"];

// 일정 값 검사. data는 저장될 값 전체
const checkSchedule = (data) => {
  if (!data.title || !data.region || !data.startDate || !data.endDate) {
    throw httpError(400, "제목, 지역, 시작일, 종료일을 모두 입력해 주세요.");
  }
  if (new Date(data.endDate) < new Date(data.startDate)) {
    throw httpError(400, "종료일은 시작일보다 빠를 수 없습니다.");
  }
  if (data.status !== undefined && !STATUS.includes(data.status)) {
    throw httpError(400, "상태는 planning 또는 completed입니다.");
  }
};

// 일정과 장소, 가계부, 사진을 함께 삭제 (관리자 삭제에서도 사용)
// ※ AI 도움 - 연쇄 삭제
//   이유: 일정을 지우면 딸린 장소, 지출, 사진이 DB에 남는 문제가 있었는데, MongoDB는 자동으로 지워 주지 않는다는 걸 몰라 도움받음
const deleteScheduleCascade = async (scheduleId) => {
  await Place.deleteMany({ schedule: scheduleId });
  await Expense.deleteMany({ schedule: scheduleId });
  const photos = await Photo.find({ schedule: scheduleId });
  for (const photo of photos) {
    await deletePhotoAndCover(photo);
  }
  await Schedule.findByIdAndDelete(scheduleId);
};

// 로그인한 회원이 주인이거나 일행인 일정 (나만의 지도에서도 사용)
const findMySchedules = async (userId) => {
  const owned = await Schedule.find({ owner: userId });
  // ※ AI 도움 - 배열 안 필드로 찾는 점 표기 조건 "companions.user"
  //   이유: 내가 일행으로 들어간 일정도 찾고 싶었는데, 강의의 find는 일반 필드 조건만 다뤄서 배열 안을 찾는 방법을 도움받음
  const shared = await Schedule.find({ "companions.user": userId });
  return owned.concat(shared);
};

// 일행 목록에 아이디, 이름을 붙임
const getCompanionInfo = async (companions) => {
  const result = [];
  for (const c of companions) {
    const user = await User.findById(c.user);
    if (user) {
      result.push({ user: { _id: user._id, username: user.username, name: user.name }, role: c.role });
    }
  }
  return result;
};

//@desc 내 일정 + 공유받은 일정, ?q=로 제목, 지역 검색
//@route GET /api/schedules
const getSchedules = asyncHandler(async (req, res) => {
  let schedules = await findMySchedules(req.user.id);
  if (req.query.q) {
    const keyword = String(req.query.q).toLowerCase();
    schedules = schedules.filter(
      (s) => s.title.toLowerCase().includes(keyword) || s.region.toLowerCase().includes(keyword)
    );
  }
  schedules.sort((a, b) => b.startDate - a.startDate);
  res.status(200).json(schedules);
});

//@desc Create schedule
//@route POST /api/schedules
const createSchedule = asyncHandler(async (req, res) => {
  const data = pick(req.body, SCHEDULE_FIELDS);
  checkSchedule(data);
  const schedule = await Schedule.create({ ...data, owner: req.user.id });
  res.status(201).json(schedule);
});

//@desc 일정 상세: 일행, 장소, 가계부, 사진과 내 역할(myRole)
//@route GET /api/schedules/:id
const getSchedule = asyncHandler(async (req, res) => {
  const schedule = req.schedule;
  const companions = await getCompanionInfo(schedule.companions);
  const places = await Place.find({ schedule: schedule._id }).sort({ day: 1, visitTime: 1 });
  const expenses = await Expense.find({ schedule: schedule._id }).sort({ day: 1, createdAt: 1 });
  const photos = await Photo.find({ schedule: schedule._id }).sort({ createdAt: 1 });
  res.status(200).json({ schedule, myRole: req.scheduleRole, companions, places, expenses, photos });
});

//@desc Update schedule
//@route PUT /api/schedules/:id
const updateSchedule = asyncHandler(async (req, res) => {
  const old = req.schedule;
  const data = pick(req.body, SCHEDULE_FIELDS);
  // 바뀌지 않는 값은 기존 값으로 채워서 검사 (시작일만 바꿔도 종료일과 비교)
  checkSchedule({
    title: old.title,
    region: old.region,
    startDate: old.startDate,
    endDate: old.endDate,
    ...data,
  });
  const schedule = await Schedule.findByIdAndUpdate(old._id, data, { new: true });
  res.status(200).json(schedule);
});

//@desc Delete schedule (장소, 가계부, 사진도 함께 삭제)
//@route DELETE /api/schedules/:id
const deleteSchedule = asyncHandler(async (req, res) => {
  await deleteScheduleCascade(req.schedule._id);
  res.status(200).json({ message: "일정을 삭제했습니다." });
});

//@desc 아이디로 일행 초대 (이미 일행이면 권한만 변경)
//@route POST /api/schedules/:id/companions
const addCompanion = asyncHandler(async (req, res) => {
  const { username } = req.body || {};
  const role = (req.body && req.body.role) || "read";
  // ※ AI 도움 - typeof 검사
  //   이유: 아이디에 객체가 들어와 DB 검색 조건이 바뀌지 않게 문자열만 받고 싶었는데, 값의 종류를 확인하는 방법을 몰라 도움받음
  if (typeof username !== "string" || !username) {
    throw httpError(400, "초대할 아이디를 입력해 주세요.");
  }
  if (!ROLES.includes(role)) {
    throw httpError(400, "권한은 read 또는 edit입니다.");
  }
  const user = await User.findOne({ username });
  if (!user) {
    throw httpError(404, "해당 아이디의 회원이 없습니다.");
  }

  const schedule = req.schedule;
  if (String(schedule.owner) === String(user._id)) {
    throw httpError(400, "일정 주인은 일행으로 초대할 수 없습니다.");
  }
  // ※ AI 도움 - 일행 배열을 복사해 바꾼 뒤 findByIdAndUpdate로 통째로 저장하는 방식
  //   이유: 이미 있는 일행이면 권한만 바꾸고 없으면 추가하고 싶었는데, 배열 안 값 하나를 고치는 방법을 몰라 도움받음
  const companions = schedule.companions.map((c) => ({ user: c.user, role: c.role }));
  const existing = companions.find((c) => String(c.user) === String(user._id));
  if (existing) {
    existing.role = role;
  } else {
    companions.push({ user: user._id, role });
  }
  await Schedule.findByIdAndUpdate(schedule._id, { companions });
  res.status(existing ? 200 : 201).json({
    user: { _id: user._id, username: user.username, name: user.name },
    role,
  });
});

//@desc 일행 해제
//@route DELETE /api/schedules/:id/companions/:userId
const removeCompanion = asyncHandler(async (req, res) => {
  const schedule = req.schedule;
  const companions = schedule.companions.filter((c) => String(c.user) !== req.params.userId);
  if (companions.length === schedule.companions.length) {
    throw httpError(404, "해당 일행이 없습니다.");
  }
  await Schedule.findByIdAndUpdate(schedule._id, { companions });
  res.status(200).json({ message: "일행을 해제했습니다." });
});

//@desc 일정 복사: 장소와 동선만 새 일정으로 (가계부, 사진, 일행 제외)
//@route POST /api/schedules/:id/copy
const copySchedule = asyncHandler(async (req, res) => {
  const original = req.schedule;
  const copy = await Schedule.create({
    owner: req.user.id,
    title: `${original.title} (복사본)`,
    region: original.region,
    startDate: original.startDate,
    endDate: original.endDate,
  });

  // 여러 장소를 insertMany로 한 번에 저장
  // ※ AI 도움 - map으로 장소마다 새 일정 id를 붙여 insertMany에 넘기는 부분
  //   이유: 원래 장소를 새 일정에 그대로 복사하고 싶었는데, _id를 빼고 schedule만 바꿔 여러 개 저장하는 방법을 몰라 도움받음
  const places = await Place.find({ schedule: original._id });
  await Place.insertMany(
    places.map((p) => ({
      schedule: copy._id,
      day: p.day,
      order: p.order,
      visitTime: p.visitTime,
      placeName: p.placeName,
      memo: p.memo,
      lat: p.lat,
      lng: p.lng,
    }))
  );
  res.status(201).json(copy);
});

module.exports = {
  getSchedules,
  createSchedule,
  getSchedule,
  updateSchedule,
  deleteSchedule,
  addCompanion,
  removeCompanion,
  copySchedule,
  deleteScheduleCascade,
  findMySchedules,
};

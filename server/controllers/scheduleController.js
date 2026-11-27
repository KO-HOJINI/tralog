const asyncHandler = require("express-async-handler");
const Schedule = require("../models/scheduleModel");
const Place = require("../models/placeModel");
const Expense = require("../models/expenseModel");
const Photo = require("../models/photoModel");
const User = require("../models/userModel");
const httpError = require("../utils/httpError");
const pick = require("../utils/pick");

const SCHEDULE_FIELDS = ["title", "region", "startDate", "endDate", "status"];

// 검색어의 . * ( 같은 정규식 기호를 글자 그대로 찾도록 바꿈
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// MongoDB에는 연쇄 삭제가 없어서 하위 컬렉션을 직접 정리 (관리자 삭제에서도 사용)
const deleteScheduleCascade = (scheduleId) =>
  Promise.all([
    Place.deleteMany({ schedule: scheduleId }),
    Expense.deleteMany({ schedule: scheduleId }),
    Photo.deleteMany({ schedule: scheduleId }),
    Schedule.deleteOne({ _id: scheduleId }),
  ]);

//@desc 내 일정 + 공유받은 일정, ?q=로 제목·지역 검색
//@route GET /api/schedules
const getSchedules = asyncHandler(async (req, res) => {
  const filter = { $or: [{ owner: req.user.id }, { "companions.user": req.user.id }] };
  if (req.query.q) {
    const keyword = new RegExp(escapeRegex(String(req.query.q)), "i");
    filter.$and = [{ $or: [{ title: keyword }, { region: keyword }] }];
  }
  const schedules = await Schedule.find(filter).sort({ startDate: -1 });
  res.status(200).json(schedules);
});

//@desc Create schedule
//@route POST /api/schedules
const createSchedule = asyncHandler(async (req, res) => {
  const schedule = await Schedule.create({ ...pick(req.body, SCHEDULE_FIELDS), owner: req.user.id });
  res.status(201).json(schedule);
});

//@desc 일정 상세: 장소·가계부·사진·일행과 내 역할(myRole) 포함
//@route GET /api/schedules/:id
const getSchedule = asyncHandler(async (req, res) => {
  const schedule = await req.schedule.populate("companions.user", "username name");
  const [places, expenses, photos] = await Promise.all([
    Place.find({ schedule: schedule._id }).sort({ day: 1, order: 1 }),
    Expense.find({ schedule: schedule._id }).sort({ day: 1, createdAt: 1 }),
    Photo.find({ schedule: schedule._id }).sort({ createdAt: 1 }),
  ]);
  res.status(200).json({ ...schedule.toObject(), myRole: req.scheduleRole, places, expenses, photos });
});

//@desc Update schedule
//@route PUT /api/schedules/:id
const updateSchedule = asyncHandler(async (req, res) => {
  const schedule = req.schedule;
  Object.assign(schedule, pick(req.body, SCHEDULE_FIELDS));
  // 시작일만 바꿔도 "종료일 ≥ 시작일" 검증이 돌도록 표시
  schedule.markModified("endDate");
  await schedule.save();
  res.status(200).json(schedule);
});

//@desc Delete schedule (장소·가계부·사진도 함께 삭제)
//@route DELETE /api/schedules/:id
const deleteSchedule = asyncHandler(async (req, res) => {
  await deleteScheduleCascade(req.schedule._id);
  res.status(200).json({ message: "일정을 삭제했습니다." });
});

//@desc 아이디로 일행 초대 (이미 일행이면 권한만 변경)
//@route POST /api/schedules/:id/companions
const addCompanion = asyncHandler(async (req, res) => {
  const { username, role } = req.body ?? {};
  if (typeof username !== "string" || !username) {
    throw httpError(400, "초대할 아이디를 입력해 주세요.");
  }
  const user = await User.findOne({ username });
  if (!user) {
    throw httpError(404, "해당 아이디의 회원이 없습니다.");
  }

  const schedule = req.schedule;
  if (schedule.owner.equals(user._id)) {
    throw httpError(400, "일정 주인은 일행으로 초대할 수 없습니다.");
  }
  const existing = schedule.companions.find((c) => c.user.equals(user._id));
  if (existing) {
    existing.role = role || existing.role;
  } else {
    schedule.companions.push({ user: user._id, role });
  }
  await schedule.save();
  res.status(existing ? 200 : 201).json(schedule.companions);
});

//@desc 일행 해제
//@route DELETE /api/schedules/:id/companions/:userId
const removeCompanion = asyncHandler(async (req, res) => {
  const schedule = req.schedule;
  const before = schedule.companions.length;
  schedule.companions = schedule.companions.filter((c) => !c.user.equals(req.params.userId));
  if (schedule.companions.length === before) {
    throw httpError(404, "해당 일행이 없습니다.");
  }
  await schedule.save();
  res.status(200).json(schedule.companions);
});

//@desc 일정 복사: 장소와 동선만 새 일정으로 (가계부·사진·일행 제외)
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
};

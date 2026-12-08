// photoController.js - 사진 업로드, 삭제
// 일정 사진과 개인 사진(일정 없음)의 권한이 달라서 여기서 직접 확인

const asyncHandler = require("express-async-handler");
const Photo = require("../models/photoModel");
const Schedule = require("../models/scheduleModel");
const httpError = require("../utils/httpError");
const { getRole } = require("../middlewares/checkScheduleAccess");

const EDIT = ["owner", "edit"];

// 사진을 지울 수 있는지: 일정 사진은 주인, 편집 일행, 개인 사진은 올린 사람만
// ※ AI 도움 - 일정 사진과 개인 사진의 삭제 권한을 나눠 판단
//   이유: 일정 없이 올린 개인 사진은 checkScheduleAccess로 확인할 수 없어, 따로 판단하는 방법을 도움받음
const canDeletePhoto = async (photo, user) => {
  if (!photo.schedule) {
    return String(photo.uploader) === String(user.id);
  }
  const schedule = await Schedule.findById(photo.schedule);
  if (!schedule) {
    return false;
  }
  return EDIT.includes(getRole(schedule, user));
};

//@desc 사진 업로드 (body: scheduleId?, region, imageData)
//      scheduleId가 있으면 일정 사진(주인, 편집 일행), 없으면 나만의 지도 개인 사진
//@route POST /api/photos
const createPhoto = asyncHandler(async (req, res) => {
  const { scheduleId, imageData } = req.body || {};
  let region = req.body && req.body.region;
  if (!imageData) {
    throw httpError(400, "사진 데이터가 없습니다.");
  }

  let schedule = null;
  if (scheduleId) {
    schedule = await Schedule.findById(scheduleId);
    if (!schedule) {
      throw httpError(404, "일정을 찾을 수 없습니다.");
    }
    if (!EDIT.includes(getRole(schedule, req.user))) {
      throw httpError(403, "이 일정에 대한 권한이 없습니다.");
    }
    region = schedule.region;
  }
  if (!region) {
    throw httpError(400, "지역을 입력해 주세요.");
  }

  const photo = await Photo.create({
    schedule: schedule ? schedule._id : undefined,
    uploader: req.user.id,
    region,
    imageData,
  });
  res.status(201).json(photo);
});

//@desc Delete photo
//@route DELETE /api/photos/:id
const deletePhoto = asyncHandler(async (req, res) => {
  const photo = await Photo.findById(req.params.id);
  if (!photo) {
    throw httpError(404, "사진을 찾을 수 없습니다.");
  }
  const canDelete = await canDeletePhoto(photo, req.user);
  if (!canDelete) {
    throw httpError(403, "이 사진을 삭제할 권한이 없습니다.");
  }
  await Photo.findByIdAndDelete(photo._id);
  res.status(200).json({ message: "사진을 삭제했습니다." });
});

module.exports = { createPhoto, deletePhoto };

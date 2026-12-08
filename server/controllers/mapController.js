// mapController.js - 나만의 지도 (지역별 방문 여부, 지역 사진, 대표사진)

const asyncHandler = require("express-async-handler");
const Photo = require("../models/photoModel");
const MapCover = require("../models/mapCoverModel");
const httpError = require("../utils/httpError");
const { getRole } = require("../middlewares/checkScheduleAccess");
const { findMySchedules } = require("./scheduleController");

const EDIT = ["owner", "edit"];

//@desc 나만의 지도: 지역별 일정 수, 다녀왔는지(visited), 대표사진
//      다녀온 지역 = 완료했거나 종료일이 지난 일정이 있는 지역, 또는 개인 사진을 올린 지역
//@route GET /api/map
// ※ AI 도움 - 지역별로 일정 수와 방문 여부를 모으는 집계 로직(findRegion)
//   이유: 일정과 개인 사진을 합쳐 지역마다 다녀왔는지 표시하고 싶었는데, 두 목록을 한 배열로 모으는 방법을 몰라 도움받음
const getMap = asyncHandler(async (req, res) => {
  const regions = [];
  const findRegion = (name) => {
    let item = regions.find((r) => r.region === name);
    if (!item) {
      item = { region: name, count: 0, visited: false };
      regions.push(item);
    }
    return item;
  };

  const today = new Date();
  const schedules = await findMySchedules(req.user.id);
  schedules.forEach((s) => {
    const item = findRegion(s.region);
    item.count += 1;
    if (s.status === "completed" || s.endDate < today) item.visited = true;
  });

  const personalPhotos = await Photo.find({ uploader: req.user.id, schedule: null });
  personalPhotos.forEach((p) => {
    findRegion(p.region).visited = true;
  });

  const covers = await MapCover.find({ user: req.user.id });
  res.status(200).json({
    regions,
    covers: covers.map((c) => ({ region: c.region, imageData: c.imageData })),
  });
});

//@desc 한 지역의 사진: 내 일정(주인, 일행)의 사진 + 내 개인 사진, 대표사진
//@route GET /api/map/:region
const getRegion = asyncHandler(async (req, res) => {
  const region = req.params.region;
  const photos = [];

  const schedules = await findMySchedules(req.user.id);
  for (const s of schedules.filter((s) => s.region === region)) {
    const canDelete = EDIT.includes(getRole(s, req.user));
    const list = await Photo.find({ schedule: s._id }).sort({ createdAt: 1 });
    list.forEach((p) => photos.push({ _id: p._id, imageData: p.imageData, schedule: s._id, canDelete }));
  }

  const personal = await Photo.find({ uploader: req.user.id, schedule: null, region }).sort({ createdAt: 1 });
  personal.forEach((p) => photos.push({ _id: p._id, imageData: p.imageData, schedule: null, canDelete: true }));

  const cover = await MapCover.findOne({ user: req.user.id, region });
  res.status(200).json({ region, photos, coverImage: cover ? cover.imageData : null });
});

//@desc 지역 대표사진 등록, 교체 (없으면 새로 만듦)
//@route PUT /api/map/covers/:region
const putCover = asyncHandler(async (req, res) => {
  const { imageData } = req.body || {};
  if (!imageData) {
    throw httpError(400, "사진 데이터가 없습니다.");
  }
  const region = req.params.region;
  const cover = await MapCover.findOne({ user: req.user.id, region });
  if (cover) {
    const updated = await MapCover.findByIdAndUpdate(cover._id, { imageData }, { new: true });
    return res.status(200).json(updated);
  }
  const created = await MapCover.create({ user: req.user.id, region, imageData });
  res.status(201).json(created);
});

module.exports = { getMap, getRegion, putCover };

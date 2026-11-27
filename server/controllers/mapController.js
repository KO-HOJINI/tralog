const asyncHandler = require("express-async-handler");
const Schedule = require("../models/scheduleModel");
const MapCover = require("../models/mapCoverModel");
const httpError = require("../utils/httpError");

//@desc 나만의 지도: 지역별 일정 수와 대표사진
//@route GET /api/map
const getMap = asyncHandler(async (req, res) => {
  const schedules = await Schedule.find(
    { $or: [{ owner: req.user.id }, { "companions.user": req.user.id }] },
    "region"
  );
  const counts = {};
  schedules.forEach((s) => {
    counts[s.region] = (counts[s.region] || 0) + 1;
  });
  const covers = await MapCover.find({ user: req.user.id }, "region imageData");

  res.status(200).json({
    regions: Object.entries(counts).map(([region, count]) => ({ region, count })),
    covers,
  });
});

//@desc 지역 대표사진 등록·교체 (없으면 새로 만듦)
//@route PUT /api/map/covers/:region
const putCover = asyncHandler(async (req, res) => {
  const imageData = req.body?.imageData;
  if (!imageData) {
    throw httpError(400, "사진 데이터가 없습니다.");
  }
  const cover = await MapCover.findOneAndUpdate(
    { user: req.user.id, region: req.params.region },
    { imageData },
    { new: true, upsert: true, runValidators: true }
  );
  res.status(200).json(cover);
});

module.exports = { getMap, putCover };

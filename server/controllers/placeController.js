const asyncHandler = require("express-async-handler");
const Place = require("../models/placeModel");
const httpError = require("../utils/httpError");
const pick = require("../utils/pick");
require("dotenv").config();

const PLACE_FIELDS = ["day", "order", "visitTime", "placeName", "memo", "lat", "lng"];

//@desc Create place
//@route POST /api/schedules/:id/places
const createPlace = asyncHandler(async (req, res) => {
  const place = await Place.create({ ...pick(req.body, PLACE_FIELDS), schedule: req.schedule._id });
  res.status(201).json(place);
});

//@desc Update place
//@route PUT /api/places/:id
const updatePlace = asyncHandler(async (req, res) => {
  const place = await Place.findByIdAndUpdate(req.doc._id, pick(req.body, PLACE_FIELDS), {
    new: true,
    runValidators: true,
  });
  res.status(200).json(place);
});

//@desc Delete place
//@route DELETE /api/places/:id
const deletePlace = asyncHandler(async (req, res) => {
  await req.doc.deleteOne();
  res.status(200).json({ message: "장소를 삭제했습니다." });
});

//@desc 네이버 지역 검색 API 중계 (키는 서버 .env에만 보관)
//@route GET /api/places/search?query=
const searchPlaces = asyncHandler(async (req, res) => {
  const query = req.query.query;
  if (!query) {
    throw httpError(400, "검색어를 입력해 주세요.");
  }
  if (!process.env.NAVER_CLIENT_ID || !process.env.NAVER_CLIENT_SECRET) {
    throw httpError(500, "네이버 검색 API 키가 설정되지 않았습니다.");
  }

  const url = `https://openapi.naver.com/v1/search/local.json?display=5&query=${encodeURIComponent(String(query))}`;
  const response = await fetch(url, {
    headers: {
      "X-Naver-Client-Id": process.env.NAVER_CLIENT_ID,
      "X-Naver-Client-Secret": process.env.NAVER_CLIENT_SECRET,
    },
  });
  if (!response.ok) {
    throw httpError(502, "장소 검색에 실패했습니다.");
  }

  const data = await response.json();
  // 네이버는 제목에 <b> 태그를 넣고, 좌표를 WGS84 × 10,000,000 정수로 줌
  const places = data.items.map((item) => ({
    placeName: item.title.replace(/<[^>]+>/g, ""),
    address: item.roadAddress || item.address,
    category: item.category,
    lat: Number(item.mapy) / 1e7,
    lng: Number(item.mapx) / 1e7,
  }));
  res.status(200).json(places);
});

module.exports = { createPlace, updatePlace, deletePlace, searchPlaces };

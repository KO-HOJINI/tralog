// placeController.js - 장소 추가, 수정, 삭제, 네이버 장소 검색

const asyncHandler = require("express-async-handler");
const Place = require("../models/placeModel");
const httpError = require("../utils/httpError");
const pick = require("../utils/pick");
require("dotenv").config();

const PLACE_FIELDS = ["day", "order", "visitTime", "placeName", "memo", "lat", "lng"];
// ※ AI 도움 - 00:00~23:59 시간 형식 정규식
//   이유: 25:99 같은 잘못된 시간이 저장되지 않게 하고 싶었는데, 정규식을 직접 짜기 어려워 도움받음
const TIME_FORMAT = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

// 장소 값 검사 (ch9처럼 컨트롤러에서 확인). 수정할 때는 보낸 값만 검사
const checkPlace = (data) => {
  if (data.day !== undefined && (isNaN(data.day) || data.day < 1)) {
    throw httpError(400, "day는 1 이상이어야 합니다.");
  }
  if (data.visitTime !== undefined && !TIME_FORMAT.test(data.visitTime)) {
    throw httpError(400, "방문 시간은 HH:MM 형식이어야 합니다.");
  }
  if (data.placeName !== undefined && !data.placeName) {
    throw httpError(400, "장소 이름을 입력해 주세요.");
  }
};

//@desc Create place
//@route POST /api/schedules/:id/places
const createPlace = asyncHandler(async (req, res) => {
  const data = pick(req.body, PLACE_FIELDS);
  checkPlace(data);
  const place = await Place.create({ ...data, schedule: req.schedule._id });
  res.status(201).json(place);
});

//@desc Update place
//@route PUT /api/places/:id
const updatePlace = asyncHandler(async (req, res) => {
  const data = pick(req.body, PLACE_FIELDS);
  checkPlace(data);
  const place = await Place.findByIdAndUpdate(req.doc._id, data, { new: true });
  res.status(200).json(place);
});

//@desc Delete place
//@route DELETE /api/places/:id
const deletePlace = asyncHandler(async (req, res) => {
  await Place.findByIdAndDelete(req.doc._id);
  res.status(200).json({ message: "장소를 삭제했습니다." });
});

//@desc 네이버 지역 검색 API 중계 (키는 서버 .env에만 보관)
// ※ AI 도움 - 서버에서 fetch로 외부 API 호출, encodeURIComponent, 네이버 응답 형식 변환
//   이유: 네이버 검색 키를 브라우저에 노출하지 않으려고 서버가 대신 호출하게 했는데, 서버에서 외부 API를 부르는 방법과 응답 좌표 변환을 몰라 도움받음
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

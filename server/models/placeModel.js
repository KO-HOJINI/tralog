// placeModel.js - 일정의 방문 장소 스키마
// 검증은 required만 쓰고, 값 범위·형식은 컨트롤러에서 확인

const mongoose = require("mongoose");

const placeSchema = new mongoose.Schema(
  {
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    // 몇째 날인지 (1부터)
    day: {
      type: Number,
      required: [true, "몇째 날인지 입력해 주세요."],
    },
    order: {
      type: Number,
      default: 0,
    },
    // "HH:MM"
    visitTime: {
      type: String,
      required: [true, "방문 시간을 입력해 주세요."],
    },
    placeName: {
      type: String,
      required: [true, "장소 이름을 입력해 주세요."],
    },
    memo: {
      type: String,
    },
    lat: {
      type: Number,
    },
    lng: {
      type: Number,
    },
  },
  {
    timestamps: true,
  }
);

const Place = mongoose.model("Place", placeSchema);
module.exports = Place;

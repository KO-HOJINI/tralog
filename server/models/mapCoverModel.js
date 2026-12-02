// mapCoverModel.js - 나만의 지도 지역별 대표사진 스키마
// 검증은 required만 쓰고, 값 범위·형식은 컨트롤러에서 확인

const mongoose = require("mongoose");

// 나만의 지도 지역별 대표사진 (한 사람당 지역마다 1장).
// 원본 사진이 지워져도 남도록 복사본을 저장
const mapCoverSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    region: {
      type: String,
      required: [true, "지역을 입력해 주세요."],
    },
    imageData: {
      type: String,
      required: [true, "사진 데이터가 없습니다."],
    },
  },
  {
    timestamps: true,
  }
);

const MapCover = mongoose.model("MapCover", mapCoverSchema);
module.exports = MapCover;

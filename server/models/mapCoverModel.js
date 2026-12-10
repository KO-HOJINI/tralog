// mapCoverModel.js - 나만의 지도 지역별 대표사진 스키마

const mongoose = require("mongoose");

// 나만의 지도 지역별 대표사진 (한 사람당 지역마다 1장).
// 사진 데이터를 그대로 저장하고, 원본 사진이 지워지면 함께 지움 (photoController의 deletePhotoAndCover)
const mapCoverSchema = new mongoose.Schema(
  {
    // ※ AI 도움 - ObjectId 타입 (scheduleModel.js와 같음)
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

const mongoose = require("mongoose");

// 나만의 지도 지역별 대표사진. 원본 사진이 지워져도 남도록 복사본을 저장
const mapCoverSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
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

// 한 사람당 지역마다 대표사진 1장
mapCoverSchema.index({ user: 1, region: 1 }, { unique: true });

const MapCover = mongoose.model("MapCover", mapCoverSchema);
module.exports = MapCover;

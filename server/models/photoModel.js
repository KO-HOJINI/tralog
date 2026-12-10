// photoModel.js - 여행 사진 스키마

const mongoose = require("mongoose");

// 사진은 Base64 글자로 DB에 저장. 문서 하나가 16MB를 넘지 않게 사진 1장을 문서 1개로 저장
const photoSchema = new mongoose.Schema(
  {
    // 일정에서 올린 사진이면 그 일정, 나만의 지도에서 일정 없이 올린 개인 사진이면 비어 있음
    // ※ AI 도움 - ObjectId 타입 (scheduleModel.js와 같음)
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
    },
    uploader: {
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

const Photo = mongoose.model("Photo", photoSchema);
module.exports = Photo;

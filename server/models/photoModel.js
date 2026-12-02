// photoModel.js - 여행 사진 스키마
// 검증은 required만 쓰고, 값 범위·형식은 컨트롤러에서 확인

const mongoose = require("mongoose");

// 사진 1장 = 문서 1개 (문서 하나당 16MB 제한 대비)
// ponytail: 프로토타입이라 Base64로 DB에 저장. 사진이 늘면 오브젝트 스토리지에 파일을 두고 URL만 저장하도록 전환
const photoSchema = new mongoose.Schema(
  {
    // 일정에서 올린 사진이면 그 일정, 나만의 지도에서 일정 없이 올린 개인 사진이면 비어 있음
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

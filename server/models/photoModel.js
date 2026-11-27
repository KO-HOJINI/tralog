const mongoose = require("mongoose");

// 사진 1장 = 문서 1개 (문서 하나당 16MB 제한 대비)
// ponytail: 프로토타입이라 Base64로 DB에 저장. 사진이 늘면 오브젝트 스토리지에 파일을 두고 URL만 저장하도록 전환
const photoSchema = new mongoose.Schema(
  {
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Schedule",
      required: true,
    },
    uploader: {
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

photoSchema.index({ schedule: 1, region: 1 });

const Photo = mongoose.model("Photo", photoSchema);
module.exports = Photo;

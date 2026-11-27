const mongoose = require("mongoose");

const placeSchema = new mongoose.Schema(
  {
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Schedule",
      required: true,
    },
    day: {
      type: Number,
      required: [true, "몇째 날인지 입력해 주세요."],
      min: [1, "day는 1 이상이어야 합니다."],
    },
    order: {
      type: Number,
      default: 0,
    },
    visitTime: {
      type: String,
      required: [true, "방문 시간을 입력해 주세요."],
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, "방문 시간은 HH:MM 형식이어야 합니다."],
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

placeSchema.index({ schedule: 1, day: 1, order: 1 });

const Place = mongoose.model("Place", placeSchema);
module.exports = Place;

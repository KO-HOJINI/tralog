const mongoose = require("mongoose");

// 일행은 일정과 항상 함께 읽고 수가 적어서 일정 안에 내장
const companionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: ["read", "edit"],
      default: "read",
    },
  },
  { _id: false }
);

const scheduleSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "일정 제목을 입력해 주세요."],
    },
    region: {
      type: String,
      required: [true, "지역을 입력해 주세요."],
    },
    startDate: {
      type: Date,
      required: [true, "시작일을 입력해 주세요."],
    },
    endDate: {
      type: Date,
      required: [true, "종료일을 입력해 주세요."],
      // 수정은 findById + save로 해야 this가 문서를 가리켜 이 검증이 동작함
      validate: {
        validator: function (value) {
          return !this.startDate || value >= this.startDate;
        },
        message: "종료일은 시작일보다 빠를 수 없습니다.",
      },
    },
    status: {
      type: String,
      enum: ["planning", "completed"],
      default: "planning",
    },
    companions: [companionSchema],
  },
  {
    timestamps: true,
  }
);

scheduleSchema.index({ "companions.user": 1 });

const Schedule = mongoose.model("Schedule", scheduleSchema);
module.exports = Schedule;

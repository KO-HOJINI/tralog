// scheduleModel.js - 여행 일정 (일행 포함) 스키마
// 검증은 required만 쓰고, 값 범위·형식은 컨트롤러에서 확인

const mongoose = require("mongoose");

const scheduleSchema = new mongoose.Schema(
  {
    // 일정을 만든 회원의 _id
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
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
    },
    // "planning" 또는 "completed"
    status: {
      type: String,
      default: "planning",
    },
    // 일행은 일정과 항상 함께 읽고 수가 적어서 일정 안에 배열로 저장. role은 "read" 또는 "edit"
    companions: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          required: true,
        },
        role: {
          type: String,
          default: "read",
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

const Schedule = mongoose.model("Schedule", scheduleSchema);
module.exports = Schedule;

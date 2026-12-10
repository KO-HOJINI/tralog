// scheduleModel.js - 여행 일정 (일행 포함) 스키마

const mongoose = require("mongoose");

const scheduleSchema = new mongoose.Schema(
  {
    // 일정을 만든 회원의 _id
    // ※ AI 도움 - ObjectId 타입, 일행 내장 배열(companions), id는 String()으로 바꿔 비교
    //   이유: 일정과 회원, 장소를 서로 연결하고 싶었는데, 강의 스키마는 String, Number, Date만 다뤄서 다른 문서의 _id를 저장하는 방법을 도움받음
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

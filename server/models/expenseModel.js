// expenseModel.js - 일정의 가계부 지출 스키마
// 검증은 required만 쓰고, 값 범위·형식은 컨트롤러에서 확인

const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema(
  {
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    // 식비 · 숙소 · 교통 · 기타
    category: {
      type: String,
      required: [true, "카테고리를 선택해 주세요."],
    },
    detail: {
      type: String,
      required: [true, "지출 내용을 입력해 주세요."],
    },
    amount: {
      type: Number,
      required: [true, "금액을 입력해 주세요."],
    },
    // 몇째 날 지출인지 (없으면 미지정)
    day: {
      type: Number,
    },
  },
  {
    timestamps: true,
  }
);

const Expense = mongoose.model("Expense", expenseSchema);
module.exports = Expense;

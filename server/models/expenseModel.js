const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema(
  {
    schedule: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Schedule",
      required: true,
      index: true,
    },
    category: {
      type: String,
      required: [true, "카테고리를 선택해 주세요."],
      enum: {
        values: ["식비", "숙소", "교통", "기타"],
        message: "카테고리는 식비, 숙소, 교통, 기타 중 하나입니다.",
      },
    },
    detail: {
      type: String,
      required: [true, "지출 내용을 입력해 주세요."],
    },
    amount: {
      type: Number,
      required: [true, "금액을 입력해 주세요."],
      min: [0, "금액은 0 이상이어야 합니다."],
    },
    day: {
      type: Number,
      min: [1, "day는 1 이상이어야 합니다."],
    },
  },
  {
    timestamps: true,
  }
);

const Expense = mongoose.model("Expense", expenseSchema);
module.exports = Expense;

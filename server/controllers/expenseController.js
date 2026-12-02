// expenseController.js - 가계부 지출 추가, 삭제

const asyncHandler = require("express-async-handler");
const Expense = require("../models/expenseModel");
const httpError = require("../utils/httpError");
const pick = require("../utils/pick");

const EXPENSE_FIELDS = ["category", "detail", "amount", "day"];
const CATEGORIES = ["식비", "숙소", "교통", "기타"];

//@desc Create expense
//@route POST /api/schedules/:id/expenses
const createExpense = asyncHandler(async (req, res) => {
  const data = pick(req.body, EXPENSE_FIELDS);
  if (!CATEGORIES.includes(data.category)) {
    throw httpError(400, "카테고리는 식비, 숙소, 교통, 기타 중 하나입니다.");
  }
  if (isNaN(data.amount) || data.amount === "" || data.amount < 0) {
    throw httpError(400, "금액은 0 이상이어야 합니다.");
  }
  if (data.day !== undefined && data.day !== null && (isNaN(data.day) || data.day < 1)) {
    throw httpError(400, "day는 1 이상이어야 합니다.");
  }
  const expense = await Expense.create({ ...data, schedule: req.schedule._id });
  res.status(201).json(expense);
});

//@desc Delete expense
//@route DELETE /api/expenses/:id
const deleteExpense = asyncHandler(async (req, res) => {
  await Expense.findByIdAndDelete(req.doc._id);
  res.status(200).json({ message: "지출 기록을 삭제했습니다." });
});

module.exports = { createExpense, deleteExpense };

const asyncHandler = require("express-async-handler");
const Expense = require("../models/expenseModel");
const pick = require("../utils/pick");

const EXPENSE_FIELDS = ["category", "detail", "amount", "day"];

//@desc Create expense
//@route POST /api/schedules/:id/expenses
const createExpense = asyncHandler(async (req, res) => {
  const expense = await Expense.create({ ...pick(req.body, EXPENSE_FIELDS), schedule: req.schedule._id });
  res.status(201).json(expense);
});

//@desc Delete expense
//@route DELETE /api/expenses/:id
const deleteExpense = asyncHandler(async (req, res) => {
  await req.doc.deleteOne();
  res.status(200).json({ message: "지출 기록을 삭제했습니다." });
});

module.exports = { createExpense, deleteExpense };

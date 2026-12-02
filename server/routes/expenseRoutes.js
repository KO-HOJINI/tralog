// expenseRoutes.js - 지출 삭제 API 라우터

const express = require("express");
const router = express.Router();
const checkLogin = require("../middlewares/checkLogin");
const { checkScheduleAccess } = require("../middlewares/checkScheduleAccess");
const Expense = require("../models/expenseModel");
const { deleteExpense } = require("../controllers/expenseController");

const EDIT = ["owner", "edit"];

router.use(checkLogin);

router.route("/:id").delete(checkScheduleAccess(EDIT, Expense), deleteExpense);

module.exports = router;

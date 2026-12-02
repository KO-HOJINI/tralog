// scheduleRoutes.js - 일정, 일행, 장소 추가, 지출 추가 API 라우터

const express = require("express");
const router = express.Router();
const checkLogin = require("../middlewares/checkLogin");
const { checkScheduleAccess } = require("../middlewares/checkScheduleAccess");
const {
  getSchedules,
  createSchedule,
  getSchedule,
  updateSchedule,
  deleteSchedule,
  addCompanion,
  removeCompanion,
  copySchedule,
} = require("../controllers/scheduleController");
const { createPlace } = require("../controllers/placeController");
const { createExpense } = require("../controllers/expenseController");

// 역할별 허용 목록 (계획서 권한표)
const VIEW = ["owner", "edit", "read", "admin"];
const EDIT = ["owner", "edit"];
const OWNER = ["owner"];
const REMOVE = ["owner", "admin"];
const COPY = ["owner", "edit", "read"];

router.use(checkLogin);

router.route("/").get(getSchedules).post(createSchedule);

router
  .route("/:id")
  .get(checkScheduleAccess(VIEW), getSchedule)
  .put(checkScheduleAccess(EDIT), updateSchedule)
  .delete(checkScheduleAccess(REMOVE), deleteSchedule);

router.route("/:id/places").post(checkScheduleAccess(EDIT), createPlace);
router.route("/:id/expenses").post(checkScheduleAccess(EDIT), createExpense);
router.route("/:id/companions").post(checkScheduleAccess(OWNER), addCompanion);
router.route("/:id/companions/:userId").delete(checkScheduleAccess(OWNER), removeCompanion);
router.route("/:id/copy").post(checkScheduleAccess(COPY), copySchedule);

module.exports = router;

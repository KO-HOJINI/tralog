// adminRoutes.js - 관리자 화면 (EJS) 라우터

const express = require("express");
const router = express.Router();
const checkAdmin = require("../middlewares/checkAdmin");
const {
  getLogin,
  loginAdmin,
  logout,
  getDashboard,
  getUsers,
  updateUserRole,
  deleteUser,
  getSchedules,
  deleteSchedule,
} = require("../controllers/adminController");

router.route("/login").get(getLogin).post(loginAdmin);
router.route("/logout").get(logout);

router.route("/").get(checkAdmin, getDashboard);
router.route("/users").get(checkAdmin, getUsers);
router.route("/users/:id").put(checkAdmin, updateUserRole).delete(checkAdmin, deleteUser);
router.route("/schedules").get(checkAdmin, getSchedules);
router.route("/schedules/:id").delete(checkAdmin, deleteSchedule);

module.exports = router;

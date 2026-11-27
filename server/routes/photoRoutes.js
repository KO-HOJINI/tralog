const express = require("express");
const router = express.Router();
const checkLogin = require("../middlewares/checkLogin");
const checkScheduleAccess = require("../middlewares/checkScheduleAccess");
const Photo = require("../models/photoModel");
const { createPhoto, deletePhoto } = require("../controllers/photoController");

const EDIT = ["owner", "edit"];

router.use(checkLogin);

// 업로드는 body의 scheduleId로 권한 확인
router.route("/").post(checkScheduleAccess(EDIT), createPhoto);
router.route("/:id").delete(checkScheduleAccess(EDIT, Photo), deletePhoto);

module.exports = router;

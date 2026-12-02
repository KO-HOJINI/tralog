// placeRoutes.js - 장소 수정, 삭제, 검색 API 라우터

const express = require("express");
const router = express.Router();
const checkLogin = require("../middlewares/checkLogin");
const { checkScheduleAccess } = require("../middlewares/checkScheduleAccess");
const Place = require("../models/placeModel");
const { updatePlace, deletePlace, searchPlaces } = require("../controllers/placeController");

const EDIT = ["owner", "edit"];

router.use(checkLogin);

// /:id보다 먼저 등록해야 "search"를 id로 착각하지 않음
router.route("/search").get(searchPlaces);

router
  .route("/:id")
  .put(checkScheduleAccess(EDIT, Place), updatePlace)
  .delete(checkScheduleAccess(EDIT, Place), deletePlace);

module.exports = router;

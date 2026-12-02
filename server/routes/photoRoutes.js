// photoRoutes.js - 사진 업로드, 삭제 API 라우터

const express = require("express");
const router = express.Router();
const checkLogin = require("../middlewares/checkLogin");
const { createPhoto, deletePhoto } = require("../controllers/photoController");

router.use(checkLogin);

// 일정 사진과 개인 사진의 권한이 달라서 컨트롤러에서 확인
router.route("/").post(createPhoto);
router.route("/:id").delete(deletePhoto);

module.exports = router;

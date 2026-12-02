// mapRoutes.js - 나만의 지도 API 라우터

const express = require("express");
const router = express.Router();
const checkLogin = require("../middlewares/checkLogin");
const { getMap, getRegion, putCover } = require("../controllers/mapController");

router.use(checkLogin);

router.route("/").get(getMap);
router.route("/covers/:region").put(putCover);
router.route("/:region").get(getRegion);

module.exports = router;

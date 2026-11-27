const express = require("express");
const router = express.Router();
const checkLogin = require("../middlewares/checkLogin");
const { getMap, putCover } = require("../controllers/mapController");

router.use(checkLogin);

router.route("/").get(getMap);
router.route("/covers/:region").put(putCover);

module.exports = router;

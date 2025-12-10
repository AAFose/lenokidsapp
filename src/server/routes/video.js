const express = require("express");
const router = express.Router();
const videosController = require("../controllers/videoController");

router.get("/", videosController.getAllVideos);
router.get("/session/:sessionId", videosController.getVideosBySession);

module.exports = router;


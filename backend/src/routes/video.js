const express = require("express");
const router = express.Router();
const videosController = require("../controllers/videoController");

router.get("/", videosController.getAllVideos);
router.get("/session/:sessionId", videosController.getVideosBySession);
router.post("/", videosController.addVideo);
router.put("/:videoId", videosController.updateVideo);
router.delete("/:videoId", videosController.deleteVideo);

module.exports = router;

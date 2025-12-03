const express = require("express");
const router = express.Router();
const videoLogController = require("../controllers/videoLogsController");

// Mark video started
router.post("/start", videoLogController.startVideoLog);

// Mark video watched / finished
router.post("/finish", videoLogController.updateVideoLog);

// Get user video logs
router.get("/:userId", videoLogController.getUserVideoLogs);

module.exports = router;

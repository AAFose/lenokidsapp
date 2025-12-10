const express = require("express");
const router = express.Router();
const videoLogController = require("../controllers/videoLogsController");

router.post("/start", videoLogController.startVideoLog);
router.post("/finish", videoLogController.completeVideoLog);
router.get("/:userId", async (req, res) => {
  // Get user video logs - implement if needed
  res.json({ message: 'Feature coming soon' });
});

module.exports = router;


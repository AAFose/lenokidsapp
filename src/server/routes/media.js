const express = require('express');
const router = express.Router();
const mediaController = require('../controllers/mediaController');

router.get('/', mediaController.getAllMedia);
router.get('/videos', mediaController.getVideoMedia);
router.get('/:mediaId', mediaController.getMediaById);

module.exports = router;


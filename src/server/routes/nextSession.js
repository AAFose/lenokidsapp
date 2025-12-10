const express = require('express');
const router = express.Router();
const nextSessionController = require('../controllers/nextSessionController');

router.get('/:childId/:levelId', nextSessionController.getNextSession);

module.exports = router;


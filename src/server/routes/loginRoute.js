const express = require('express');
const router = express.Router();
const { loginRequest, loginVerify } = require('../controllers/loginController');

router.post('/request', loginRequest);
router.post('/verify', loginVerify);

module.exports = router;


const express = require('express');
const {
  createRegistration,
  getRegistrations,
  getRegistrationById
} = require('../controllers/registrationController');

const router = express.Router();

router.post('/', createRegistration);
router.get('/', getRegistrations);
router.get('/:id', getRegistrationById);

module.exports = router;


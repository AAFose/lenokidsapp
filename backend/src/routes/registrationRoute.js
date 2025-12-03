// backend/routes/registrationRoutes.js
const express = require('express');
const {
  createRegistration,
  getRegistrations,
  getRegistrationById
} = require('../controllers/registrationController');

const router = express.Router();

// POST /api/registration - create a new registration
router.post('/', createRegistration);

// GET /api/registration - get all registrations
router.get('/', getRegistrations);

// GET /api/registration/:id - get registration by ID
router.get('/:id', getRegistrationById);

module.exports = router;

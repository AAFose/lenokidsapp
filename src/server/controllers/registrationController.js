// controllers/registrationController.js - Updated for Cosmos DB
const cosmosService = require('../services/cosmosService');

const createRegistration = async (req, res) => {
  const { name, surname, age, grade, school, location, parentEmail, progress } = req.body;

  try {
    const registration = {
      id: `reg_${Date.now()}`,
      name,
      surname,
      age,
      grade,
      school,
      location,
      parent_email: parentEmail || null,
      progress: progress || {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const created = await cosmosService.createItem('users', registration);

    res.status(201).json({
      success: true,
      child: created,
    });
  } catch (err) {
    console.error('Error creating registration:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to create registration',
      error: err.message,
    });
  }
};

const getRegistrations = async (req, res) => {
  try {
    const registrations = await cosmosService.query('users', {
      query: 'SELECT * FROM c ORDER BY c.createdAt DESC'
    });

    res.status(200).json({
      success: true,
      children: registrations,
    });
  } catch (err) {
    console.error('Error fetching registrations:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch registrations',
      error: err.message,
    });
  }
};

const getRegistrationById = async (req, res) => {
  const { id } = req.params;
  try {
    const registration = await cosmosService.getItem('users', id, id);

    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found',
      });
    }

    res.status(200).json({
      success: true,
      child: registration,
    });
  } catch (err) {
    console.error('Error fetching registration by ID:', err);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch registration',
      error: err.message,
    });
  }
};

module.exports = {
  createRegistration,
  getRegistrations,
  getRegistrationById,
};


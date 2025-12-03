// backend/controllers/registrationController.js
const pool = require('../config/database'); // your PostgreSQL pool connection

// Create a new child registration
const createRegistration = async (req, res) => {
  const { name, surname, age, grade, school, location, parentEmail, progress } = req.body;

  try {
    const query = `
      INSERT INTO registration (name, surname, age, grade, school, location, parent_email, progress)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *;
    `;

    const values = [
      name,
      surname,
      age,
      grade,
      school,
      location,
      parentEmail || null,
      progress || {},
    ];

    const result = await pool.query(query, values);

    res.status(201).json({
      success: true,
      child: result.rows[0],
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

// Get all registered children
const getRegistrations = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM registration ORDER BY created_at DESC');

    res.status(200).json({
      success: true,
      children: result.rows,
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

// Get a single registration by ID
const getRegistrationById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('SELECT * FROM registration WHERE id = $1', [id]);

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found',
      });
    }

    res.status(200).json({
      success: true,
      child: result.rows[0],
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

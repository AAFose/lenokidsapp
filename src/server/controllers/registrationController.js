// controllers/registrationController.js - Updated for Cosmos DB with phone/email support
const cosmosService = require('../services/cosmosService');
const validationService = require('../services/validationService');

// Helper to normalize phone number
const normalizePhone = (phone) => {
  if (!phone) return null;
  return phone.replace(/[\s\-\(\)\+]/g, '');
};

const createRegistration = async (req, res) => {
  const { name, surname, age, grade, school, location, parentEmail, phone, progress } = req.body;

  // Log incoming request for debugging
  console.log('Registration request:', { name, surname, age, grade, school, location, parentEmail, phone: phone ? 'provided' : 'not provided' });

  // Validation
  if (!name || !name.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Name is required',
    });
  }

  if (!surname || !surname.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Surname is required',
    });
  }

  if (!age || isNaN(parseInt(age))) {
    return res.status(400).json({
      success: false,
      message: 'Please tell us a valid age so we can make the lessons just right for you.',
      code: 'INVALID_AGE',
    });
  }

  const ageNum = parseInt(age);
  // Strict age range: 5–13
  if (ageNum < 5 || ageNum > 13) {
    return res.status(400).json({
      success: false,
      message: 'LenoKids is made for children aged 5 to 13. Unfortunately we cannot complete registration for this age.',
      code: 'AGE_NOT_ALLOWED',
    });
  }

  // Must have either email or phone
  if (!parentEmail && !phone) {
    return res.status(400).json({
      success: false,
      message: 'Please provide either a parent email or a phone number so we can send updates and login codes.',
      code: 'CONTACT_REQUIRED',
    });
  }

  // Validate email if provided
  if (parentEmail && !validationService.isValidEmail(parentEmail)) {
    return res.status(400).json({
      success: false,
      message: 'Please enter a valid email address (for example: parent@example.com).',
      code: 'INVALID_EMAIL',
    });
  }

  // Validate phone if provided
  if (phone && phone.trim()) {
    if (!validationService.isValidPhoneNumber(phone)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid phone number with 10 to 15 digits.',
        code: 'INVALID_PHONE',
      });
    }
  }

  try {
    const normalizedPhone = phone ? normalizePhone(phone) : null;

    // Duplicate / already-registered checks
    if (parentEmail) {
      try {
        const existingByEmail = await cosmosService.getUserByEmail(parentEmail.trim().toLowerCase());
        if (existingByEmail) {
          return res.status(409).json({
            success: false,
            message: 'It looks like this email is already registered. Please log in instead or use a different email.',
            code: 'DUPLICATE_EMAIL',
          });
        }
      } catch (dupErr) {
        console.warn('Error checking duplicate by email:', dupErr.message);
      }
    }

    if (normalizedPhone) {
      try {
        const existingChild = await cosmosService.getUserByPhone(normalizedPhone);
        if (existingChild) {
          return res.status(409).json({
            success: false,
            message: 'This phone number is already linked to a child profile. Please log in instead of registering again.',
            code: 'DUPLICATE_PHONE',
          });
        }
      } catch (dupPhoneErr) {
        // If the child is not found, getUserByPhone will return null or throw; ignore not-found
        if (dupPhoneErr.code !== 'NotFound') {
          console.warn('Error checking duplicate by phone:', dupPhoneErr.message);
        }
      }
    }

    const registration = {
      id: `reg_${Date.now()}`,
      name,
      surname,
      age: ageNum,
      grade: grade || null,
      school: school || null,
      location: location || null,
      parent_email: parentEmail || null,
      phone: normalizedPhone || null,
      progress: progress || {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const created = await cosmosService.createItem('users', registration);

    // Also create/update in child container if phone is provided
    if (normalizedPhone) {
      try {
        const existingChild = await cosmosService.getUserByPhone(normalizedPhone);
        if (existingChild) {
          await cosmosService.updateChild(normalizedPhone, {
            name,
            surname,
            age: ageNum,
            grade: grade || null,
            school: school || null,
            location: location || null,
            parentemail: parentEmail || null,
          });
        } else {
          await cosmosService.createChild({
            phonenumber: normalizedPhone,
            name,
            surname,
            age: ageNum,
            grade: grade || null,
            school: school || null,
            location: location || null,
            parentemail: parentEmail || null,
          });
        }
      } catch (childErr) {
        console.error('Error syncing to child container:', childErr);
        // Don't fail registration if child container update fails
      }
    }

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


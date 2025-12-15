// controllers/loginController.js - Updated for Cosmos DB with OTP support for email or phone
const cosmosService = require('../services/cosmosService');
const validationService = require('../services/validationService');
const nodemailer = require('nodemailer');
const whatsappService = require('../../whatsapp/services/whatsappService');
const { WHATSAPP_API_URL, WHATSAPP_ACCESS_TOKEN } = require('../config/whatsapp');

const otpStore = {};

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

// Helper to normalize phone number (remove + and spaces)
const normalizePhone = (phone) => {
  if (!phone) return null;
  return phone.replace(/[\s\-\(\)\+]/g, '');
};

exports.loginRequest = async (req, res) => {
  const { name, email, phone } = req.body;

  const safeName = (name && name.trim()) || 'Guest';
  const whatsappConfigured = Boolean(WHATSAPP_API_URL && WHATSAPP_ACCESS_TOKEN);
  const emailConfigured = Boolean(process.env.EMAIL_USER && process.env.EMAIL_PASS);

  // Need either email or phone
  if (!email && !phone) {
    return res.status(400).json({ error: 'Either email or phone number is required' });
  }

  // Validate email if provided
  if (email && !validationService.isValidEmail(email)) {
    return res.status(400).json({ error: 'Invalid email format' });
  }

  // Validate phone if provided
  if (phone && !validationService.isValidPhoneNumber(phone)) {
    return res.status(400).json({ error: 'Invalid phone number format' });
  }

  try {
    const normalizedPhone = phone ? normalizePhone(phone) : null;
    let child = null;
    let provisional = false;

    // If email provided, try to find existing user (keep legacy flow)
    if (email) {
      const registrations = await cosmosService.query('users', {
        query: 'SELECT * FROM c WHERE (c.parent_email = @email OR c.email = @email)',
        parameters: [{ name: '@email', value: email }]
      });
      if (registrations.length > 0) {
        child = registrations[0];
      }
    }

    // If phone provided, allow login even if not in DB
    if (!child && normalizedPhone) {
      const childByPhone = await cosmosService.getUserByPhone(normalizedPhone);
      if (childByPhone) {
        child = childByPhone;
      } else {
        // Provisional access without registration
        provisional = true;
        child = {
          id: `guest_${normalizedPhone}`,
          phonenumber: normalizedPhone,
          phone: normalizedPhone,
          name: safeName,
          provisional: true,
          note: 'To have a full profile you need to register.'
        };
      }
    }

    // If still not found and only email given, allow provisional access
    if (!child && email) {
      provisional = true;
      child = {
        id: `guest_email_${Date.now()}`,
        email,
        name: safeName,
        provisional: true,
        note: 'To have a full profile you need to register.'
      };
    }

    const otp = generateOTP();
    const identifier = email || normalizedPhone;
    otpStore[identifier] = { otp, child, provisional, expires: Date.now() + 10 * 60 * 1000 };

    // Send OTP via email if email provided
    if (email) {
      if (!emailConfigured) {
        console.warn('EMAIL creds not configured; skipping email send');
        if (normalizedPhone && whatsappConfigured) {
          await whatsappService.sendMessage(
            normalizedPhone,
            `Your LenoKids login code is: ${otp}\n\nThis code will expire in 10 minutes.`
          );
          return res.json({ message: 'OTP sent to WhatsApp (email not configured)', method: 'whatsapp', provisional });
        }
        return res.status(500).json({ error: 'Email not configured. Please use phone/WhatsApp login.' });
      }
      try {
        await transporter.sendMail({
          from: process.env.EMAIL_USER,
          to: email,
          subject: 'Your LenoKids Login Code',
          text: `Your login code is: ${otp}`
        });
        return res.json({ message: 'OTP sent to email', method: 'email', provisional });
      } catch (emailErr) {
        console.error('Error sending email OTP:', emailErr);
        // If email fails and phone is provided, try phone
        if (normalizedPhone) {
          if (whatsappConfigured) {
            await whatsappService.sendMessage(
              normalizedPhone,
              `Your LenoKids login code is: ${otp}\n\nThis code will expire in 10 minutes.`
            );
            return res.json({ message: 'OTP sent to WhatsApp', method: 'whatsapp', provisional });
          }
        }
        return res.status(500).json({ error: 'Failed to send OTP via email' });
      }
    }

    // Send OTP via WhatsApp if phone provided
    if (normalizedPhone) {
      try {
        if (whatsappConfigured) {
          try {
            await whatsappService.sendMessage(
              normalizedPhone,
              `Your LenoKids login code is: ${otp}\n\nThis code will expire in 10 minutes.`
            );
            return res.json({ message: 'OTP sent to WhatsApp', method: 'whatsapp', provisional });
          } catch (whatsappErr) {
            console.error('Error sending WhatsApp OTP:', whatsappErr?.response?.data || whatsappErr.message);
            return res.status(500).json({ error: 'Failed to send OTP via WhatsApp. Check access token/phone number ID.' });
          }
        }
        return res.status(500).json({ error: 'WhatsApp not configured for sending OTP' });
      } catch (whatsappErr) {
        console.error('Error sending WhatsApp OTP:', whatsappErr?.response?.data || whatsappErr.message);
        return res.status(500).json({ error: 'Failed to send OTP via WhatsApp' });
      }
    }

    return res.status(400).json({ error: 'Unable to send OTP' });
  } catch (err) {
    console.error('Login request error:', err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.loginVerify = (req, res) => {
  const { email, phone, otp } = req.body;

  if (!otp) {
    return res.status(400).json({ error: 'OTP is required' });
  }

  const identifier = email || (phone ? normalizePhone(phone) : null);
  if (!identifier) {
    return res.status(400).json({ error: 'Email or phone is required' });
  }

  const record = otpStore[identifier];
  if (!record) {
    return res.status(400).json({ error: 'No OTP request found. Please request a new OTP.' });
  }
  
  if (Date.now() > record.expires) {
    delete otpStore[identifier];
    return res.status(400).json({ error: 'OTP expired. Please request a new OTP.' });
  }

  if (record.otp !== otp) {
    return res.status(400).json({ error: 'Invalid OTP' });
  }

  const { child, provisional } = record;
  delete otpStore[identifier];

  res.json({ child, provisional, message: provisional ? 'To have a profile you need to register.' : undefined });
};


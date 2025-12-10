// controllers/loginController.js - Updated for Cosmos DB
const cosmosService = require('../services/cosmosService');
const nodemailer = require('nodemailer');

const otpStore = {};

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

const generateOTP = () => Math.floor(100000 + Math.random() * 900000).toString();

exports.loginRequest = async (req, res) => {
  const { name, email } = req.body;

  if (!name || !email) return res.status(400).json({ error: 'Name and email are required' });

  try {
    const registrations = await cosmosService.query('users', {
      query: 'SELECT * FROM c WHERE c.name = @name AND c.parent_email = @email',
      parameters: [
        { name: '@name', value: name },
        { name: '@email', value: email }
      ]
    });

    if (registrations.length === 0) {
      return res.status(404).json({ error: 'No registration found with this name and email' });
    }

    const child = registrations[0];
    const otp = generateOTP();
    otpStore[email] = { otp, child, expires: Date.now() + 10 * 60 * 1000 };

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Your LenoKids Login Code',
      text: `Your login code is: ${otp}`,
    });

    res.json({ message: 'OTP sent to email' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.loginVerify = (req, res) => {
  const { email, otp } = req.body;

  const record = otpStore[email];
  if (!record) return res.status(400).json({ error: 'No OTP request found' });
  if (Date.now() > record.expires) return res.status(400).json({ error: 'OTP expired' });

  if (record.otp !== otp) return res.status(400).json({ error: 'Invalid OTP' });

  const { child } = record;
  delete otpStore[email];

  res.json({ child });
};


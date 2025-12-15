import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { ArrowLeft } from 'lucide-react';
import '../styles/LoginPage.css';
import axios from 'axios';

import { API_URL } from '../config/api';
const BASE_URL = API_URL;

export function LoginPage() {
  const { setChild } = useAppContext();
  const navigate = useNavigate();

  const [step, setStep] = useState('input'); // input | otp
  const [formData, setFormData] = useState({ name: '', email: '', phone: '' });
  const [loginMethod, setLoginMethod] = useState('email'); // 'email' or 'phone'
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState(''); // For info messages

  // -------------------- HANDLE CHANGE --------------------
  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  // -------------------- HANDLE LOGIN REQUEST --------------------
  const handleLoginRequest = async (e) => {
    e.preventDefault();
    if (!formData.email && !formData.phone) {
      setError('Either email or phone number is required');
      return;
    }
    try {
      const payload = {};
      if (formData.name) payload.name = formData.name;
      if (formData.email) {
        payload.email = formData.email;
        setLoginMethod('email');
      }
      if (formData.phone) {
        payload.phone = formData.phone;
        setLoginMethod('phone');
      }
      
      const response = await axios.post(`${BASE_URL}/login/request`, payload);
      setStep('otp');
      setError('');
      const method = response.data.method || loginMethod;
      if (method === 'email') {
        setInfo(`OTP has been sent to ${formData.email}`);
      } else {
        setInfo(`OTP has been sent to your WhatsApp number ${formData.phone}`);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Error sending OTP');
    }
  };

  // -------------------- HANDLE OTP VERIFY --------------------
  const handleOtpVerify = async (e) => {
    e.preventDefault();
    try {
      const payload = { otp };
      if (formData.email) payload.email = formData.email;
      if (formData.phone) payload.phone = formData.phone;
      
      const res = await axios.post(`${BASE_URL}/login/verify`, payload);
      // On success, set the child profile in AppContext
      setChild(res.data.child);
      if (res.data.provisional) {
        setInfo('To have a profile you need to register.');
      }
      navigate('/child-dashboard');
    } catch (err) {
      setError(err.response?.data?.error || 'OTP verification failed');
    }
  };

  // -------------------- RENDER --------------------
  return (
    <div className="login-wrapper">
      <div className="card">
        <header className="form-header">
          <ArrowLeft onClick={() => navigate(-1)} style={{ cursor: 'pointer' }} />
          <h2>LenoKids Login</h2>
        </header>

        <p className="welcome-message">
          Welcome back! Enter your email or phone number to receive your login code. Name is optional.
        </p>

        {info && <p className="info-message">{info}</p>}
        {error && <p className="error-message">{error}</p>}

        {step === 'input' && (
          <form onSubmit={handleLoginRequest}>
            <label>Name (Optional)</label>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Full Name"
            />

            <label>Email (Optional)</label>
            <input
              name="email"
              type="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Email address"
            />

            <label>Phone Number (Optional - Required if no email)</label>
            <input
              name="phone"
              type="tel"
              value={formData.phone}
              onChange={handleChange}
              placeholder="Phone number (e.g., +1234567890)"
            />

            <p style={{ fontSize: '0.9em', color: '#666', marginTop: '10px' }}>
              Note: You must provide either email or phone number. If you provide phone, OTP will be sent via WhatsApp.
            </p>

            <button type="submit" className="btn-primary mt-4">Send OTP</button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleOtpVerify}>
            <label>Enter OTP*</label>
            <input
              name="otp"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6-digit code"
            />
            <button type="submit" className="btn-primary mt-4">Verify OTP</button>
          </form>
        )}
      </div>
    </div>
  );
}

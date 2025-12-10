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
  const [formData, setFormData] = useState({ name: '', email: '' });
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState(''); // For info messages

  // -------------------- HANDLE CHANGE --------------------
  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  // -------------------- HANDLE LOGIN REQUEST --------------------
  const handleLoginRequest = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email) {
      setError('Name and email are required');
      return;
    }
    try {
      await axios.post(`${BASE_URL}/login/request`, formData);
      setStep('otp');
      setError('');
      setInfo(`OTP has been sent to ${formData.email}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Error sending OTP');
    }
  };

  // -------------------- HANDLE OTP VERIFY --------------------
  const handleOtpVerify = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${BASE_URL}/login/verify`, { ...formData, otp });
      // On success, set the child profile in AppContext
      setChild(res.data.child);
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
          Welcome back! Enter your registered name and email to receive your login code.
        </p>

        {info && <p className="info-message">{info}</p>}
        {error && <p className="error-message">{error}</p>}

        {step === 'input' && (
          <form onSubmit={handleLoginRequest}>
            <label>Name*</label>
            <input
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Full Name"
            />

            <label>Email*</label>
            <input
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="Email"
            />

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

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { ArrowLeft } from 'lucide-react';
import axios from 'axios';
import '../styles/RegistrationPage.css';

import { API_URL } from '../config/api';
const BASE_URL = API_URL;

export function RegistrationPage() {
  const { setChild } = useAppContext();
  const navigate = useNavigate();

  const [step, setStep] = useState('terms'); // 'terms' or 'form'
  const [formData, setFormData] = useState({
    name: '',
    surname: '',
    age: '',
    grade: '',
    school: '',
    location: '',
    parentEmail: '',
    phone: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // -------------------- HANDLE CHANGE --------------------
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // -------------------- VALIDATE FORM --------------------
  const validateForm = () => {
    if (!formData.name.trim() || !formData.surname.trim()) {
      setError('Name and Surname are required');
      return false;
    }
    const ageNum = parseInt(formData.age);
    // App is strictly for ages 5–13
    if (isNaN(ageNum) || ageNum < 5 || ageNum > 13) {
      setError('LenoKids is for children aged 5 to 13. Please enter an age between 5 and 13.');
      return false;
    }
    if (!formData.parentEmail && !formData.phone) {
      setError('Either email or phone number is required');
      return false;
    }
    if (formData.parentEmail && !/^\S+@\S+\.\S+$/.test(formData.parentEmail)) {
      setError('Invalid email format');
      return false;
    }
    if (formData.phone && !/^[\d\s\-\+\(\)]+$/.test(formData.phone)) {
      setError('Invalid phone number format');
      return false;
    }
    setError('');
    return true;
  };

  // -------------------- HANDLE FORM SUBMIT --------------------
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);

    try {
      const response = await axios.post(`${BASE_URL}/registration`, {
        ...formData,
        progress: {} // initial empty progress
      });

      if (response.data.success) {
        setChild(response.data.child); // update context with backend data
        navigate('/child-dashboard');
      } else {
        setError('Failed to register child. Please try again.');
      }
    } catch (err) {
      console.error('Registration error:', err);
      // Show the actual error message from the server
      const errorMessage = err.response?.data?.message || err.response?.data?.error || 'Server error. Please try again later.';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // -------------------- T&C HANDLERS --------------------
  const handleAgree = () => setStep('form');
  const handleDisagree = () => alert('Please contact support at support@lenokids.com');

  // -------------------- RENDER --------------------
  if (step === 'terms') {
    return (
      <div className="registration-wrapper">
        <div className="card result-wrapper">
          <h2>Terms & Conditions</h2>
          <div className="pdf-container">
            <iframe
              src="/pdfs/TermsAndConditions.pdf"
              title="Terms and Conditions"
              width="100%"
              height="400px"
            />
          </div>
          <div className="tc-buttons">
            <button className="btn-primary" onClick={handleAgree}>I Agree</button>
            <button className="btn-primary" onClick={handleDisagree}>I Do Not Agree</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="registration-wrapper">
      <div className="card">
        <header className="form-header">
          <ArrowLeft onClick={() => navigate(-1)} style={{ cursor: 'pointer' }} />
          <h2>Register Your Child</h2>
        </header>

        <form onSubmit={handleSubmit}>
          {error && <p className="error-message">{error}</p>}

          <label>Name*</label>
          <input
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Full Name"
          />

          <label>Surname*</label>
          <input
            name="surname"
            value={formData.surname}
            onChange={handleChange}
            placeholder="Surname"
          />

          <label>Age*</label>
          <input
            name="age"
            type="number"
            value={formData.age}
            onChange={handleChange}
            placeholder="Age"
          />

          <label>Grade</label>
          <input
            name="grade"
            value={formData.grade}
            onChange={handleChange}
            placeholder="Grade"
          />

          <label>School</label>
          <input
            name="school"
            value={formData.school}
            onChange={handleChange}
            placeholder="School Name"
          />

          <label>Location (City/Town)</label>
          <input
            name="location"
            value={formData.location}
            onChange={handleChange}
            placeholder="City or Town"
          />

          <label>Parent Email (Optional - Required if no phone)</label>
          <input
            name="parentEmail"
            type="email"
            value={formData.parentEmail}
            onChange={handleChange}
            placeholder="Parent Email"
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
            Note: You must provide either email or phone number.
          </p>

          <button type="submit" className="btn-primary mt-4" disabled={loading}>
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import '../styles/RegistrationPage.css'; // New CSS scoped for registration

export function RegistrationPage() {
  const [formData, setFormData] = useState({
    name: '',
    surname: '',
    age: '',
    grade: '',
    school: '',
    location: '',
    parentEmail: '',
    termsAccepted: false
  });

  const [step, setStep] = useState(0);
  const [error, setError] = useState('');

  const handleNext = () => {
    if (step === 0 && !formData.termsAccepted) {
      setError('You must accept the Terms & Conditions to continue.');
      return;
    }
    if (step === 1) {
      if (!formData.name || !formData.surname || !formData.age || !formData.grade || !formData.school || !formData.location) {
        setError('Please fill all required fields.');
        return;
      }
      if (isNaN(formData.age) || formData.age < 5 || formData.age > 13) {
        setError('Age must be between 5 and 13.');
        return;
      }
    }
    setError('');
    setStep(step + 1);
  };

  const handleAgree = () => {
    setFormData({...formData, termsAccepted: true});
    setStep(1); // Automatically move to next step
    setError('');
  };

  const handleChange = (e) => {
    setFormData({...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="registration-page">
      <Navbar variant="landing" />

      <section className="section">
        <div className="section-container animate-fade-in">
          <div className="section-header">
            <h2>Sign Up</h2>
            <p>Complete the form to start your learning journey!</p>
          </div>

          {step === 0 && (
            <div className="step-card">
              <p>
                Please read and accept our Terms & Conditions to continue. For support, contact: <strong>support@lenokids.com</strong>
              </p>
              <div className="hero-buttons">
                <button className="btn btn-primary" onClick={handleAgree}>I Agree</button>
                <button className="btn btn-secondary" onClick={() => alert('Contact support@lenokids.com')}>I Need Help</button>
              </div>
              {error && <p className="text-red-600 mt-2">{error}</p>}
            </div>
          )}

          {step === 1 && (
            <div className="step-card">
              <label>Name</label>
              <input name="name" value={formData.name} onChange={handleChange} placeholder="Enter your first name" />

              <label>Surname</label>
              <input name="surname" value={formData.surname} onChange={handleChange} placeholder="Enter your surname" />

              <label>Age</label>
              <input name="age" value={formData.age} onChange={handleChange} placeholder="Enter your age" type="number" />

              <label>Grade</label>
              <input name="grade" value={formData.grade} onChange={handleChange} placeholder="Enter your current grade" />

              <label>School</label>
              <input name="school" value={formData.school} onChange={handleChange} placeholder="Enter your school" />

              <label>Location (City/Town)</label>
              <input name="location" value={formData.location} onChange={handleChange} placeholder="Enter your city or town" />

              {error && <p className="text-red-600 mt-2">{error}</p>}
              <button className="btn btn-primary mt-4" onClick={handleNext}>Next</button>
            </div>
          )}

          {step === 2 && (
            <div className="step-card">
              <label>Parent Email (Optional)</label>
              <input name="parentEmail" value={formData.parentEmail} onChange={handleChange} placeholder="Enter parent email or leave blank" type="email" />
              <button className="btn btn-primary mt-4" onClick={handleNext}>Next</button>
            </div>
          )}

          {step === 3 && (
            <div className="step-card text-center">
              <h3>Confirm Your Information</h3>
              <p><strong>Name:</strong> {formData.name} {formData.surname}</p>
              <p><strong>Age:</strong> {formData.age}</p>
              <p><strong>Grade:</strong> {formData.grade}</p>
              <p><strong>School:</strong> {formData.school}</p>
              <p><strong>Location:</strong> {formData.location}</p>
              <p><strong>Parent Email:</strong> {formData.parentEmail || 'Not Provided'}</p>
              <Link to="/access" className="btn btn-primary mt-4"> Confirm & Start Learning </Link>

            </div>
          )}

        </div>
      </section>
    </div>
  );
}

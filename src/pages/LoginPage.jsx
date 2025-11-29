import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import '../styles/LoginPage.css';

export function LoginPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    // Example logic for login
    if (!email || !password) {
      setError('Please enter both email and password.');
      return;
    }

    // Replace with your API/auth logic
    if (email === 'demo@lenokids.com' && password === 'password123') {
      setError('');
      navigate('/access');
    } else {
      setError('Invalid email or password.');
    }
  };

  return (
    <div className="login-page">
      <div className="login-section">
        <div className="login-container animate-fade-in">
          <div className="login-card">
            <div className="login-header">
              <h2>Sign In</h2>
              <p>Access your LenoKids account</p>
            </div>

            {error && <div className="error-message">{error}</div>}

            <form onSubmit={handleLogin}>
              <label htmlFor="email">Email</label>
              <input
                type="email"
                id="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <label htmlFor="password">Password</label>
              <input
                type="password"
                id="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <button type="submit" className="btn-primary">Sign In</button>
              <Link to="/signup" className="btn-secondary">Create Account</Link>
            </form>

            <div className="signup-link">
              <p>Don't have an account? <Link to="/signup">Sign up here</Link></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

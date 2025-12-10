import React from 'react';
import { Link } from 'react-router-dom';

export default function Subscription() {
  return (
    <div style={{ padding: '20px' }}>
      <h1>Subscription Management</h1>
      <p>Admin subscription management page</p>
      <Link to="/">Back to Main App</Link>
    </div>
  );
}


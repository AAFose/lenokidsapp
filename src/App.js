import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

import { LandingPage } from './pages/LandingPage';
import AccessSelection from './pages/AccessSelection';
import { ChildDashboard } from './pages/ChildDashboard';
import  Handwriting  from  './pages/Handwriting';   
import  Spelling  from './pages/Spelling';
import Storytelling from './pages/Storytelling'; 
import Speaking from './pages/Speaking';
import Understanding from './pages/Understanding';
import Games from './pages/Games';
import { ParentDashboard } from './pages/ParentDashboard';
import { Subscription } from './pages/Subscription';
import { RegistrationPage } from './pages/RegistrationPage';
import loginPage, { LoginPage } from  './pages/LoginPage';
export function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/access" element={<AccessSelection />} />
        <Route path="/child-dashboard" element={<ChildDashboard />} />
        <Route path="/handwriting" element={<Handwriting />} />
        <Route path="/spelling-define" element={<Spelling />} />
        <Route path="/lesson/storytelling" element={<Storytelling />} />
        <Route path="/lesson/speaking" element={<Speaking />} />
        <Route path="/lesson/understanding" element={<Understanding />} />
        <Route path="/lesson/classes" element={<Games />} />
        <Route path="/parent-dashboard" element={<ParentDashboard />} />
        <Route path="/subscription" element={<Subscription/>} />
        <Route path="/register" element={<RegistrationPage/>} />
        <Route path="/log" element={<LoginPage/>} />
      </Routes>
    </Router>
  );
}

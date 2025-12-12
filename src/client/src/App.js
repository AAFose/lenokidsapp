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
import { LoginPage } from './pages/LoginPage';
import ParentOverview from './pages/admin/ParentOverview';
import ChildProgress from './pages/admin/ChildProgress';
import Settings from './pages/admin/Settings';
import AdminSubscription from './pages/admin/Subscription';
import HandwritingAdmin from './pages/admin/HandwritingAdmin';
import SpellingAdmin from './pages/admin/SpellingAdmin';
import UnderstandingAdmin from './pages/admin/UnderstandingAdmin';
import SpeakingAdmin from './pages/admin/SpeakingAdmin';
import HandwritingDashboard from './pages/HandwritingDashboard';
import HandwritingSession from './pages/HandwritingSession';
import SpeakingDashboard from './pages/SpeakingDashboard';
import SpeakingSession from './pages/SpeakingSession';
import UnderstandingSession from './pages/UnderstandingSession';

export function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/access" element={<AccessSelection />} />
        <Route path="/child-dashboard" element={<ChildDashboard />} />
        <Route path="/handwriting" element={<Handwriting />} />
        <Route path="/handwriting-dashboard" element={<HandwritingDashboard />} />
        <Route path="/handwriting/:levelId/:sessionId" element={<HandwritingSession />} />
        <Route path="/spelling-define" element={<Spelling />} />
        <Route path="/lesson/storytelling" element={<Storytelling />} />
        <Route path="/lesson/speaking" element={<Speaking />} />
        <Route path="/lesson/understanding" element={<Understanding />} />
        <Route path="/understanding" element={<Understanding />} />
        <Route path="/understanding/:levelId" element={<UnderstandingSession />} />
        <Route path="/understanding/:levelId/:videoId" element={<UnderstandingSession />} />
        <Route path="/lesson/speaking" element={<Speaking />} />
        <Route path="/speaking" element={<Speaking />} />
        <Route path="/speaking/:levelId" element={<SpeakingSession />} />
        <Route path="/speaking/:levelId/:exerciseId" element={<SpeakingSession />} />
        <Route path="/lesson/classes" element={<Games />} />
        <Route path="/parent-dashboard" element={<ParentDashboard />} />
        <Route path="/subscription" element={<Subscription/>} />
        <Route path="/register" element={<RegistrationPage/>} />
        <Route path="/log" element={<LoginPage/>} />
        {/* Admin Dashboard Routes */}
        <Route path="/admin" element={<ParentOverview />} />
        <Route path="/admin/parents" element={<ParentOverview />} />
        <Route path="/admin/children" element={<ChildProgress />} />
        <Route path="/admin/settings" element={<Settings />} />
        <Route path="/admin/handwriting" element={<HandwritingAdmin />} />
        <Route path="/admin/spelling" element={<SpellingAdmin />} />
        <Route path="/admin/understanding" element={<UnderstandingAdmin />} />
        <Route path="/admin/speaking" element={<SpeakingAdmin />} />
        <Route path="/admin/subscription" element={<AdminSubscription />} />
      </Routes>
    </Router>
  );
}

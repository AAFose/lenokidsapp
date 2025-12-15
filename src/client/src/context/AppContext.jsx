import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';
import { API_URL } from '../config/api';

const AppContext = createContext();
const BASE_URL = API_URL;

const defaultUserData = {
  name: 'Sarah',
  age: 8,
  grade: 2,
  school: 'Riverside Elementary',
  avatar: 'SA',
  stars: 248,
  badges: ['🏆', '⭐', '📚', '🎯'],
  activities: [],
  skillLevels: [
    { skill: 'Reading', level: 'Grade 3', score: 85 },
    { skill: 'Writing', level: 'Grade 2', score: 78 },
    { skill: 'Spelling', level: 'Grade 2', score: 65 },
    { skill: 'Speaking', level: 'Grade 3', score: 90 },
    { skill: 'Understanding', level: 'Grade 3', score: 88 },
  ],
  currentStreak: 5,
  subscription: 'free',
  activitiesThisMonth: 3,
};

export function AppProvider({ children }) {
  // ----- User data state -----
  const [userData, setUserData] = useState(() => {
    const saved = localStorage.getItem('lenoKidsUserData');
    return saved ? JSON.parse(saved) : defaultUserData;
  });

  // ----- Child registration and progress -----
  const [child, setChild] = useState(null);
  const [progress, setProgress] = useState({}); // { levelId: { sessionId: { score, completed } } }

  // ----- Sync userData with localStorage -----
  useEffect(() => {
    localStorage.setItem('lenoKidsUserData', JSON.stringify(userData));
  }, [userData]);

  // ----- Merge child info and fetch progress -----
  useEffect(() => {
    if (child) {
      setUserData((prev) => ({
        ...prev,
        name: child.name || prev.name,
        age: child.age || prev.age,
        grade: child.grade || prev.grade,
        school: child.school || prev.school,
        avatar:
          (child.name && child.surname
            ? child.name[0] + child.surname[0]
            : prev.avatar) || 'NA',
      }));

      if (child.progress) setProgress(child.progress);
      else fetchChildProgress(child.id);
    }
  }, [child]);

  // ----- Fetch progress from backend -----
  const fetchChildProgress = async (childId) => {
    try {
      const res = await axios.get(`${BASE_URL}/progress/${childId}`);
      const prog = {};
      res.data.forEach((p) => {
        if (!prog[p.levelid]) prog[p.levelid] = {};
        prog[p.levelid][p.sessionid] = { score: p.score, completed: p.completed };
      });
      setProgress(prog);
    } catch (err) {
      console.error('Error fetching child progress:', err);
    }
  };

  // ----- Functions -----
  const updateUserData = (data) => setUserData((prev) => ({ ...prev, ...data }));

  const addActivity = (activity) => {
    const newActivity = { ...activity, id: Date.now().toString(), date: new Date().toISOString() };
    setUserData((prev) => ({
      ...prev,
      activities: [newActivity, ...prev.activities],
      activitiesThisMonth:
        prev.subscription === 'free'
          ? Math.min(prev.activitiesThisMonth + 1, 5)
          : prev.activitiesThisMonth + 1,
    }));
  };

  const updateSkillLevel = (skill, scoreChange) => {
    setUserData((prev) => ({
      ...prev,
      skillLevels: prev.skillLevels.map((s) =>
        s.skill === skill
          ? { ...s, score: Math.max(0, Math.min(100, s.score + scoreChange)) }
          : s
      ),
    }));
  };

  const addStars = (amount) => setUserData((prev) => ({ ...prev, stars: prev.stars + amount }));

  // ----- Update child progress -----
  const updateChildProgress = async (levelId, sessionId, score, completed) => {
    setProgress((prev) => ({
      ...prev,
      [levelId]: {
        ...prev[levelId],
        [sessionId]: { score, completed },
      },
    }));

    if (!child?.id) return;

    try {
      await axios.post(`${BASE_URL}/progress`, {
        childId: child.id,
        levelId,
        sessionId,
        score,
        completed,
      });
    } catch (err) {
      console.error('Error updating progress:', err);
    }
  };

  // ----- Logout / Sign out -----
  const logout = () => {
    try {
      localStorage.removeItem('lenoKidsUserData');
    } catch (e) {
      // ignore storage errors
    }
    setChild(null);
    setProgress({});
    setUserData(defaultUserData);
  };

  return (
    <AppContext.Provider
      value={{
        userData,
        updateUserData,
        addActivity,
        updateSkillLevel,
        addStars,
        child,
        setChild,
        progress,
        updateChildProgress,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within AppProvider');
  }
  return context;
}

import { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext();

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
  const [userData, setUserData] = useState(() => {
    const saved = localStorage.getItem('lenoKidsUserData');
    return saved ? JSON.parse(saved) : defaultUserData;
  });

  useEffect(() => {
    localStorage.setItem('lenoKidsUserData', JSON.stringify(userData));
  }, [userData]);

  const updateUserData = (data) => {
    setUserData((prev) => ({ ...prev, ...data }));
  };

  const addActivity = (activity) => {
    const newActivity = {
      ...activity,
      id: Date.now().toString(),
      date: new Date().toISOString(),
    };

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
          ? {
              ...s,
              score: Math.max(0, Math.min(100, s.score + scoreChange)),
            }
          : s
      ),
    }));
  };

  const addStars = (amount) => {
    setUserData((prev) => ({
      ...prev,
      stars: prev.stars + amount,
    }));
  };

  return (
    <AppContext.Provider
      value={{ userData, updateUserData, addActivity, updateSkillLevel, addStars }}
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

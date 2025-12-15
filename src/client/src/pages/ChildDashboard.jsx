import { useNavigate } from 'react-router-dom';
import { Book, BookOpen, Pencil, Mic, Brain, Award, Star, TrendingUp, ArrowRight, Sparkles } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import '../styles/ChildDashboard.css';

export function ChildDashboard() {
  const { userData, logout } = useAppContext();
  const navigate = useNavigate();

  const activities = [
    { icon: <Book />, title: 'Classes & Games', description: 'Interactive lessons and fun games', link: '/lesson/classes', gradient: 'blue' },
    { icon: <BookOpen />, title: 'Storytelling', description: 'Read and listen to stories', link: '/lesson/storytelling', gradient: 'purple' },
    { icon: <Pencil />, title: 'Handwriting', description: 'Practice your writing skills', link: '/handwriting-dashboard', gradient: 'green' },
    { icon: <Book />, title: 'Spelling', description: 'Learn to spell new words', link: '/spelling-define', gradient: 'red' },
    { icon: <Mic />, title: 'Speaking', description: 'Improve pronunciation', link: '/lesson/speaking', gradient: 'orange' },
    { icon: <Brain />, title: 'Understanding', description: 'Comprehension exercises', link: '/lesson/understanding', gradient: 'pink' },
  ];

  const lessonsThisWeek = userData.activities?.filter(a => {
    const activityDate = new Date(a.date);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    return activityDate > weekAgo;
  })?.length || 12;

  return (
    <div className="child-dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="header-container">
          <button className="logo-group" onClick={() => navigate('/')}>
            <div className="logo-circle">LK</div>
            <span className="logo-text">LenoKids</span>
          </button>
          <div className="header-right">
            <div className="stars-box">
              <Star className="star-icon" />
              <span>{userData.stars} stars</span>
            </div>
            <button className="avatar-link" onClick={() => navigate('/parent-dashboard')}>
              <div className="avatar-circle">{userData.avatar}</div>
            </button>
            <button
              className="btn-start"
              style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}
              onClick={() => {
                logout();
                navigate('/log');
              }}
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <main className="dashboard-main">
        {/* Welcome */}
        <section className="welcome-section">
          <div className="welcome-header">
            <h1>Welcome back, {userData.name}!</h1>
            <Sparkles className="sparkles-icon" />
          </div>
          <p className="welcome-subtitle">Ready to learn something new today?</p>
        </section>

        <div className="dashboard-grid">
          {/* Main Content */}
          <div className="main-content">
            {/* Continue Where You Left Off */}
            <section className="section continue-section">
              <h2>
                <ArrowRight className="arrow-icon" />
                Continue Where You Left Off
              </h2>
              <div className="lesson-card">
                <div className="lesson-header">
                  <div>
                    <div className="lesson-title">Storytelling: The Magic Garden</div>
                    <div className="lesson-progress-text">Lesson 4 of 8 • 65% complete</div>
                  </div>
                  <Book className="lesson-icon" />
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: '65%' }}></div>
                </div>
              </div>
            </section>

            {/* Learning Activities */}
            <section className="section activities-section">
              <h2>Learning Activities</h2>
              <div className="activities-grid">
                {activities.map(act => (
                  <button
                    key={act.title}
                    className="activity-card"
                    onClick={() => navigate(act.link)}
                  >
                    <div className={`activity-icon ${act.gradient}`}>
                      {act.icon}
                    </div>
                    <div className="activity-title">{act.title}</div>
                    <div className="activity-description">{act.description}</div>
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Sidebar */}
          <aside className="sidebar">
            {/* Progress Summary */}
            <section className="section progress-summary">
              <h2><Award className="award-icon" />Your Progress</h2>
              <div className="stars-badges">
                <div className="stars-count">
                  <Star className="sidebar-star" />
                  <span>{userData.stars}</span>
                </div>
                <div className="badges-grid">
                  {userData.badges?.map((b, idx) => (
                    <div key={idx} className="badge">{b}</div>
                  ))}
                </div>
              </div>

              {/* This Week */}
              <div className="lessons-this-week">
                <div className="week-label">Lessons This Week</div>
                <div className="week-count">{lessonsThisWeek}</div>
                <div className="week-text">Keep up the great work! 🎉</div>
              </div>

              {/* Weak Areas */}
              <div className="weak-areas">
                <div className="weak-title">Areas to Improve</div>
                <div className="weak-list">
                  <div className="weak-card">
                    <TrendingUp className="weak-icon" />
                    <div>
                      <div className="weak-subject">Spelling</div>
                      <div className="weak-note">Practice more to level up</div>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Recommended Activity */}
            <section className="section recommended-activity">
              <div className="recommended-label">Recommended</div>
              <h3>Spelling Challenge</h3>
              <p>Boost your spelling skills with a quick practice session!</p>
              <button className="btn-start" onClick={() => navigate('/spelling-define')}>Start Now</button>
            </section>
          </aside>
        </div>
      </main>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Download, Mail, TrendingUp, Award, Calendar, FileText } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import '../styles/ParentDashboard.css';
import axios from 'axios';
import { API_URL } from '../config/api';

const BASE_URL = API_URL;

export function ParentDashboard() {
  const navigate = useNavigate();
  const { userData, child, logout } = useAppContext();

  const [speakingProgress, setSpeakingProgress] = useState(null);
  const [understandingProgress, setUnderstandingProgress] = useState(null);
  const [handwritingProgress, setHandwritingProgress] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const displayName = child
    ? `${child.name || ''} ${child.surname || ''}`.trim() || userData.name
    : userData.name;

  const memberSince = child?.createdAt
    ? new Date(child.createdAt).toLocaleDateString()
    : '—';

  const handleLogout = () => {
    logout();
    navigate('/log');
  };

  // Fetch per-feature progress for this child
  useEffect(() => {
    if (!child?.id) return;

    const fetchProgress = async () => {
      try {
        setLoading(true);
        setError('');

        const [speakingRes, understandingRes, handwritingRes] = await Promise.all([
          axios
            .get(`${BASE_URL}/speaking/progress/${child.id}`)
            .catch(() => ({ data: [] })),
          axios
            .get(`${BASE_URL}/understanding/progress/${child.id}`)
            .catch(() => ({ data: [] })),
          axios
            .get(`${BASE_URL}/handwriting/progress/${child.id}`)
            .catch(() => ({ data: [] })),
        ]);

        setSpeakingProgress(Array.isArray(speakingRes.data) ? speakingRes.data : []);
        setUnderstandingProgress(Array.isArray(understandingRes.data) ? understandingRes.data : []);
        setHandwritingProgress(Array.isArray(handwritingRes.data) ? handwritingRes.data : []);
      } catch (err) {
        console.error('Error loading parent progress:', err);
        setError('Failed to load full progress data. Some cards may be limited.');
      } finally {
        setLoading(false);
      }
    };

    fetchProgress();
  }, [child?.id]);

  // Build dynamic chart data from recent activities (last 7 days)
  const chartData = useMemo(() => {
    const activities = userData.activities || [];
    const today = new Date();

    // Create 7 buckets for the last 7 days
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      days.push({ date: d, key });
    }

    const countsByDay = activities.reduce((acc, activity) => {
      if (!activity.date) return acc;
      const d = new Date(activity.date);
      const key = d.toISOString().slice(0, 10);
      acc[key] = (acc[key] || 0) + 1;
      return acc;
    }, {});

    return days.map(({ date, key }) => {
      const count = countsByDay[key] || 0;
      // Map count to a 0–100 range for bar height (cap at 5 activities)
      const value = Math.min(100, (count / 5) * 100);
      const label = date.toLocaleDateString(undefined, { weekday: 'short' });
      return { day: label, value, count };
    });
  }, [userData.activities]);

  // Derive skill breakdown from per-feature progress
  const skills = useMemo(() => {
    const result = [];

    // Speaking: percentage of completed exercises
    if (Array.isArray(speakingProgress) && speakingProgress.length > 0) {
      const totalExercises = speakingProgress.reduce(
        (sum, lvl) => sum + (lvl.totalExercises || 0),
        0
      );
      const completedExercises = speakingProgress.reduce(
        (sum, lvl) => sum + (lvl.completedExercises || 0),
        0
      );
      const score =
        totalExercises > 0
          ? Math.round((completedExercises / totalExercises) * 100)
          : 0;
      result.push({
        skill: 'Speaking',
        level: `${completedExercises}/${totalExercises} exercises`,
        score,
      });
    }

    // Understanding: average score across levels
    if (Array.isArray(understandingProgress) && understandingProgress.length > 0) {
      const levelsWithScore = understandingProgress.filter(
        (lvl) => lvl.avgScore !== null && lvl.avgScore !== undefined
      );
      const avgScore =
        levelsWithScore.length > 0
          ? Math.round(
              levelsWithScore.reduce((sum, lvl) => sum + (lvl.avgScore || 0), 0) /
                levelsWithScore.length
            )
          : 0;
      result.push({
        skill: 'Understanding',
        level: `${levelsWithScore.length} level(s)`,
        score: avgScore,
      });
    }

    // Handwriting: percentage of completed sessions
    if (Array.isArray(handwritingProgress) && handwritingProgress.length > 0) {
      const totalSessions = handwritingProgress.reduce(
        (sum, lvl) => sum + (lvl.totalSessions || 0),
        0
      );
      const completedSessions = handwritingProgress.reduce(
        (sum, lvl) => sum + (lvl.completedSessions || 0),
        0
      );
      const score =
        totalSessions > 0
          ? Math.round((completedSessions / totalSessions) * 100)
          : 0;
      result.push({
        skill: 'Handwriting',
        level: `${completedSessions}/${totalSessions} sessions`,
        score,
      });
    }

    // Fallback to existing static skillLevels if nothing from backend yet
    if (result.length === 0 && Array.isArray(userData.skillLevels)) {
      return userData.skillLevels;
    }

    return result;
  }, [speakingProgress, understandingProgress, handwritingProgress, userData.skillLevels]);

  return (
    <div className="parent-dashboard">
      <Navbar variant="app" />

      <div className="dashboard-container">
        {/* Header */}
        <div className="dashboard-header">
          <div>
            <h1 className="dashboard-title">Parent Dashboard</h1>
            <p className="dashboard-subtitle">Monitor your child's learning progress</p>
          </div>
          <div className="dashboard-buttons">
            <Link to="/subscription" className="btn-outline">Manage Subscription</Link>
            <Link to="/admin" className="btn-outline">Admin Dashboard</Link>
            <Link to="/child-dashboard" className="btn-primary">View as Child</Link>
            <button className="btn-outline" onClick={handleLogout}>Sign Out</button>
          </div>
        </div>

        <div className="dashboard-grid">
          {/* Main Content */}
          <div className="main-content">
            {/* Child Profile Card */}
            <section className="card profile-card">
              <h2 className="section-title">Child Profile</h2>
              <div className="profile-details-wrapper">
                <div className="avatar">{userData.avatar}</div>
                <div className="profile-info">
                  <h3>{displayName}</h3>
                  <div className="profile-details">
                    <div>Age: {child?.age || userData.age} years old</div>
                    <div>Grade: {child?.grade || userData.grade}</div>
                    <div>School: {child?.school || userData.school}</div>
                    <div>Member since: {memberSince}</div>
                  </div>
                </div>
                <button className="btn-edit">Edit Profile</button>
              </div>
            </section>

            {/* Progress Over Time */}
            <section className="card chart-card">
              <div className="chart-header">
                <h2 className="section-title">Progress Over Time</h2>
                <select className="chart-select" value="7" readOnly>
                  <option value="7">Last 7 days</option>
                </select>
              </div>
              <div className="chart-container">
                <div className="chart">
                  {chartData.map((item) => (
                    <div key={item.day} className="chart-bar">
                      <div className="bar" style={{ height: `${item.value}%` }}>
                        <div className="bar-label">
                          {item.count > 0 ? item.count : ''}
                        </div>
                      </div>
                      <div className="day-label">{item.day}</div>
                    </div>
                  ))}
                </div>
                <div className="chart-footer">Activities completed per day</div>
              </div>
            </section>

            {/* Skills Breakdown */}
            <section className="card skills-list">
              <h2 className="section-title">Skills Breakdown</h2>
              {skills.map((item) => (
                <div key={item.skill} className="skill-card">
                  <div className="skill-header">
                    <div>
                      <div>{item.skill}</div>
                      <div className="skill-level">Level: {item.level}</div>
                    </div>
                    <div className="skill-score">{item.score}%</div>
                  </div>
                  <div className="skill-bar">
                    <div className="skill-progress" style={{ width: `${item.score}%` }}></div>
                  </div>
                </div>
              ))}
            </section>

            {/* Recent Activities */}
            <section className="card recent-activities">
              <h2 className="section-title">Recent Activities</h2>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Activity Type</th>
                      <th>Topic</th>
                      <th>Score</th>
                      <th>Time Spent</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userData.activities.slice(0, 5).length > 0 ? (
                      userData.activities.slice(0, 5).map((activity, idx) => (
                        <tr key={idx}>
                          <td>{new Date(activity.date).toLocaleDateString()}</td>
                          <td>{activity.type}</td>
                          <td>{activity.topic}</td>
                          <td>{activity.score}%</td>
                          <td>{activity.timeSpent} min</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5}>No activities yet. Start learning to see progress here!</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Sidebar */}
          <div className="sidebar">
            {/* Quick Stats */}
            <section className="card">
              <h3 className="section-title">
                <Award className="icon-small" />
                Quick Stats
              </h3>
              <div className="stats-list">
                <div className="stat-card blue">
                  <div className="stat-number">{userData.stars}</div>
                  <div className="stat-label">Total Stars</div>
                </div>
                <div className="stat-card green">
                  <div className="stat-number">{userData.activities.length}</div>
                  <div className="stat-label">Lessons Completed</div>
                </div>
                <div className="stat-card purple">
                  <div className="stat-number">
                    {Math.round(userData.activities.reduce((sum, a) => sum + a.timeSpent, 0) / 60 * 10) / 10}
                  </div>
                  <div className="stat-label">Hours Learned</div>
                </div>
                <div className="stat-card yellow">
                  <div className="stat-number">{userData.currentStreak}</div>
                  <div className="stat-label">Day Streak</div>
                </div>
              </div>
            </section>

            {/* Strengths & Weaknesses */}
            <section className="card">
              <h3 className="section-title">
                <TrendingUp className="icon-small" />
                Insights
              </h3>
              <div className="insights">
                <div>
                  <div className="insight-title">Strengths:</div>
                  {userData.skillLevels.filter(s => s.score >= 85).map((skill, idx) => (
                    <div key={idx} className="insight strength">✓ {skill.skill}</div>
                  ))}
                </div>
                <div>
                  <div className="insight-title">Needs Practice:</div>
                  {userData.skillLevels.filter(s => s.score < 75).map((skill, idx) => (
                    <div key={idx} className="insight weak">→ {skill.skill}</div>
                  ))}
                </div>
              </div>
            </section>

            {/* Reports */}
            <section className="card">
              <h3 className="section-title">
                <FileText className="icon-small" />
                Reports
              </h3>
              <div className="report-buttons">
                <button className="btn-report"><Download className="icon-small" /> Download PDF Report</button>
                <button className="btn-report"><Mail className="icon-small" /> Email Report</button>
                <button className="btn-report"><Calendar className="icon-small" /> Schedule Report</button>
              </div>
              <div className="report-info">
                Reports can be generated weekly or monthly and sent to your email.
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { Download, Mail, TrendingUp, Award, Calendar, FileText } from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import '../styles/ParentDashboard.css';

export function ParentDashboard() {
  const { userData } = useAppContext();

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
                  <h3>{userData.name} Anderson</h3>
                  <div className="profile-details">
                    <div>Age: {userData.age} years old</div>
                    <div>Grade: {userData.grade}</div>
                    <div>School: {userData.school}</div>
                    <div>Member since: January 2025</div>
                  </div>
                </div>
                <button className="btn-edit">Edit Profile</button>
              </div>
            </section>

            {/* Progress Over Time */}
            <section className="card chart-card">
              <div className="chart-header">
                <h2 className="section-title">Progress Over Time</h2>
                <select className="chart-select">
                  <option>Last 7 days</option>
                  <option>Last 30 days</option>
                  <option>Last 3 months</option>
                  <option>All time</option>
                </select>
              </div>
              <div className="chart-container">
                <div className="chart">
                  {[
                    { day: 'Mon', value: 60 },
                    { day: 'Tue', value: 80 },
                    { day: 'Wed', value: 45 },
                    { day: 'Thu', value: 90 },
                    { day: 'Fri', value: 70 },
                    { day: 'Sat', value: 100 },
                    { day: 'Sun', value: 55 },
                  ].map((item) => (
                    <div key={item.day} className="chart-bar">
                      <div className="bar" style={{ height: `${item.value}%` }}>
                        <div className="bar-label">{item.value}</div>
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
              {userData.skillLevels.map((item) => (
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

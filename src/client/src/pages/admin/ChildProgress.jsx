import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import { Users, Award, TrendingUp, BookOpen, ArrowLeft } from 'lucide-react';
import axios from 'axios';
import { API_URL } from '../../config/api';
import '../../styles/ParentDashboard.css';

const BASE_URL = API_URL;

export default function ChildProgress() {
  const [children, setChildren] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    avgProgress: 0
  });

  useEffect(() => {
    fetchChildren();
  }, []);

  const fetchChildren = async () => {
    try {
      // TODO: Implement API endpoint for fetching children progress
      // const response = await axios.get(`${BASE_URL}/admin/children`);
      // setChildren(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching children:', error);
      setLoading(false);
    }
  };

  return (
    <div className="parent-dashboard">
      <Navbar variant="app" />
      <div className="dashboard-container">
        <div className="dashboard-header">
          <div>
            <Link to="/admin" className="back-link">
              <ArrowLeft size={20} /> Back to Admin Dashboard
            </Link>
            <h1 className="dashboard-title">Child Progress Overview</h1>
            <p className="dashboard-subtitle">Monitor learning progress across all children</p>
          </div>
        </div>

        <div className="dashboard-grid">
          <div className="main-content">
            {/* Stats Cards */}
            <div className="stats-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '24px' }}>
              <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Users size={24} color="#7c3aed" />
                  <div>
                    <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{stats.total}</div>
                    <div style={{ fontSize: '12px', color: '#6b7280' }}>Total Children</div>
                  </div>
                </div>
              </div>
              <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <TrendingUp size={24} color="#22c55e" />
                  <div>
                    <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{stats.active}</div>
                    <div style={{ fontSize: '12px', color: '#6b7280' }}>Active Learners</div>
                  </div>
                </div>
              </div>
              <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Award size={24} color="#f59e0b" />
                  <div>
                    <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{stats.avgProgress}%</div>
                    <div style={{ fontSize: '12px', color: '#6b7280' }}>Avg Progress</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Children Progress List */}
            <section className="card">
              <h2 className="section-title">Children Progress</h2>
              {loading ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>Loading...</div>
              ) : children.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
                  <Users size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
                  <p>No children found</p>
                  <p style={{ fontSize: '14px' }}>Children progress will appear here</p>
                </div>
              ) : (
                <div className="table-container">
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Child Name</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Age</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Grade</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Progress</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Lessons Completed</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {children.map((child) => (
                        <tr key={child.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                          <td style={{ padding: '12px' }}>{child.name}</td>
                          <td style={{ padding: '12px' }}>{child.age}</td>
                          <td style={{ padding: '12px' }}>Grade {child.grade}</td>
                          <td style={{ padding: '12px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <div style={{ 
                                width: '100px', 
                                height: '8px', 
                                backgroundColor: '#e5e7eb', 
                                borderRadius: '4px',
                                overflow: 'hidden'
                              }}>
                                <div style={{ 
                                  width: `${child.progress || 0}%`, 
                                  height: '100%', 
                                  backgroundColor: '#22c55e',
                                  transition: 'width 0.3s'
                                }} />
                              </div>
                              <span style={{ fontSize: '12px', color: '#6b7280' }}>{child.progress || 0}%</span>
                            </div>
                          </td>
                          <td style={{ padding: '12px' }}>{child.lessonsCompleted || 0}</td>
                          <td style={{ padding: '12px' }}>
                            <button className="btn-outline" style={{ fontSize: '12px', padding: '6px 12px' }}>
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </div>

          {/* Sidebar */}
          <div className="sidebar">
            <section className="card">
              <h2 className="section-title">Quick Actions</h2>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <Link to="/admin" className="btn-outline">Parent Overview</Link>
                <Link to="/admin/settings" className="btn-outline">Settings</Link>
                <Link to="/admin/handwriting" className="btn-outline">Handwriting Management</Link>
                <Link to="/admin/spelling" className="btn-outline">Spelling & Dictionary Management</Link>
                <Link to="/admin/understanding" className="btn-outline">Understanding (Maths) Management</Link>
                <Link to="/admin/speaking" className="btn-outline">Speaking Management</Link>
                <Link to="/admin/subscription" className="btn-outline">Subscription Management</Link>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}

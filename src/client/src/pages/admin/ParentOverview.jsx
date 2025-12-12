import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Navbar } from '../../components/Navbar';
import { Users, Mail, Calendar, TrendingUp, ArrowLeft } from 'lucide-react';
import axios from 'axios';
import { API_URL } from '../../config/api';
import '../../styles/ParentDashboard.css';

const BASE_URL = API_URL;

export default function ParentOverview() {
  const [parents, setParents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    newThisMonth: 0
  });

  useEffect(() => {
    fetchParents();
  }, []);

  const fetchParents = async () => {
    try {
      // TODO: Implement API endpoint for fetching parents
      // const response = await axios.get(`${BASE_URL}/admin/parents`);
      // setParents(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching parents:', error);
      setLoading(false);
    }
  };

  return (
    <div className="parent-dashboard">
      <Navbar variant="app" />
      <div className="dashboard-container">
        <div className="dashboard-header">
          <div>
            <Link to="/parent-dashboard" className="back-link">
              <ArrowLeft size={20} /> Back to Parent Dashboard
            </Link>
            <h1 className="dashboard-title">Admin Dashboard - Parent Overview</h1>
            <p className="dashboard-subtitle">Manage and monitor all parent accounts</p>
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
                    <div style={{ fontSize: '12px', color: '#6b7280' }}>Total Parents</div>
                  </div>
                </div>
              </div>
              <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <TrendingUp size={24} color="#22c55e" />
                  <div>
                    <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{stats.active}</div>
                    <div style={{ fontSize: '12px', color: '#6b7280' }}>Active Subscriptions</div>
                  </div>
                </div>
              </div>
              <div className="card">
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <Calendar size={24} color="#f59e0b" />
                  <div>
                    <div style={{ fontSize: '24px', fontWeight: 'bold' }}>{stats.newThisMonth}</div>
                    <div style={{ fontSize: '12px', color: '#6b7280' }}>New This Month</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Parents List */}
            <section className="card">
              <h2 className="section-title">All Parents</h2>
              {loading ? (
                <div style={{ textAlign: 'center', padding: '40px' }}>Loading...</div>
              ) : parents.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#6b7280' }}>
                  <Users size={48} style={{ marginBottom: '16px', opacity: 0.5 }} />
                  <p>No parents found</p>
                  <p style={{ fontSize: '14px' }}>Parents will appear here once they register</p>
                </div>
              ) : (
                <div className="table-container">
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <thead>
                      <tr style={{ borderBottom: '2px solid #e5e7eb' }}>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Name</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Email</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Children</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Subscription</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Joined</th>
                        <th style={{ padding: '12px', textAlign: 'left' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {parents.map((parent) => (
                        <tr key={parent.id} style={{ borderBottom: '1px solid #f3f4f6' }}>
                          <td style={{ padding: '12px' }}>{parent.name}</td>
                          <td style={{ padding: '12px' }}>{parent.email}</td>
                          <td style={{ padding: '12px' }}>{parent.childrenCount || 0}</td>
                          <td style={{ padding: '12px' }}>
                            <span style={{ 
                              padding: '4px 8px', 
                              borderRadius: '4px', 
                              fontSize: '12px',
                              backgroundColor: parent.subscription === 'premium' ? '#dcfce7' : '#fef3c7',
                              color: parent.subscription === 'premium' ? '#166534' : '#92400e'
                            }}>
                              {parent.subscription || 'free'}
                            </span>
                          </td>
                          <td style={{ padding: '12px', fontSize: '12px', color: '#6b7280' }}>
                            {new Date(parent.createdAt).toLocaleDateString()}
                          </td>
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
                <Link to="/admin/children" className="btn-outline">View Child Progress</Link>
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

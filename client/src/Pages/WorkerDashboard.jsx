import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar';
import { getCurrentUser } from '../utils/profileStorage';
import { getWorkerProfile, getWorkerApplications, getJobs } from '../utils/api';
import './Dashboard.css';

function WorkerDashboard() {
  const [user, setUser]           = useState(null);
  const [profile, setProfile]     = useState(null);
  const [stats, setStats]         = useState({ applied: 0, saved: 0, accepted: 0, completed: 0 });
  const [recommended, setRecommended] = useState([]);
  const navigate = useNavigate();

  const availabilityColor = {
    'Available Today':    '#28a745',
    'Available Tomorrow': '#ffc107',
    'Not Available':      '#dc3545',
  };

  useEffect(() => {
    const u = getCurrentUser();
    if (!u || u.role !== 'worker') { navigate('/login'); return; }
    setUser(u);
    loadData(u);
  }, [navigate]);

  const loadData = async (u) => {
    try {
      const [profileRes, appsRes, jobsRes] = await Promise.all([
        getWorkerProfile(u.id).catch(() => null),
        getWorkerApplications(u.id).catch(() => ({ data: [] })),
        getJobs().catch(() => ({ data: { jobs: [] } })),
      ]);

      const p    = profileRes?.data || null;
      const apps = appsRes?.data    || [];
      const jobs = jobsRes?.data?.jobs || [];

      setProfile(p);
      setStats({
        applied:   apps.length,
        saved:     0,
        accepted:  apps.filter(a => a.status === 'accepted').length,
        completed: apps.filter(a => a.status === 'completed').length,
      });

      // simple skill-based recommendation
      if (p?.skills?.length) {
        const matched = jobs.filter(job =>
          job.requiredSkills?.some(s =>
            p.skills.some(ws => ws.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(ws.toLowerCase()))
          )
        ).slice(0, 6);
        setRecommended(matched);
      } else {
        setRecommended(jobs.slice(0, 6));
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!user) return null;

  return (
    <div className="page-wrapper">
      <Navbar />
      <div className="page-content">
        <div className="welcome-banner">
          <div className="welcome-text">
            <h1>Welcome back, {user.name.split(' ')[0]}! 👋</h1>
            <p>Here's what's happening with your job search today.</p>
          </div>
          <div className="welcome-actions">
            {profile && (
              <span className="avail-badge" style={{ background: availabilityColor[profile.availability] || '#6c757d' }}>
                ● {profile.availability}
              </span>
            )}
            <button className="btn btn-primary" onClick={() => navigate('/jobs')}>🔍 Find Jobs</button>
          </div>
        </div>

        <div className="stats-grid">
          {[
            { icon: '📋', label: 'Applications Sent', value: stats.applied,   color: 'purple' },
            { icon: '✅', label: 'Accepted',           value: stats.accepted,  color: 'green'  },
            { icon: '🔖', label: 'Saved Jobs',         value: stats.saved,     color: 'blue'   },
            { icon: '🏆', label: 'Jobs Completed',     value: stats.completed, color: 'orange' },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className={`stat-icon ${s.color}`}>{s.icon}</div>
              <div className="stat-info"><h3>{s.value}</h3><p>{s.label}</p></div>
            </div>
          ))}
        </div>

        <div className="dashboard-layout">
          <aside className="sidebar">
            <div className="sidebar-profile">
              <div className="sidebar-avatar">{user.name.charAt(0)}</div>
              <div>
                <p className="sidebar-name">{user.name}</p>
                <p className="sidebar-role">Daily Wage Worker</p>
                {profile?.verified && <span className="badge badge-verified">✓ Verified</span>}
              </div>
            </div>
            <nav className="sidebar-nav">
              {[
                { icon: '🏠', label: 'Dashboard',        path: '/worker-dashboard' },
                { icon: '🔍', label: 'Find Jobs',         path: '/jobs' },
                { icon: '📋', label: 'My Applications',   path: '/my-applications' },
                { icon: '🔖', label: 'Saved Jobs',        path: '/saved-jobs' },
                { icon: '💬', label: 'Messages',          path: '/chat' },
                { icon: '👤', label: 'My Profile',        path: '/worker-profile' },
                { icon: '📜', label: 'Job History',       path: '/worker-history' },
                { icon: '💰', label: 'My Earnings',       path: '/earnings' },
                { icon: '⚙️', label: 'Account',           path: '/account' },
              ].map(item => (
                <button key={item.path} className="sidebar-link" onClick={() => navigate(item.path)}>
                  <span className="icon">{item.icon}</span>{item.label}
                </button>
              ))}
            </nav>
          </aside>

          <div className="dashboard-main">
            {!profile && (
              <div className="profile-prompt card card-body">
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <span style={{ fontSize: 36 }}>👤</span>
                  <div>
                    <h3>Complete your profile</h3>
                    <p style={{ color: 'var(--text-light)', fontSize: 14 }}>Add your skills and location to get matched with the best jobs.</p>
                  </div>
                  <button className="btn btn-primary" style={{ marginLeft: 'auto' }} onClick={() => navigate('/worker-profile')}>
                    Complete Profile
                  </button>
                </div>
              </div>
            )}

            <div className="section-block">
              <div className="section-title-row">
                <h2>⭐ Recommended for You</h2>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/jobs')}>View All →</button>
              </div>
              {recommended.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">🎯</div>
                  <h3>No recommendations yet</h3>
                  <p>Complete your profile with skills and location to get personalized job matches.</p>
                  <button className="btn btn-primary" onClick={() => navigate('/worker-profile')}>Update Profile</button>
                </div>
              ) : (
                <div className="jobs-mini-grid">
                  {recommended.map(job => (
                    <div key={job._id} className="mini-job-card card card-hover" onClick={() => navigate('/jobs')}>
                      <div className="mjc-header">
                        <h4>{job.jobTitle}</h4>
                        <span className="badge badge-primary">₹{job.wage}/day</span>
                      </div>
                      <p className="mjc-employer">🏢 {job.employerId?.name || 'Employer'}</p>
                      <p className="mjc-location">📍 {job.location}</p>
                      <div className="skills-list" style={{ marginTop: 8 }}>
                        {(job.requiredSkills || []).slice(0, 3).map((s, i) => (
                          <span key={i} className="skill-tag">{s}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="section-block">
              <h2>Quick Actions</h2>
              <div className="quick-actions-grid">
                {[
                  { icon: '🔍', label: 'Browse All Jobs',    path: '/jobs' },
                  { icon: '👤', label: 'Update Profile',     path: '/worker-profile' },
                  { icon: '📋', label: 'Track Applications', path: '/my-applications' },
                  { icon: '📜', label: 'View History',       path: '/worker-history' },
                ].map(a => (
                  <button key={a.path} className="quick-action-card" onClick={() => navigate(a.path)}>
                    <span className="qa-icon">{a.icon}</span>
                    <span>{a.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WorkerDashboard;

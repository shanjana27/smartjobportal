import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar';
import { getCurrentUser } from '../utils/profileStorage';
import { getJobsByEmployer, getJobApplications, getEmployerProfile } from '../utils/api';
import './Dashboard.css';

function EmployerDashboard() {
  const [user, setUser]         = useState(null);
  const [profile, setProfile]   = useState(null);
  const [stats, setStats]       = useState({ posted: 0, applications: 0, accepted: 0, completed: 0 });
  const [recentJobs, setRecentJobs] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const u = getCurrentUser();
    if (!u || u.role !== 'employer') { navigate('/login'); return; }
    setUser(u);
    loadData(u);
  }, [navigate]);

  const loadData = async (u) => {
    try {
      const [profileRes, jobsRes] = await Promise.all([
        getEmployerProfile(u.id).catch(() => null),
        getJobsByEmployer(u.id).catch(() => ({ data: [] })),
      ]);
      if (profileRes?.data) setProfile(profileRes.data);
      const jobs = jobsRes?.data || [];
      setRecentJobs(jobs.slice(0, 5));

      // fetch application counts for all jobs
      let totalApps = 0, accepted = 0, completed = 0;
      await Promise.all(jobs.map(async (job) => {
        try {
          const res = await getJobApplications(job._id);
          const apps = res?.data || [];
          totalApps += apps.length;
          accepted  += apps.filter(a => a.status === 'accepted').length;
          completed += apps.filter(a => a.status === 'completed').length;
        } catch {}
      }));

      setStats({
        posted: jobs.length,
        applications: totalApps,
        accepted,
        completed: jobs.filter(j => j.status === 'completed').length,
      });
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
            <h1>Welcome, {user.name.split(' ')[0]}! 🏢</h1>
            <p>{profile?.companyName ? `Managing ${profile.companyName}` : 'Complete your company profile to attract workers.'}</p>
          </div>
          <div className="welcome-actions">
            <button className="btn btn-primary" onClick={() => navigate('/post-job')}>➕ Post New Job</button>
          </div>
        </div>

        <div className="stats-grid">
          {[
            { icon: '📝', label: 'Jobs Posted',    value: stats.posted,       color: 'purple' },
            { icon: '📋', label: 'Applications',   value: stats.applications, color: 'blue'   },
            { icon: '✅', label: 'Workers Hired',  value: stats.accepted,     color: 'green'  },
            { icon: '🏆', label: 'Jobs Completed', value: stats.completed,    color: 'orange' },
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
                <p className="sidebar-role">{profile?.companyName || 'Employer'}</p>
              </div>
            </div>
            <nav className="sidebar-nav">
              {[
                { icon: '🏠', label: 'Dashboard',        path: '/employer-dashboard' },
                { icon: '➕', label: 'Post a Job',        path: '/post-job' },
                { icon: '📋', label: 'Applications',      path: '/applications' },
                { icon: '⭐', label: 'Favorite Workers',  path: '/favorite-workers' },
                { icon: '💬', label: 'Messages',          path: '/chat' },
                { icon: '👤', label: 'Company Profile',   path: '/employer-profile' },
                { icon: '📜', label: 'Job History',       path: '/employer-history' },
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
                  <span style={{ fontSize: 36 }}>🏢</span>
                  <div>
                    <h3>Set up your company profile</h3>
                    <p style={{ color: 'var(--text-light)', fontSize: 14 }}>Workers trust employers with complete profiles.</p>
                  </div>
                  <button className="btn btn-primary" style={{ marginLeft: 'auto' }} onClick={() => navigate('/employer-profile')}>
                    Setup Profile
                  </button>
                </div>
              </div>
            )}

            <div className="section-block">
              <h2>Quick Actions</h2>
              <div className="employer-quick-grid">
                {[
                  { icon: '➕', title: 'Post a Job',        desc: 'Create a new job listing',      path: '/post-job' },
                  { icon: '📋', title: 'View Applications', desc: 'Review worker applications',    path: '/applications' },
                  { icon: '⭐', title: 'Favorite Workers',  desc: 'Workers you\'ve saved',          path: '/favorite-workers' },
                  { icon: '📜', title: 'Job History',       desc: 'See all your posted jobs',      path: '/employer-history' },
                ].map(a => (
                  <div key={a.path} className="employer-action-card" onClick={() => navigate(a.path)}>
                    <span className="eac-icon">{a.icon}</span>
                    <p className="eac-title">{a.title}</p>
                    <p className="eac-desc">{a.desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="section-block">
              <div className="section-title-row">
                <h2>Recent Job Postings</h2>
                <button className="btn btn-ghost btn-sm" onClick={() => navigate('/employer-history')}>View All →</button>
              </div>
              {recentJobs.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📝</div>
                  <h3>No jobs posted yet</h3>
                  <p>Post your first job to start receiving applications.</p>
                  <button className="btn btn-primary" onClick={() => navigate('/post-job')}>Post a Job</button>
                </div>
              ) : (
                <div className="recent-jobs-list">
                  {recentJobs.map(job => (
                    <div key={job._id} className="recent-job-item">
                      <div>
                        <p className="rji-title">{job.jobTitle}</p>
                        <p className="rji-meta">📍 {job.location} · 💰 ₹{job.wage}/day · 📅 {new Date(job.workDate).toLocaleDateString()}</p>
                      </div>
                      <div className="rji-actions">
                        <span className={`badge badge-${job.status === 'completed' ? 'completed' : 'primary'}`}>
                          {job.status}
                        </span>
                        <button className="btn btn-outline btn-sm" onClick={() => navigate('/applications')}>
                          Applications
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EmployerDashboard;

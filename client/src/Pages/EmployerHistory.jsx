import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar';
import { getCurrentUser } from '../utils/profileStorage';
import { getJobsByEmployer, getJobApplications, deleteJob } from '../utils/api';
import './SharedPages.css';

function EmployerHistory() {
  const [user, setUser]     = useState(null);
  const [jobs, setJobs]     = useState([]);
  const [appCounts, setAppCounts] = useState({});
  const [stats, setStats]   = useState({ posted: 0, completed: 0, hired: 0 });
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [toast, setToast]   = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const u = getCurrentUser();
    if (!u || u.role !== 'employer') { navigate('/login'); return; }
    setUser(u);
    loadData(u.id);
  }, [navigate]);

  const loadData = async (id) => {
    try {
      setLoading(true);
      const res = await getJobsByEmployer(id);
      const jobList = res?.data || [];
      setJobs(jobList);

      let hired = 0;
      const counts = {};
      await Promise.all(jobList.map(async (job) => {
        try {
          const appsRes = await getJobApplications(job._id);
          const apps = appsRes?.data || [];
          counts[job._id] = apps.length;
          hired += apps.filter(a => a.status === 'accepted' || a.status === 'completed').length;
        } catch { counts[job._id] = 0; }
      }));

      setAppCounts(counts);
      setStats({
        posted:    jobList.length,
        completed: jobList.filter(j => j.status === 'completed').length,
        hired,
      });
    } catch (err) {
      showToast('Failed to load jobs');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const handleDelete = async (jobId) => {
    if (!window.confirm('Delete this job?')) return;
    try {
      await deleteJob(jobId);
      setJobs(prev => prev.filter(j => j._id !== jobId));
      showToast('Job deleted');
    } catch (err) {
      showToast(err.message);
    }
  };

  const filtered = filter === 'all'       ? jobs
    : filter === 'active'                 ? jobs.filter(j => j.status === 'open')
    : jobs.filter(j => j.status === 'completed');

  if (!user) return null;

  return (
    <div className="page-wrapper">
      <Navbar />
      {toast && <div className="toast toast-success">{toast}</div>}

      <div className="page-content">
        <div className="page-header">
          <h1>Job History</h1>
          <p>Overview of all jobs you've posted.</p>
        </div>

        <div className="stats-grid" style={{ marginBottom: 28 }}>
          {[
            { icon: '📝', label: 'Jobs Posted',    value: stats.posted,    color: 'purple' },
            { icon: '✅', label: 'Completed',       value: stats.completed, color: 'green'  },
            { icon: '👥', label: 'Workers Hired',  value: stats.hired,     color: 'blue'   },
            { icon: '🔖', label: 'Active Jobs',    value: jobs.filter(j => j.status === 'open').length, color: 'orange' },
          ].map(s => (
            <div key={s.label} className="stat-card">
              <div className={`stat-icon ${s.color}`}>{s.icon}</div>
              <div className="stat-info"><h3>{s.value}</h3><p>{s.label}</p></div>
            </div>
          ))}
        </div>

        <div className="filter-tabs" style={{ marginBottom: 20 }}>
          {['all', 'active', 'completed'].map(f => (
            <button key={f} className={`filter-tab ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="empty-state"><div className="empty-icon">⏳</div><h3>Loading...</h3></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📜</div>
            <h3>No jobs found</h3>
            <p>Post your first job to get started.</p>
            <button className="btn btn-primary" onClick={() => navigate('/post-job')}>Post a Job</button>
          </div>
        ) : (
          <div className="history-list">
            {filtered.map(job => (
              <div key={job._id} className="history-card card">
                <div className="hc-body">
                  <div className="hc-icon">{job.status === 'completed' ? '✅' : '📝'}</div>
                  <div className="hc-info">
                    <h3>{job.jobTitle}</h3>
                    <div className="hc-meta-row">
                      <span>📍 {job.location}</span>
                      <span>📅 {new Date(job.workDate).toLocaleDateString()}</span>
                      <span>💰 ₹{job.wage}/day</span>
                      <span>👥 {job.workersNeeded} needed</span>
                    </div>
                    <div className="skills-list" style={{ marginTop: 8 }}>
                      {(job.requiredSkills || []).slice(0, 3).map((s, i) => (
                        <span key={i} className="skill-tag">{s}</span>
                      ))}
                    </div>
                  </div>
                  <div className="hc-right">
                    <span className={`badge badge-${job.status === 'completed' ? 'completed' : 'primary'}`}>
                      {job.status === 'completed' ? 'Completed' : 'Active'}
                    </span>
                    <p className="hc-date">Posted {new Date(job.createdAt).toLocaleDateString()}</p>
                    <button className="btn btn-outline btn-sm" onClick={() => navigate('/applications')}>
                      View Apps ({appCounts[job._id] || 0})
                    </button>
                    {job.status !== 'completed' && (
                      <button className="btn btn-danger btn-sm" onClick={() => handleDelete(job._id)}>
                        🗑 Delete
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default EmployerHistory;

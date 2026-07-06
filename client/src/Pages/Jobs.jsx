import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar';
import { getCurrentUser } from '../utils/profileStorage';
import { getJobs, applyForJob, toggleSavedJob, getSavedJobs } from '../utils/api';
import './Jobs.css';

const CATEGORIES = ['All', 'Construction', 'Plumbing', 'Electrical', 'Painting', 'Carpentry', 'Cleaning', 'Driving', 'Gardening', 'Other'];

function Jobs() {
  const [user, setUser]               = useState(null);
  const [jobs, setJobs]               = useState([]);
  const [filtered, setFiltered]       = useState([]);
  const [appliedIds, setAppliedIds]   = useState(new Set());
  const [savedIds, setSavedIds]       = useState(new Set());
  const [savingId, setSavingId]       = useState(null);
  const [toast, setToast]             = useState('');
  const [search, setSearch]           = useState('');
  const [filters, setFilters]         = useState({ location: '', minWage: '', maxWage: '', category: 'All', skill: '' });
  const [modal, setModal]             = useState(null);
  const [proposedWage, setProposedWage] = useState('');
  const [coverNote, setCoverNote]     = useState('');
  const [loading, setLoading]         = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const u = getCurrentUser();
    if (!u) { navigate('/login'); return; }
    setUser(u);
    fetchJobs();
    fetchSaved(u.id);
  }, [navigate]);

  const fetchSaved = async (userId) => {
    try {
      const res = await getSavedJobs(userId);
      const ids = new Set((res?.data || []).map(s => s.jobId?._id || s.jobId));
      setSavedIds(ids);
    } catch {}
  };

  const fetchJobs = async () => {
    try {
      setLoading(true);
      const res = await getJobs();
      const list = res?.data?.jobs || [];
      setJobs(list);
      setFiltered(list);
    } catch (err) {
      showToast('Failed to load jobs', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let result = [...jobs];
    if (search) result = result.filter(j =>
      j.jobTitle?.toLowerCase().includes(search.toLowerCase()) ||
      j.description?.toLowerCase().includes(search.toLowerCase())
    );
    if (filters.location) result = result.filter(j =>
      j.location?.toLowerCase().includes(filters.location.toLowerCase())
    );
    if (filters.skill) result = result.filter(j =>
      j.requiredSkills?.some(s => s.toLowerCase().includes(filters.skill.toLowerCase()))
    );
    if (filters.category !== 'All') result = result.filter(j => j.category === filters.category);
    if (filters.minWage) result = result.filter(j => j.wage >= parseInt(filters.minWage));
    if (filters.maxWage) result = result.filter(j => j.wage <= parseInt(filters.maxWage));
    setFiltered(result);
  }, [search, filters, jobs]);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(''), 3000);
  };

  const handleApply = (job) => {
    if (appliedIds.has(job._id)) return;
    setModal(job);
    setProposedWage(job.wage);
    setCoverNote('');
  };

  const submitApplication = async () => {
    try {
      await applyForJob({ jobId: modal._id, proposedWage: parseInt(proposedWage), coverNote });
      setAppliedIds(prev => new Set([...prev, modal._id]));
      setModal(null);
      showToast('Application submitted successfully!');
    } catch (err) {
      showToast(err.message || 'Failed to apply', 'error');
    }
  };

  const handleSave = async (jobId) => {
    if (savingId === jobId) return;
    setSavingId(jobId);
    const wasSaved = savedIds.has(jobId);
    // optimistic update
    setSavedIds(prev => {
      const next = new Set(prev);
      wasSaved ? next.delete(jobId) : next.add(jobId);
      return next;
    });
    try {
      await toggleSavedJob(jobId);
      showToast(wasSaved ? 'Removed from saved' : '🔖 Job saved!');
    } catch (err) {
      // revert on error
      setSavedIds(prev => {
        const next = new Set(prev);
        wasSaved ? next.add(jobId) : next.delete(jobId);
        return next;
      });
      showToast(err.message || 'Failed to save job', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setFilters({ location: '', minWage: '', maxWage: '', category: 'All', skill: '' });
  };

  const getDaysLeft = (date) => Math.ceil((new Date(date) - new Date()) / (1000 * 60 * 60 * 24));

  if (!user) return null;

  return (
    <div className="page-wrapper">
      <Navbar />
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}

      <div className="page-content">
        <div className="page-header">
          <h1>Find Jobs</h1>
          <p>{filtered.length} open jobs available</p>
        </div>

        <div className="search-bar-wrapper">
          <div className="search-input-wrap">
            <span className="search-icon">🔍</span>
            <input className="search-input" placeholder="Search by job title or keyword..."
              value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        <div className="jobs-layout">
          <aside className="filters-panel card card-body">
            <div className="filters-header">
              <h3>Filters</h3>
              <button className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear All</button>
            </div>
            <div className="filter-group">
              <label>Category</label>
              <div className="category-pills">
                {CATEGORIES.map(c => (
                  <button key={c} className={`category-pill ${filters.category === c ? 'active' : ''}`}
                    onClick={() => setFilters(f => ({ ...f, category: c }))}>{c}</button>
                ))}
              </div>
            </div>
            <div className="filter-group">
              <label>Location</label>
              <input className="form-control" placeholder="City or area" value={filters.location}
                onChange={e => setFilters(f => ({ ...f, location: e.target.value }))} />
            </div>
            <div className="filter-group">
              <label>Skill</label>
              <input className="form-control" placeholder="e.g. Plumbing" value={filters.skill}
                onChange={e => setFilters(f => ({ ...f, skill: e.target.value }))} />
            </div>
            <div className="filter-group">
              <label>Daily Wage (₹)</label>
              <div className="wage-range">
                <input className="form-control" placeholder="Min" type="number" value={filters.minWage}
                  onChange={e => setFilters(f => ({ ...f, minWage: e.target.value }))} />
                <span>–</span>
                <input className="form-control" placeholder="Max" type="number" value={filters.maxWage}
                  onChange={e => setFilters(f => ({ ...f, maxWage: e.target.value }))} />
              </div>
            </div>
          </aside>

          <div className="jobs-results">
            {loading ? (
              <div className="empty-state">
                <div className="empty-icon">⏳</div>
                <h3>Loading jobs...</h3>
              </div>
            ) : filtered.length === 0 ? (
              <div className="empty-state">
                <div className="empty-icon">🔍</div>
                <h3>No jobs found</h3>
                <p>Try adjusting your search or filters.</p>
                <button className="btn btn-primary" onClick={clearFilters}>Clear Filters</button>
              </div>
            ) : (
              <div className="jobs-grid">
                {filtered.map(job => (
                  <JobCard key={job._id} job={job}
                    applied={appliedIds.has(job._id)}
                    saved={savedIds.has(job._id)}
                    onApply={() => handleApply(job)}
                    onSave={() => handleSave(job._id)}
                    getDaysLeft={getDaysLeft}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Apply for {modal.jobTitle}</h3>
              <button className="modal-close" onClick={() => setModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label>Proposed Daily Wage (₹)</label>
                <p className="form-hint">Employer offers ₹{modal.wage}/day. You can propose a different amount.</p>
                <input className="form-control" type="number" value={proposedWage}
                  onChange={e => setProposedWage(e.target.value)} />
              </div>
              <div className="form-group">
                <label>Cover Note (Optional)</label>
                <textarea className="form-control" rows="3"
                  placeholder="Tell the employer why you're a great fit..."
                  value={coverNote} onChange={e => setCoverNote(e.target.value)} />
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-success" onClick={submitApplication}>Submit Application</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function JobCard({ job, applied, saved, onApply, onSave, getDaysLeft }) {
  const daysLeft = getDaysLeft(job.workDate);

  const expiryBadge = () => {
    if (daysLeft < 0)  return <span className="expiry-badge expired">Expired</span>;
    if (daysLeft === 0) return <span className="expiry-badge today">Today!</span>;
    if (daysLeft === 1) return <span className="expiry-badge urgent">Tomorrow</span>;
    if (daysLeft <= 3)  return <span className="expiry-badge soon">{daysLeft} days left</span>;
    return <span className="expiry-badge normal">{daysLeft} days left</span>;
  };

  return (
    <div className="job-card card card-hover">
      <div className="job-card-header">
        <div>
          <h3 className="job-title">{job.jobTitle}</h3>
          <p className="job-employer">🏢 {job.employerId?.name || 'Employer'}</p>
        </div>
        <button className={`save-btn ${saved ? 'saved' : ''}`} onClick={onSave}>🔖</button>
      </div>

      <div className="job-meta-row">
        <span className="job-meta-item">📍 {job.location}</span>
        <span className="job-meta-item">📅 {new Date(job.workDate).toLocaleDateString()}</span>
        {job.category && <span className="job-meta-item">🏷️ {job.category}</span>}
      </div>

      <div className="job-badges-row">
        <div className="wage-badge-large">💰 ₹{job.wage}/day</div>
        {job.urgent && <span className="expiry-badge urgent">🔥 Urgent</span>}
        {expiryBadge()}
      </div>

      {job.description && (
        <p className="job-desc">{job.description.slice(0, 100)}{job.description.length > 100 ? '...' : ''}</p>
      )}

      <div className="skills-list" style={{ margin: '12px 0' }}>
        {(job.requiredSkills || []).map((s, i) => (
          <span key={i} className="skill-tag">{s}</span>
        ))}
      </div>

      <div className="job-footer">
        <span className="workers-needed">👥 {job.workersNeeded} worker{job.workersNeeded > 1 ? 's' : ''} needed</span>
        <button className={`btn ${applied ? 'btn-applied' : 'btn-success'}`}
          onClick={onApply} disabled={applied}>
          {applied ? '✓ Applied' : 'Apply Now'}
        </button>
      </div>
    </div>
  );
}

export default Jobs;

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar';
import {
  getCurrentUser, searchWorkers, getAvgRating, getReviews,
  getJobs, addNotification
} from '../utils/profileStorage';
import './WorkerSearch.css';

const AVAILABILITY_OPTIONS = ['', 'Available Today', 'Available Tomorrow', 'Not Available'];
const AVAIL_COLORS = { 'Available Today': '#28a745', 'Available Tomorrow': '#ffc107', 'Not Available': '#dc3545' };

function WorkerSearch() {
  const [user, setUser] = useState(null);
  const [results, setResults] = useState([]);
  const [filters, setFilters] = useState({ skill: '', location: '', availability: '', minWage: '', maxWage: '' });
  const [searched, setSearched] = useState(false);
  const [inviteModal, setInviteModal] = useState(null);
  const [myJobs, setMyJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState('');
  const [toast, setToast] = useState('');
  const [profileModal, setProfileModal] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const u = getCurrentUser();
    if (!u || u.role !== 'employer') { navigate('/login'); return; }
    setUser(u);
    setMyJobs(getJobs().filter(j => j.employerEmail === u.email && j.status === 'open'));
    // Show all workers on load
    const all = searchWorkers();
    setResults(all);
    setSearched(true);
  }, [navigate]);

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const handleSearch = () => {
    const res = searchWorkers(filters);
    setResults(res);
    setSearched(true);
  };

  const handleClear = () => {
    setFilters({ skill: '', location: '', availability: '', minWage: '', maxWage: '' });
    setResults(searchWorkers());
  };

  const handleInvite = () => {
    if (!selectedJob || !inviteModal) return;
    const job = myJobs.find(j => j.id === selectedJob);
    addNotification(inviteModal.user.email, {
      message: `🎉 ${user.name} from ${user.name} has invited you to apply for "${job?.title}" — ₹${job?.wage}/day in ${job?.location}!`,
    });
    setInviteModal(null);
    setSelectedJob('');
    showToast(`Invitation sent to ${inviteModal.user.name}!`);
  };

  if (!user) return null;

  return (
    <div className="page-wrapper">
      <Navbar />
      {toast && <div className="toast toast-success">{toast}</div>}

      <div className="page-content">
        <div className="page-header">
          <h1>🔍 Find Workers</h1>
          <p>Search and browse available workers by skill, location, and availability.</p>
        </div>

        {/* Search Filters */}
        <div className="ws-filters card card-body">
          <div className="ws-filters-grid">
            <div className="form-group">
              <label>Skill</label>
              <input className="form-control" placeholder="e.g. Plumbing, Carpentry"
                value={filters.skill} onChange={e => setFilters(f => ({ ...f, skill: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Location</label>
              <input className="form-control" placeholder="City or area"
                value={filters.location} onChange={e => setFilters(f => ({ ...f, location: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Availability</label>
              <select className="form-control" value={filters.availability}
                onChange={e => setFilters(f => ({ ...f, availability: e.target.value }))}>
                {AVAILABILITY_OPTIONS.map(o => (
                  <option key={o} value={o}>{o || 'Any Availability'}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Min Wage (₹/day)</label>
              <input className="form-control" type="number" placeholder="e.g. 400"
                value={filters.minWage} onChange={e => setFilters(f => ({ ...f, minWage: e.target.value }))} />
            </div>
            <div className="form-group">
              <label>Max Wage (₹/day)</label>
              <input className="form-control" type="number" placeholder="e.g. 1000"
                value={filters.maxWage} onChange={e => setFilters(f => ({ ...f, maxWage: e.target.value }))} />
            </div>
          </div>
          <div className="ws-filter-actions">
            <button className="btn btn-ghost" onClick={handleClear}>Clear</button>
            <button className="btn btn-primary" onClick={handleSearch}>🔍 Search Workers</button>
          </div>
        </div>

        {/* Results */}
        {searched && (
          <div className="ws-results-header">
            <p>{results.length} worker{results.length !== 1 ? 's' : ''} found</p>
          </div>
        )}

        {searched && results.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">👷</div>
            <h3>No workers found</h3>
            <p>Try adjusting your filters to find more workers.</p>
            <button className="btn btn-primary" onClick={handleClear}>Show All Workers</button>
          </div>
        ) : (
          <div className="ws-grid">
            {results.map(({ user: w, profile }) => {
              const avgRating = getAvgRating(w.email);
              const reviews = getReviews().filter(r => r.revieweeEmail === w.email);
              const topTags = [...new Set(reviews.flatMap(r => r.feedbackTags || []))].slice(0, 3);
              return (
                <div key={w.email} className="worker-card card card-hover">
                  <div className="wc-header">
                    <div className="wc-avatar">{w.name.charAt(0)}</div>
                    <div className="wc-info">
                      <div className="wc-name-row">
                        <h3>{w.name}</h3>
                        {profile.verified && (
                          <span className="badge badge-verified" style={{ fontSize: 10 }}>✓ Verified</span>
                        )}
                      </div>
                      {profile.availability && (
                        <span className="wc-avail" style={{ background: AVAIL_COLORS[profile.availability] || '#6c757d' }}>
                          ● {profile.availability}
                        </span>
                      )}
                    </div>
                    {avgRating && (
                      <div className="wc-rating">
                        <span className="wc-rating-num">⭐ {avgRating}</span>
                        <span className="wc-rating-count">({reviews.length})</span>
                      </div>
                    )}
                  </div>

                  <div className="wc-meta">
                    {profile.location && <span>📍 {profile.location}</span>}
                    {profile.dailyWage && <span>💰 ₹{profile.dailyWage}/day</span>}
                  </div>

                  {profile.bio && <p className="wc-bio">{profile.bio.slice(0, 80)}{profile.bio.length > 80 ? '...' : ''}</p>}

                  <div className="skills-list" style={{ margin: '10px 0' }}>
                    {(profile.skills || '').split(',').slice(0, 4).map((s, i) => (
                      <span key={i} className="skill-tag">{s.trim()}</span>
                    ))}
                  </div>

                  {topTags.length > 0 && (
                    <div className="skills-list" style={{ marginBottom: 10 }}>
                      {topTags.map((tag, i) => (
                        <span key={i} className="skill-tag" style={{ background: '#d4edda', color: '#155724' }}>✓ {tag}</span>
                      ))}
                    </div>
                  )}

                  <div className="wc-actions">
                    <button className="btn btn-outline btn-sm" onClick={() => setProfileModal({ user: w, profile, reviews, avgRating })}>
                      👤 View Profile
                    </button>
                    <button className="btn btn-primary btn-sm" onClick={() => { setInviteModal({ user: w, profile }); setSelectedJob(''); }}>
                      📨 Invite to Apply
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Invite Modal */}
      {inviteModal && (
        <div className="modal-overlay" onClick={() => setInviteModal(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Invite {inviteModal.user.name}</h3>
              <button className="modal-close" onClick={() => setInviteModal(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 14, color: 'var(--text-light)', marginBottom: 16 }}>
                Select one of your open jobs to invite this worker to apply.
              </p>
              {myJobs.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <p style={{ color: 'var(--text-light)' }}>You have no open jobs.</p>
                  <button className="btn btn-primary btn-sm" style={{ marginTop: 12 }}
                    onClick={() => { setInviteModal(null); navigate('/post-job'); }}>
                    Post a Job First
                  </button>
                </div>
              ) : (
                <div className="form-group">
                  <label>Select Job</label>
                  <select className="form-control" value={selectedJob}
                    onChange={e => setSelectedJob(e.target.value)}>
                    <option value="">— Choose a job —</option>
                    {myJobs.map(j => (
                      <option key={j.id} value={j.id}>
                        {j.title} · ₹{j.wage}/day · {j.location}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setInviteModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleInvite} disabled={!selectedJob}>
                Send Invitation 📨
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Worker Profile Modal */}
      {profileModal && (
        <div className="modal-overlay" onClick={() => setProfileModal(null)}>
          <div className="modal-box ws-profile-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{profileModal.user.name}'s Profile</h3>
              <button className="modal-close" onClick={() => setProfileModal(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ maxHeight: '65vh', overflowY: 'auto' }}>
              <div className="wpm-header" style={{ marginBottom: 16 }}>
                <div className="wpm-avatar">{profileModal.user.name.charAt(0)}</div>
                <div className="wpm-header-info">
                  {profileModal.profile.verified && <span className="badge badge-verified">✓ Verified</span>}
                  {profileModal.profile.availability && (
                    <span className="wpm-avail" style={{ background: AVAIL_COLORS[profileModal.profile.availability] }}>
                      ● {profileModal.profile.availability}
                    </span>
                  )}
                  <div className="wpm-meta-row">
                    {profileModal.profile.location && <span>📍 {profileModal.profile.location}</span>}
                    {profileModal.profile.dailyWage && <span>💰 ₹{profileModal.profile.dailyWage}/day</span>}
                  </div>
                </div>
                {profileModal.avgRating && (
                  <div className="wpm-rating-badge">
                    <span className="wpm-rating-num">{profileModal.avgRating}</span>
                    <span className="stars">{'★'.repeat(Math.round(profileModal.avgRating))}</span>
                    <span className="wpm-rating-count">{profileModal.reviews.length} reviews</span>
                  </div>
                )}
              </div>

              {profileModal.profile.bio && (
                <div className="wpm-section"><h4>About</h4><p>{profileModal.profile.bio}</p></div>
              )}
              {profileModal.profile.skills && (
                <div className="wpm-section">
                  <h4>Skills</h4>
                  <div className="skills-list">
                    {profileModal.profile.skills.split(',').map((s, i) => (
                      <span key={i} className="skill-tag">{s.trim()}</span>
                    ))}
                  </div>
                </div>
              )}
              {profileModal.profile.experience && (
                <div className="wpm-section"><h4>Experience</h4><p>{profileModal.profile.experience}</p></div>
              )}
              {profileModal.reviews.length > 0 && (
                <div className="wpm-section">
                  <h4>Reviews ({profileModal.reviews.length})</h4>
                  <div className="wpm-reviews-list">
                    {profileModal.reviews.slice(0, 3).map(r => (
                      <div key={r.id} className="wpm-review-card">
                        <div className="wpm-review-top">
                          <div>
                            <p className="wpm-reviewer">{r.reviewerName}</p>
                            <p className="wpm-review-date">{new Date(r.createdAt).toLocaleDateString()}</p>
                          </div>
                          <div>
                            <span className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                            {r.wouldRehire && <span className="rehire-badge" style={{ display: 'block', marginTop: 4 }}>👍 Would Rehire</span>}
                          </div>
                        </div>
                        {r.feedbackTags?.length > 0 && (
                          <div className="skills-list" style={{ margin: '6px 0' }}>
                            {r.feedbackTags.map((t, i) => (
                              <span key={i} className="skill-tag" style={{ background: '#d4edda', color: '#155724' }}>{t}</span>
                            ))}
                          </div>
                        )}
                        {r.text && <p className="wpm-review-text">{r.text}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setProfileModal(null)}>Close</button>
              <button className="btn btn-primary"
                onClick={() => { setProfileModal(null); setInviteModal({ user: profileModal.user, profile: profileModal.profile }); }}>
                📨 Invite to Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default WorkerSearch;

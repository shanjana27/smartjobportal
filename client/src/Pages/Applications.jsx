import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar';
import { getCurrentUser } from '../utils/profileStorage';
import {
  getJobsByEmployer, getJobApplications, updateApplicationStatus,
  markApplicationComplete, addReview, getReviews, getWorkerProfile,
  getMessages, sendMessage as apiSendMessage, toggleFavoriteWorker, getFavoriteWorkers,
} from '../utils/api';
import './Applications.css';

const FEEDBACK_TAGS = ['Punctual', 'Hard Working', 'Skilled', 'Reliable', 'Friendly', 'Fast Learner', 'Professional', 'Team Player'];
const AVAIL_COLORS  = { 'Available Today': '#28a745', 'Available Tomorrow': '#ffc107', 'Not Available': '#dc3545' };

// Lazy-loads and displays worker profile details inline on the application card
function WorkerDetails({ workerId }) {
  const [profile, setProfile] = useState(null);
  useEffect(() => {
    if (!workerId) return;
    getWorkerProfile(workerId)
      .then(res => setProfile(res?.data || null))
      .catch(() => {});
  }, [workerId]);

  if (!profile) return null;
  return (
    <div className="worker-inline-details">
      {profile.availability && (
        <span className="wid-avail" style={{ background: AVAIL_COLORS[profile.availability] || '#6b7280' }}>
          {profile.availability}
        </span>
      )}
      {profile.location && <span className="wid-meta">📍 {profile.location}</span>}
      {profile.expectedWage > 0 && <span className="wid-meta">💰 Expects ₹{profile.expectedWage}/day</span>}
      {profile.experience && <span className="wid-meta">📅 {profile.experience} yrs exp</span>}
      {profile.skills?.length > 0 && (
        <div className="skills-list" style={{ marginTop: 6 }}>
          {profile.skills.slice(0, 4).map((s, i) => (
            <span key={i} className="skill-tag">{s}</span>
          ))}
        </div>
      )}
      {profile.bio && <p className="wid-bio">"{profile.bio}"</p>}
    </div>
  );
}

function StarPicker({ value, onChange, size = 28 }) {
  return (
    <div className="star-selector">
      {[1,2,3,4,5].map(n => (
        <button key={n} type="button" className={`star-btn ${n <= value ? 'active' : ''}`}
          style={{ fontSize: size }} onClick={() => onChange(n)}>★</button>
      ))}
      <span className="rating-label">{value}/5</span>
    </div>
  );
}

function Applications() {
  const [user, setUser]               = useState(null);
  const [myJobs, setMyJobs]           = useState([]);
  const [jobsMap, setJobsMap]         = useState({});
  const [applications, setApplications] = useState([]);
  const [selectedJob, setSelectedJob] = useState('all');
  const [toast, setToast]             = useState('');
  const [loading, setLoading]         = useState(true);

  // Profile modal
  const [profileModal, setProfileModal]   = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);

  // Feedback modal
  const [feedbackModal, setFeedbackModal]       = useState(null);
  const [feedback, setFeedback]                 = useState({ rating: 5, categories: { punctuality: 5, quality: 5, attitude: 5, reliability: 5 }, tags: [], wouldRehire: true, comment: '' });
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [givenReviews, setGivenReviews]         = useState({});
  const [favoritedIds, setFavoritedIds]         = useState(new Set());

  // Chat modal
  const [chatModal, setChatModal]   = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatText, setChatText]     = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef(null);

  const navigate = useNavigate();

  useEffect(() => {
    const u = getCurrentUser();
    if (!u || u.role !== 'employer') { navigate('/login'); return; }
    setUser(u);
    loadData(u);
  }, [navigate]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const loadData = async (u) => {
    try {
      setLoading(true);
      const jobsRes = await getJobsByEmployer(u.id);
      const jobs = jobsRes?.data || [];
      setMyJobs(jobs);
      const map = {};
      jobs.forEach(j => { map[j._id] = j; });
      setJobsMap(map);

      const allApps = [];
      await Promise.all(jobs.map(async (job) => {
        try {
          const res = await getJobApplications(job._id);
          (res?.data || []).forEach(a => allApps.push(a));
        } catch {}
      }));
      setApplications(allApps);

      // load existing favorites
      try {
        const favRes = await getFavoriteWorkers();
        const ids = new Set((favRes?.data || []).map(f => f.worker._id));
        setFavoritedIds(ids);
      } catch {}
    } catch {
      showToast('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  // ── View Profile ──────────────────────────────────────────
  const openProfile = async (worker) => {
    setProfileLoading(true);
    setProfileModal({ worker, profile: null, reviews: [], avgRating: 0 });
    try {
      const [profileRes, reviewsRes] = await Promise.all([
        getWorkerProfile(worker._id).catch(() => null),
        getReviews(worker._id).catch(() => null),
      ]);
      setProfileModal({
        worker,
        profile: profileRes?.data || null,
        reviews: reviewsRes?.data?.reviews || [],
        avgRating: reviewsRes?.data?.avgRating || 0,
      });
    } catch {}
    setProfileLoading(false);
  };

  // ── Feedback ──────────────────────────────────────────────
  const openFeedback = (app) => {
    setFeedback({ rating: 5, categories: { punctuality: 5, quality: 5, attitude: 5, reliability: 5 }, tags: [], wouldRehire: true, comment: '' });
    setFeedbackModal(app);
  };

  const toggleTag = (tag) => setFeedback(prev => ({
    ...prev,
    tags: prev.tags.includes(tag) ? prev.tags.filter(t => t !== tag) : [...prev.tags, tag],
  }));

  const submitFeedback = async () => {
    if (!feedbackModal) return;
    setSubmittingFeedback(true);
    try {
      const jobId = feedbackModal.jobId?._id || feedbackModal.jobId;
      await addReview({
        receiverId: feedbackModal.workerId._id,
        jobId,
        rating: feedback.rating,
        categories: feedback.categories,
        feedbackTags: feedback.tags,
        wouldRehire: feedback.wouldRehire,
        comment: feedback.comment,
        type: 'employer-to-worker',
      });
      setGivenReviews(prev => ({ ...prev, [feedbackModal._id]: true }));
      setFeedbackModal(null);
      showToast('Feedback submitted! ⭐');
    } catch (err) {
      showToast(err.message);
    }
    setSubmittingFeedback(false);
  };

  // ── Chat ──────────────────────────────────────────────────
  // Poll messages while chat modal is open
  useEffect(() => {
    if (!chatModal || !user) return;
    const interval = setInterval(() => {
      const jobId = chatModal.app.jobId?._id || chatModal.app.jobId;
      const workerId = chatModal.app.workerId?._id || chatModal.app.workerId;
      getMessages(jobId, workerId)
        .then(res => setChatMessages(res?.data || []))
        .catch(() => {});
    }, 4000);
    return () => clearInterval(interval);
  }, [chatModal, user]);

  const openChat = async (app) => {
    const job = jobsMap[app.jobId?._id || app.jobId];
    setChatModal({ app, job });
    setChatText('');
    setChatLoading(true);
    try {
      const res = await getMessages(app.jobId?._id || app.jobId, app.workerId?._id || app.workerId);
      setChatMessages(res?.data || []);
    } catch { setChatMessages([]); }
    setChatLoading(false);
  };

  const sendChatMessage = async () => {
    if (!chatText.trim() || !chatModal) return;
    const text = chatText.trim();
    setChatText('');
    try {
      const res = await apiSendMessage({
        jobId: chatModal.app.jobId?._id || chatModal.app.jobId,
        receiverId: chatModal.app.workerId?._id || chatModal.app.workerId,
        message: text,
      });
      setChatMessages(prev => [...prev, res.data]);
    } catch (err) { showToast(err.message); }
  };

  // ── Status / Complete ─────────────────────────────────────
  const handleStatus = async (appId, status) => {
    try {
      await updateApplicationStatus(appId, status);
      setApplications(prev => prev.map(a => a._id === appId ? { ...a, status } : a));
      showToast(`Application ${status}`);
    } catch (err) { showToast(err.message); }
  };

  const handleComplete = async (appId) => {
    try {
      await markApplicationComplete(appId);
      setApplications(prev => prev.map(a => a._id === appId ? { ...a, status: 'completed' } : a));
      showToast('Marked as completed! 🏁');
    } catch (err) { showToast(err.message); }
  };

  const handleToggleFavorite = async (workerId) => {
    try {
      await toggleFavoriteWorker(workerId);
      setFavoritedIds(prev => {
        const next = new Set(prev);
        next.has(workerId) ? next.delete(workerId) : next.add(workerId);
        return next;
      });
      showToast(favoritedIds.has(workerId) ? 'Removed from favorites' : '⭐ Added to favorites!');
    } catch (err) { showToast(err.message); }
  };

  const filtered = selectedJob === 'all'
    ? applications
    : applications.filter(a => (a.jobId?._id || a.jobId) === selectedJob);

  if (!user) return null;

  return (
    <div className="page-wrapper">
      <Navbar />
      {toast && <div className="toast toast-success">{toast}</div>}

      <div className="page-content">
        <div className="page-header">
          <h1>Applications Management</h1>
          <p>Review and manage worker applications for your jobs.</p>
        </div>

        <div className="job-tabs">
          <button className={`job-tab ${selectedJob === 'all' ? 'active' : ''}`} onClick={() => setSelectedJob('all')}>
            All Applications ({applications.length})
          </button>
          {myJobs.map(j => (
            <button key={j._id} className={`job-tab ${selectedJob === j._id ? 'active' : ''}`}
              onClick={() => setSelectedJob(j._id)}>
              {j.jobTitle} ({applications.filter(a => (a.jobId?._id || a.jobId) === j._id).length})
              {j.status === 'completed' && <span className="badge badge-completed" style={{ marginLeft: 6 }}>Done</span>}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="empty-state"><div className="empty-icon">⏳</div><h3>Loading...</h3></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <h3>No applications yet</h3>
            <p>Applications will appear here once workers apply to your jobs.</p>
            <button className="btn btn-primary" onClick={() => navigate('/post-job')}>Post a Job</button>
          </div>
        ) : (
          <div className="applications-list">
            {filtered.map(app => {
              const job    = jobsMap[app.jobId?._id || app.jobId];
              const worker = app.workerId;
              const alreadyReviewed = !!givenReviews[app._id];

              return (
                <div key={app._id} className="app-card card">
                  <div className="app-card-body">
                    <div className="app-left">
                      <div className="app-avatar">{worker?.name?.charAt(0) || '?'}</div>
                      <div className="app-info">
                        <div className="app-name-row">
                          <h3>{worker?.name || 'Worker'}</h3>
                          {favoritedIds.has(worker?._id) && (
                            <span className="skill-tag" style={{ background: '#fff9c4', color: '#92400e' }}>⭐ Saved</span>
                          )}
                        </div>
                        <p className="app-email">📧 {worker?.email}</p>
                        <p className="app-email">📞 {worker?.phone}</p>
                        {app.proposedWage && <p className="app-wage">💰 Proposed: ₹{app.proposedWage}/day</p>}
                        {app.coverNote && <p className="app-note">💬 "{app.coverNote}"</p>}
                        <WorkerDetails workerId={worker?._id} />
                      </div>
                    </div>

                    <div className="app-right">
                      <p className="app-job-title">{job?.jobTitle || app.jobId?.jobTitle}</p>
                      <p className="app-date">Applied {new Date(app.createdAt).toLocaleDateString()}</p>
                      <span className={`badge badge-${app.status}`}>{app.status}</span>

                      <div className="app-actions">
                        {/* Always available */}
                        <button className="btn-view-profile" onClick={() => openProfile(worker)}>
                          👤 View Profile
                        </button>
                        <button
                          className={`btn btn-sm ${favoritedIds.has(worker?._id) ? 'btn-outline' : 'btn-ghost'}`}
                          onClick={() => handleToggleFavorite(worker?._id)}
                          title={favoritedIds.has(worker?._id) ? 'Remove from favorites' : 'Save to favorites'}
                        >
                          {favoritedIds.has(worker?._id) ? '⭐ Saved' : '☆ Save'}
                        </button>

                        {app.status === 'pending' && (
                          <>
                            <button className="btn btn-success btn-sm" onClick={() => handleStatus(app._id, 'accepted')}>✓ Accept</button>
                            <button className="btn btn-danger btn-sm"  onClick={() => handleStatus(app._id, 'rejected')}>✕ Reject</button>
                          </>
                        )}

                        {app.status === 'pending' && (
                          <button className="btn btn-outline btn-sm" onClick={() => openChat(app)}>💬 Chat</button>
                        )}

                        {app.status === 'accepted' && (
                          <>
                            <button className="btn btn-outline btn-sm" onClick={() => openChat(app)}>💬 Chat</button>
                            <button className="btn btn-primary btn-sm" onClick={() => handleComplete(app._id)}>🏁 Mark Complete</button>
                          </>
                        )}

                        {app.status === 'completed' && (
                          <>
                            <button className="btn btn-outline btn-sm" onClick={() => openChat(app)}>💬 Chat</button>
                            {alreadyReviewed ? (
                              <span className="feedback-given-badge">✅ Feedback Given</span>
                            ) : (
                              <button className="btn-verify" onClick={() => openFeedback(app)}>⭐ Give Feedback</button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Worker Profile Modal ─────────────────────────────── */}
      {profileModal && (
        <div className="modal-overlay" onClick={() => setProfileModal(null)}>
          <div className="modal-box worker-profile-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>👤 Worker Profile</h3>
                {profileModal.worker?.name && <p className="modal-subtitle">{profileModal.worker.name}</p>}
              </div>
              <button className="modal-close" onClick={() => setProfileModal(null)}>✕</button>
            </div>

            <div className="modal-body wpm-body">
              {profileLoading ? (
                <div style={{ textAlign: 'center', padding: 40 }}>⏳ Loading profile...</div>
              ) : (
                <>
                  {/* Header */}
                  <div className="wpm-header">
                    <div className="wpm-avatar">{profileModal.worker?.name?.charAt(0)}</div>
                    <div className="wpm-header-info">
                      <h3 style={{ fontSize: 18, fontWeight: 700 }}>{profileModal.worker?.name}</h3>
                      <p style={{ fontSize: 13, color: 'var(--text-light)' }}>📧 {profileModal.worker?.email}</p>
                      {profileModal.worker?.phone && <p style={{ fontSize: 13, color: 'var(--text-light)' }}>📞 {profileModal.worker?.phone}</p>}
                      {profileModal.profile?.availability && (
                        <span className="wpm-avail" style={{ background: AVAIL_COLORS[profileModal.profile.availability] || '#6b7280' }}>
                          {profileModal.profile.availability}
                        </span>
                      )}
                      {profileModal.profile?.location && (
                        <p style={{ fontSize: 13, color: 'var(--text-light)' }}>📍 {profileModal.profile.location}</p>
                      )}
                    </div>
                    {profileModal.avgRating > 0 && (
                      <div className="wpm-rating-badge">
                        <span className="wpm-rating-num">⭐ {profileModal.avgRating}</span>
                        <span className="wpm-rating-count">{profileModal.reviews.length} reviews</span>
                      </div>
                    )}
                  </div>

                  {/* Bio */}
                  {profileModal.profile?.bio && (
                    <div className="wpm-section">
                      <h4>About</h4>
                      <p>{profileModal.profile.bio}</p>
                    </div>
                  )}

                  {/* Skills */}
                  {profileModal.profile?.skills?.length > 0 && (
                    <div className="wpm-section">
                      <h4>Skills</h4>
                      <div className="skills-list">
                        {profileModal.profile.skills.map((s, i) => <span key={i} className="skill-tag">{s}</span>)}
                      </div>
                    </div>
                  )}

                  {/* Stats */}
                  <div className="wpm-section">
                    <div className="wpm-trust-row">
                      {profileModal.profile?.experience !== undefined && (
                        <div className="wpm-trust-item">
                          <span className="wpm-trust-num">{profileModal.profile.experience}</span>
                          <span className="wpm-trust-label">Yrs Experience</span>
                        </div>
                      )}
                      {profileModal.profile?.expectedWage && (
                        <div className="wpm-trust-item">
                          <span className="wpm-trust-num">₹{profileModal.profile.expectedWage}</span>
                          <span className="wpm-trust-label">Expected/day</span>
                        </div>
                      )}
                      <div className="wpm-trust-item">
                        <span className="wpm-trust-num">{profileModal.reviews.length}</span>
                        <span className="wpm-trust-label">Reviews</span>
                      </div>
                    </div>
                  </div>

                  {/* Portfolio */}
                  {profileModal.profile?.portfolioImages?.length > 0 && (
                    <div className="wpm-section">
                      <h4>Portfolio</h4>
                      <div className="wpm-portfolio-grid">
                        {profileModal.profile.portfolioImages.map((img, i) => (
                          <div key={i} className="wpm-portfolio-item">
                            <img src={img} alt={`portfolio-${i}`} />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Reviews */}
                  {profileModal.reviews.length > 0 && (
                    <div className="wpm-section">
                      <h4>Recent Reviews</h4>
                      <div className="wpm-reviews-list">
                        {profileModal.reviews.slice(0, 3).map(r => (
                          <div key={r._id} className="wpm-review-card">
                            <div className="wpm-review-top">
                              <div>
                                <p className="wpm-reviewer">{r.reviewerId?.name || 'Employer'}</p>
                                <p className="wpm-review-date">{new Date(r.createdAt).toLocaleDateString()}</p>
                              </div>
                              <div>
                                {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
                                {r.wouldRehire && <span className="rehire-badge" style={{ marginLeft: 8 }}>🔁 Would Rehire</span>}
                              </div>
                            </div>
                            {r.feedbackTags?.length > 0 && (
                              <div className="skills-list" style={{ marginBottom: 6 }}>
                                {r.feedbackTags.map((t, i) => <span key={i} className="skill-tag">{t}</span>)}
                              </div>
                            )}
                            {r.comment && <p className="wpm-review-text">"{r.comment}"</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Feedback Modal ───────────────────────────────────── */}
      {feedbackModal && (
        <div className="modal-overlay" onClick={() => setFeedbackModal(null)}>
          <div className="modal-box feedback-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>⭐ Give Feedback</h3>
                <p className="modal-subtitle">For {feedbackModal.workerId?.name}</p>
              </div>
              <button className="modal-close" onClick={() => setFeedbackModal(null)}>✕</button>
            </div>

            <div className="modal-body feedback-body">
              {/* Overall Rating */}
              <div className="feedback-section">
                <h4>Overall Rating</h4>
                <StarPicker value={feedback.rating} onChange={v => setFeedback(p => ({ ...p, rating: v }))} />
              </div>

              {/* Category Ratings */}
              <div className="feedback-section">
                <h4>Category Ratings</h4>
                <div className="category-ratings">
                  {Object.entries(feedback.categories).map(([key, val]) => (
                    <div key={key} className="category-row">
                      <span className="category-label">{key.charAt(0).toUpperCase() + key.slice(1)}</span>
                      <div className="category-stars">
                        {[1,2,3,4,5].map(n => (
                          <button key={n} type="button"
                            className={`cat-star ${n <= val ? 'active' : ''}`}
                            onClick={() => setFeedback(p => ({ ...p, categories: { ...p.categories, [key]: n } }))}>★</button>
                        ))}
                      </div>
                      <span className="category-val">{val}/5</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Tags */}
              <div className="feedback-section">
                <h4>Feedback Tags</h4>
                <div className="feedback-tags-grid">
                  {FEEDBACK_TAGS.map(tag => (
                    <button key={tag} type="button"
                      className={`feedback-tag-btn ${feedback.tags.includes(tag) ? 'active' : ''}`}
                      onClick={() => toggleTag(tag)}>{tag}</button>
                  ))}
                </div>
              </div>

              {/* Would Rehire */}
              <div className="feedback-section">
                <h4>Would you hire again?</h4>
                <div className="rehire-toggle">
                  <button type="button" className={`rehire-btn ${feedback.wouldRehire ? 'yes' : ''}`}
                    onClick={() => setFeedback(p => ({ ...p, wouldRehire: true }))}>👍 Yes</button>
                  <button type="button" className={`rehire-btn ${!feedback.wouldRehire ? 'no' : ''}`}
                    onClick={() => setFeedback(p => ({ ...p, wouldRehire: false }))}>👎 No</button>
                </div>
              </div>

              {/* Comment */}
              <div className="feedback-section">
                <h4>Comment (optional)</h4>
                <textarea className="form-input" rows={3} placeholder="Share your experience..."
                  value={feedback.comment}
                  onChange={e => setFeedback(p => ({ ...p, comment: e.target.value }))} />
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setFeedbackModal(null)}>Cancel</button>
              <button className="btn btn-primary" onClick={submitFeedback} disabled={submittingFeedback}>
                {submittingFeedback ? 'Submitting...' : '⭐ Submit Feedback'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Chat Modal ───────────────────────────────────────── */}
      {chatModal && (
        <div className="modal-overlay" onClick={() => setChatModal(null)}>
          <div className="modal-box chat-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h3>💬 Chat</h3>
                <p className="modal-subtitle">
                  {chatModal.app.workerId?.name} · {chatModal.job?.jobTitle}
                </p>
              </div>
              <button className="modal-close" onClick={() => setChatModal(null)}>✕</button>
            </div>

            <div className="chat-messages">
              {chatLoading ? (
                <p className="chat-empty">Loading messages...</p>
              ) : chatMessages.length === 0 ? (
                <p className="chat-empty">No messages yet. Say hello! 👋</p>
              ) : (
                chatMessages.map((m, i) => {
                  const isMine = m.senderId?._id === user.id || m.senderId === user.id;
                  return (
                    <div key={m._id || i} className={`chat-msg ${isMine ? 'mine' : 'theirs'}`}>
                      <p className="chat-text">{m.message}</p>
                      <p className="chat-time">{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </div>

            <div className="chat-input-row">
              <input className="form-input" style={{ flex: 1 }}
                placeholder="Type a message..."
                value={chatText}
                onChange={e => setChatText(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') sendChatMessage(); }}
              />
              <button className="btn btn-primary btn-sm" onClick={sendChatMessage} disabled={!chatText.trim()}>
                Send ➤
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Applications;

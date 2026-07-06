import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar';
import { getCurrentUser } from '../utils/profileStorage';
import { getWorkerProfile, saveWorkerProfile, getReviews } from '../utils/api';
import './WorkerProfile.css';

const AVAILABILITY_OPTIONS = ['Available Today', 'Available Tomorrow', 'Not Available'];
const AVAIL_COLORS = { 'Available Today': '#28a745', 'Available Tomorrow': '#ffc107', 'Not Available': '#dc3545' };

function WorkerProfile() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({
    skills: '', location: '', availability: 'Available Today',
    dailyWage: '', experience: '', bio: '', verified: false, portfolio: [],
  });
  const [reviews, setReviews] = useState([]);
  const [toast, setToast] = useState('');
  const [editing, setEditing] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const u = getCurrentUser();
    if (!u || u.role !== 'worker') { navigate('/login'); return; }
    setUser(u);
    getWorkerProfile(u.id)
      .then(res => { if (res?.data) { setProfile({ ...res.data, skills: (res.data.skills || []).join(', '), dailyWage: res.data.expectedWage, portfolio: res.data.portfolioImages || [] }); setEditing(false); } else setEditing(true); })
      .catch(() => setEditing(true));
    getReviews(u.id)
      .then(res => setReviews(res?.data || []))
      .catch(() => {});
  }, [navigate]);

  const handleChange = (e) => setProfile({ ...profile, [e.target.name]: e.target.value });

  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files);
    if (!files.length) return;
    const current = profile.portfolio || [];
    if (current.length + files.length > 6) {
      setToast('Maximum 6 portfolio photos allowed.');
      setTimeout(() => setToast(''), 3000);
      return;
    }
    files.forEach(file => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setProfile(prev => ({ ...prev, portfolio: [...(prev.portfolio || []), { url: ev.target.result, name: file.name }] }));
      };
      reader.readAsDataURL(file);
    });
  };

  const removePhoto = (idx) => {
    setProfile(prev => ({ ...prev, portfolio: prev.portfolio.filter((_, i) => i !== idx) }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await saveWorkerProfile({
        skills: profile.skills ? profile.skills.split(',').map(s => s.trim()) : [],
        location: profile.location,
        availability: profile.availability,
        expectedWage: parseInt(profile.dailyWage) || 0,
        experience: profile.experience,
        bio: profile.bio,
        portfolioImages: (profile.portfolio || []).map(p => ({ url: p.url, name: p.name })),
      });
      setEditing(false);
      setToast('Profile saved successfully!');
      setTimeout(() => setToast(''), 3000);
    } catch (err) {
      setToast(err.message);
      setTimeout(() => setToast(''), 3000);
    }
  };

  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : null;

  if (!user) return null;

  return (
    <div className="page-wrapper">
      <Navbar />
      {toast && <div className="toast toast-success">{toast}</div>}

      <div className="page-content" style={{ maxWidth: 900 }}>
        <div className="page-header">
          <h1>My Profile</h1>
          <p>Manage your worker profile to attract the best job opportunities.</p>
        </div>

        <div className="profile-layout">
          {/* Left: Profile Card */}
          <div className="profile-sidebar-card card card-body">
            <div className="profile-avatar-large">{user.name.charAt(0)}</div>
            <h2 className="profile-name">{user.name}</h2>
            <p className="profile-email">{user.email}</p>

            {profile.verified && (
              <span className="badge badge-verified" style={{ margin: '8px auto', display: 'block', width: 'fit-content' }}>
                ✓ Verified Worker
              </span>
            )}

            {profile.availability && (
              <div className="avail-status" style={{ background: AVAIL_COLORS[profile.availability] }}>
                ● {profile.availability}
              </div>
            )}

            {avgRating && (
              <div className="profile-rating">
                <span className="stars">{'★'.repeat(Math.round(avgRating))}{'☆'.repeat(5 - Math.round(avgRating))}</span>
                <span>{avgRating} ({reviews.length} review{reviews.length !== 1 ? 's' : ''})</span>
              </div>
            )}

            {profile.location && <p className="profile-meta">📍 {profile.location}</p>}
            {profile.dailyWage && <p className="profile-meta">💰 ₹{profile.dailyWage}/day</p>}

            {!editing && (
              <button className="btn btn-primary btn-full" style={{ marginTop: 16 }} onClick={() => setEditing(true)}>
                ✏️ Edit Profile
              </button>
            )}
          </div>

          {/* Right: Edit Form */}
          <div className="profile-form-card card card-body">
            {editing ? (
              <form onSubmit={handleSave}>
                <h3 style={{ marginBottom: 20, fontSize: 18, fontWeight: 700 }}>Edit Profile</h3>

                <div className="form-group">
                  <label>Bio / About Me</label>
                  <textarea className="form-control" name="bio" rows="3"
                    placeholder="Tell employers about yourself..."
                    value={profile.bio} onChange={handleChange} />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Skills (comma-separated)</label>
                    <input className="form-control" name="skills" type="text"
                      placeholder="e.g. Plumbing, Carpentry, Painting"
                      value={profile.skills} onChange={handleChange} required />
                  </div>
                  <div className="form-group">
                    <label>Location</label>
                    <input className="form-control" name="location" type="text"
                      placeholder="City / Area"
                      value={profile.location} onChange={handleChange} required />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Expected Daily Wage (₹)</label>
                    <input className="form-control" name="dailyWage" type="number"
                      placeholder="e.g. 600"
                      value={profile.dailyWage} onChange={handleChange} required min="0" />
                  </div>
                  <div className="form-group">
                    <label>Availability</label>
                    <select className="form-control" name="availability" value={profile.availability} onChange={handleChange}>
                      {AVAILABILITY_OPTIONS.map(o => <option key={o}>{o}</option>)}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label>Experience</label>
                  <textarea className="form-control" name="experience" rows="3"
                    placeholder="Describe your work experience..."
                    value={profile.experience} onChange={handleChange} />
                </div>

                <div className="form-group">
                  <label>Portfolio Photos (max 6)</label>
                  <div className="portfolio-upload-area">
                    <label className="portfolio-upload-btn">
                      📷 Add Photos
                      <input type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handlePhotoUpload} />
                    </label>
                    <span className="portfolio-hint">{(profile.portfolio || []).length}/6 photos added</span>
                  </div>
                  {(profile.portfolio || []).length > 0 && (
                    <div className="portfolio-preview-grid">
                      {profile.portfolio.map((photo, idx) => (
                        <div key={idx} className="portfolio-preview-item">
                          <img src={photo.url} alt={photo.name} />
                          <button type="button" className="portfolio-remove-btn" onClick={() => removePhoto(idx)}>✕</button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="form-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
                  <button type="submit" className="btn btn-success">Save Profile</button>
                </div>
              </form>
            ) : (
              <div className="profile-view">
                <h3 style={{ marginBottom: 20, fontSize: 18, fontWeight: 700 }}>Profile Details</h3>

                {profile.bio && (
                  <div className="profile-section">
                    <h4>About</h4>
                    <p>{profile.bio}</p>
                  </div>
                )}

                <div className="profile-section">
                  <h4>Skills</h4>
                  <div className="skills-list">
                    {(profile.skills || 'No skills added yet').split(',').map((s, i) => (
                      <span key={i} className="skill-tag">{s.trim()}</span>
                    ))}
                  </div>
                </div>

                {profile.experience && (
                  <div className="profile-section">
                    <h4>Experience</h4>
                    <p>{profile.experience}</p>
                  </div>
                )}

                {(profile.portfolio || []).length > 0 && (
                  <div className="profile-section">
                    <h4>Portfolio ({profile.portfolio.length} photo{profile.portfolio.length !== 1 ? 's' : ''})</h4>
                    <div className="portfolio-gallery">
                      {profile.portfolio.map((photo, idx) => (
                        <div key={idx} className="portfolio-gallery-item">
                          <img src={photo.url} alt={`Portfolio ${idx + 1}`} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {reviews.length > 0 && (
                  <div className="profile-section">
                    <h4>Employer Feedback ({reviews.length})</h4>
                    <div className="reviews-list">
                      {reviews.map(r => (
                        <div key={r.id} className="review-item">
                          <div className="review-header">
                            <span className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                            <span className="review-author">{r.reviewerName}</span>
                            {r.wouldRehire && <span className="rehire-badge">👍 Would Rehire</span>}
                            <span className="review-date">{new Date(r.createdAt).toLocaleDateString()}</span>
                          </div>

                          {r.feedbackTags && r.feedbackTags.length > 0 && (
                            <div className="skills-list" style={{ margin: '8px 0' }}>
                              {r.feedbackTags.map((tag, i) => (
                                <span key={i} className="skill-tag" style={{ background: '#d4edda', color: '#155724' }}>{tag}</span>
                              ))}
                            </div>
                          )}

                          {r.categories && (
                            <div className="feedback-categories-display">
                              {Object.entries(r.categories).map(([key, val]) => (
                                <div key={key} className="fcd-item">
                                  <span className="fcd-label">{key.charAt(0).toUpperCase() + key.slice(1)}</span>
                                  <div className="fcd-bar"><div className="fcd-fill" style={{ width: `${val * 20}%` }} /></div>
                                  <span className="fcd-val">{val}/5</span>
                                </div>
                              ))}
                            </div>
                          )}

                          {r.text && <p className="review-text" style={{ marginTop: 8 }}>{r.text}</p>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default WorkerProfile;

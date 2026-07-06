import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar';
import { getCurrentUser } from '../utils/profileStorage';
import { getEmployerProfile, saveEmployerProfile, getReviews } from '../utils/api';
import './EmployerProfile.css';

function EmployerProfile() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState({
    name: '', companyName: '', contactNumber: '', location: '', description: '',
  });
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState('');
  const [reviews, setReviews] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const u = getCurrentUser();
    if (!u || u.role !== 'employer') { navigate('/login'); return; }
    setUser(u);
    getEmployerProfile(u.id)
      .then(res => { if (res?.data) { setProfile({ name: u.name, companyName: res.data.companyName || '', contactNumber: res.data.contactNumber || '', location: res.data.location || '', description: res.data.companyDescription || '' }); setEditing(false); } else { setProfile(prev => ({ ...prev, name: u.name })); setEditing(true); } })
      .catch(() => { setProfile(prev => ({ ...prev, name: u.name })); setEditing(true); });
    getReviews(u.id)
      .then(res => setReviews(res?.data || []))
      .catch(() => {});
  }, [navigate]);

  const handleChange = (e) => setProfile({ ...profile, [e.target.name]: e.target.value });

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await saveEmployerProfile({ companyName: profile.companyName, contactNumber: profile.contactNumber, location: profile.location, companyDescription: profile.description });
      setEditing(false);
      setToast('Profile saved!');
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
          <h1>Company Profile</h1>
          <p>Build trust with workers by completing your company profile.</p>
        </div>

        <div className="profile-layout">
          {/* Sidebar */}
          <div className="profile-sidebar-card card card-body">
            <div className="profile-avatar-large" style={{ background: 'linear-gradient(135deg,#ff6b6b,#ee5a6f)' }}>
              {(profile.companyName || user.name).charAt(0)}
            </div>
            <h2 className="profile-name">{profile.companyName || user.name}</h2>
            <p className="profile-email">{user.email}</p>
            {profile.location && <p className="profile-meta">📍 {profile.location}</p>}
            {profile.contactNumber && <p className="profile-meta">📞 {profile.contactNumber}</p>}

            {avgRating && (
              <div className="profile-rating">
                <span className="stars">{'★'.repeat(Math.round(avgRating))}</span>
                <span>{avgRating} ({reviews.length} review{reviews.length !== 1 ? 's' : ''})</span>
              </div>
            )}

            {!editing && (
              <button className="btn btn-primary btn-full" style={{ marginTop: 16 }} onClick={() => setEditing(true)}>
                ✏️ Edit Profile
              </button>
            )}
          </div>

          {/* Form / View */}
          <div className="profile-form-card card card-body">
            {editing ? (
              <form onSubmit={handleSave}>
                <h3 style={{ marginBottom: 20, fontSize: 18, fontWeight: 700 }}>Edit Company Profile</h3>

                <div className="form-row">
                  <div className="form-group">
                    <label>Your Name</label>
                    <input className="form-control" name="name" type="text" placeholder="Full name"
                      value={profile.name} onChange={handleChange} required />
                  </div>
                  <div className="form-group">
                    <label>Company Name</label>
                    <input className="form-control" name="companyName" type="text" placeholder="Company or business name"
                      value={profile.companyName} onChange={handleChange} required />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Contact Number</label>
                    <input className="form-control" name="contactNumber" type="tel" placeholder="+91 98765 43210"
                      value={profile.contactNumber} onChange={handleChange} required />
                  </div>
                  <div className="form-group">
                    <label>Location</label>
                    <input className="form-control" name="location" type="text" placeholder="City / Area"
                      value={profile.location} onChange={handleChange} required />
                  </div>
                </div>

                <div className="form-group">
                  <label>Company Description</label>
                  <textarea className="form-control" name="description" rows="4"
                    placeholder="Describe your company, the type of work you offer..."
                    value={profile.description} onChange={handleChange} required />
                </div>

                <div className="form-actions">
                  <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
                  <button type="submit" className="btn btn-success">Save Profile</button>
                </div>
              </form>
            ) : (
              <div className="profile-view">
                <h3 style={{ marginBottom: 20, fontSize: 18, fontWeight: 700 }}>Company Details</h3>

                <div className="profile-detail-grid">
                  {[
                    { label: 'Contact Person', value: profile.name },
                    { label: 'Company', value: profile.companyName },
                    { label: 'Phone', value: profile.contactNumber },
                    { label: 'Location', value: profile.location },
                  ].map(d => d.value && (
                    <div key={d.label} className="profile-detail-item">
                      <span className="detail-label">{d.label}</span>
                      <span className="detail-value">{d.value}</span>
                    </div>
                  ))}
                </div>

                {profile.description && (
                  <div className="profile-section" style={{ marginTop: 20 }}>
                    <h4>About the Company</h4>
                    <p>{profile.description}</p>
                  </div>
                )}

                {reviews.length > 0 && (
                  <div className="profile-section" style={{ marginTop: 20 }}>
                    <h4>Reviews from Workers ({reviews.length})</h4>
                    <div className="reviews-list">
                      {reviews.map(r => (
                        <div key={r.id} className="review-item">
                          <div className="review-header">
                            <span className="stars">{'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</span>
                            <span className="review-author">{r.reviewerName}</span>
                            <span className="review-date">{new Date(r.createdAt).toLocaleDateString()}</span>
                          </div>
                          {r.text && <p className="review-text">{r.text}</p>}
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

export default EmployerProfile;

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar';
import { getCurrentUser, getUsers, saveUsers, logout } from '../utils/profileStorage';
import './UserAccount.css';

function UserAccount() {
  const [user, setUser] = useState(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({ name: '', phone: '' });
  const [toast, setToast] = useState('');
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const u = getCurrentUser();
    if (!u) { navigate('/login'); return; }
    setUser(u);
    setFormData({ name: u.name, phone: u.phone });
  }, [navigate]);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(''), 3000);
  };

  const handleSave = (e) => {
    e.preventDefault();
    const users = getUsers();
    const updated = users.map(u =>
      u.email === user.email ? { ...u, name: formData.name, phone: formData.phone } : u
    );
    saveUsers(updated);
    const updatedUser = { ...user, name: formData.name, phone: formData.phone };
    localStorage.setItem('currentUser', JSON.stringify(updatedUser));
    setUser(updatedUser);
    setEditing(false);
    showToast('Account updated successfully!');
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleDeleteAccount = () => {
    const users = getUsers().filter(u => u.email !== user.email);
    saveUsers(users);
    logout();
    navigate('/');
  };

  const dashPath = user?.role === 'worker' ? '/worker-dashboard' : '/employer-dashboard';

  if (!user) return null;

  return (
    <div className="page-wrapper">
      <Navbar />
      {toast && <div className={`toast toast-${toast.type}`}>{toast.msg}</div>}

      <div className="page-content" style={{ maxWidth: 700 }}>
        <div className="page-header">
          <h1>Account Settings</h1>
          <p>Manage your account information and preferences.</p>
        </div>

        {/* Profile Card */}
        <div className="card card-body account-hero">
          <div className="account-avatar">{user.name.charAt(0).toUpperCase()}</div>
          <div className="account-hero-info">
            <h2>{user.name}</h2>
            <p>{user.email}</p>
            <span className={`badge ${user.role === 'worker' ? 'badge-primary' : 'badge-success'}`}>
              {user.role === 'worker' ? '👷 Worker' : '🏢 Employer'}
            </span>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => navigate(dashPath)}>
            Go to Dashboard
          </button>
        </div>

        {/* Account Details */}
        <div className="card card-body" style={{ marginTop: 20 }}>
          <div className="section-title-row" style={{ marginBottom: 20 }}>
            <h3 style={{ fontSize: 17, fontWeight: 700 }}>Personal Information</h3>
            {!editing && (
              <button className="btn btn-outline btn-sm" onClick={() => setEditing(true)}>
                ✏️ Edit
              </button>
            )}
          </div>

          {editing ? (
            <form onSubmit={handleSave}>
              <div className="form-row">
                <div className="form-group">
                  <label>Full Name</label>
                  <input className="form-control" type="text" value={formData.name}
                    onChange={e => setFormData({ ...formData, name: e.target.value })} required />
                </div>
                <div className="form-group">
                  <label>Phone Number</label>
                  <input className="form-control" type="tel" value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })} required />
                </div>
              </div>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>Cancel</button>
                <button type="submit" className="btn btn-success">Save Changes</button>
              </div>
            </form>
          ) : (
            <div className="account-info-grid">
              {[
                { label: 'Full Name', value: user.name, icon: '👤' },
                { label: 'Email Address', value: user.email, icon: '📧' },
                { label: 'Phone Number', value: user.phone, icon: '📞' },
                { label: 'Account Role', value: user.role.charAt(0).toUpperCase() + user.role.slice(1), icon: '🎭' },
                { label: 'Member Since', value: user.joinedAt ? new Date(user.joinedAt).toLocaleDateString() : 'N/A', icon: '📅' },
              ].map(item => (
                <div key={item.label} className="account-info-item">
                  <span className="aii-icon">{item.icon}</span>
                  <div>
                    <p className="aii-label">{item.label}</p>
                    <p className="aii-value">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick Links */}
        <div className="card card-body" style={{ marginTop: 20 }}>
          <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 16 }}>Quick Links</h3>
          <div className="quick-links-grid">
            {user.role === 'worker' ? (
              <>
                <QuickLink icon="👤" label="Worker Profile" onClick={() => navigate('/worker-profile')} />
                <QuickLink icon="🔍" label="Find Jobs" onClick={() => navigate('/jobs')} />
                <QuickLink icon="📋" label="My Applications" onClick={() => navigate('/my-applications')} />
                <QuickLink icon="📜" label="Job History" onClick={() => navigate('/worker-history')} />
              </>
            ) : (
              <>
                <QuickLink icon="🏢" label="Company Profile" onClick={() => navigate('/employer-profile')} />
                <QuickLink icon="➕" label="Post a Job" onClick={() => navigate('/post-job')} />
                <QuickLink icon="📋" label="Applications" onClick={() => navigate('/applications')} />
                <QuickLink icon="📜" label="Job History" onClick={() => navigate('/employer-history')} />
              </>
            )}
          </div>
        </div>

        {/* Danger Zone */}
        <div className="card card-body danger-zone" style={{ marginTop: 20 }}>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: 'var(--danger)', marginBottom: 8 }}>⚠️ Danger Zone</h3>
          <p style={{ fontSize: 14, color: 'var(--text-light)', marginBottom: 16 }}>
            These actions are irreversible. Please proceed with caution.
          </p>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button className="btn btn-danger" onClick={handleLogout}>🚪 Logout</button>
            <button className="btn btn-ghost" style={{ color: 'var(--danger)', border: '1px solid var(--danger)' }}
              onClick={() => setShowDeleteConfirm(true)}>
              🗑️ Delete Account
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirm Modal */}
      {showDeleteConfirm && (
        <div className="modal-overlay" onClick={() => setShowDeleteConfirm(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Delete Account</h3>
              <button className="modal-close" onClick={() => setShowDeleteConfirm(false)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: 15, color: 'var(--text)', lineHeight: 1.6 }}>
                Are you sure you want to delete your account? This action <strong>cannot be undone</strong> and all your data will be permanently removed.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setShowDeleteConfirm(false)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDeleteAccount}>Yes, Delete Account</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function QuickLink({ icon, label, onClick }) {
  return (
    <button className="quick-link-btn" onClick={onClick}>
      <span>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

export default UserAccount;

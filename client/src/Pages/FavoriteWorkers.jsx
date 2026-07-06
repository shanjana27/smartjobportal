import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../Components/Navbar';
import { getCurrentUser } from '../utils/profileStorage';
import { getFavoriteWorkers, toggleFavoriteWorker, updateFavoriteNote } from '../utils/api';
import './FavoriteWorkers.css';

function FavoriteWorkers() {
  const [user, setUser] = useState(null);
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [editingNote, setEditingNote] = useState(null); // { id, note }
  const navigate = useNavigate();

  useEffect(() => {
    const u = getCurrentUser();
    if (!u || u.role !== 'employer') { navigate('/login'); return; }
    setUser(u);
    loadFavorites();
  }, [navigate]);

  const loadFavorites = async () => {
    try {
      const res = await getFavoriteWorkers();
      setFavorites(res?.data || []);
    } catch {
      setFavorites([]);
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg) => { setToast(msg); setTimeout(() => setToast(''), 3000); };

  const handleRemove = async (workerId) => {
    try {
      await toggleFavoriteWorker(workerId);
      setFavorites(prev => prev.filter(f => f.worker._id !== workerId));
      showToast('Removed from favorites');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSaveNote = async () => {
    if (!editingNote) return;
    try {
      await updateFavoriteNote(editingNote.id, editingNote.note);
      setFavorites(prev => prev.map(f => f._id === editingNote.id ? { ...f, note: editingNote.note } : f));
      setEditingNote(null);
      showToast('Note saved');
    } catch (err) {
      showToast(err.message);
    }
  };

  if (!user) return null;

  return (
    <div className="page-wrapper">
      <Navbar />
      {toast && <div className="toast toast-success">{toast}</div>}

      <div className="page-content" style={{ maxWidth: 900 }}>
        <div className="page-header">
          <h1>⭐ Favorite Workers</h1>
          <p>Workers you've saved for quick re-hiring.</p>
        </div>

        {loading ? (
          <div className="empty-state"><div className="empty-icon">⏳</div><h3>Loading...</h3></div>
        ) : favorites.length === 0 ? (
          <div className="empty-state card card-body">
            <div className="empty-icon">⭐</div>
            <h3>No favorite workers yet</h3>
            <p>When viewing applications, save workers you'd like to hire again.</p>
            <button className="btn btn-primary" onClick={() => navigate('/applications')}>View Applications</button>
          </div>
        ) : (
          <div className="fav-workers-grid">
            {favorites.map(fav => (
              <div key={fav._id} className="fav-worker-card card card-body">
                <div className="fwc-header">
                  <div className="fwc-avatar">{fav.worker.name?.charAt(0)}</div>
                  <div className="fwc-info">
                    <h3>{fav.worker.name}</h3>
                    <p>{fav.worker.email}</p>
                    {fav.worker.phone && <p>📞 {fav.worker.phone}</p>}
                  </div>
                  <button className="fwc-remove-btn" onClick={() => handleRemove(fav.worker._id)} title="Remove from favorites">✕</button>
                </div>

                {fav.worker.verified && (
                  <span className="badge badge-verified" style={{ marginBottom: 8, display: 'inline-block' }}>✓ Verified</span>
                )}

                {fav.worker.skills?.length > 0 && (
                  <div className="skills-list" style={{ marginBottom: 10 }}>
                    {fav.worker.skills.slice(0, 4).map((s, i) => (
                      <span key={i} className="skill-tag">{s}</span>
                    ))}
                  </div>
                )}

                <div className="fwc-meta">
                  {fav.worker.location && <span>📍 {fav.worker.location}</span>}
                  {fav.worker.expectedWage > 0 && <span>💰 ₹{fav.worker.expectedWage}/day</span>}
                  {fav.worker.availability && (
                    <span className={`avail-dot ${fav.worker.availability === 'Available Today' ? 'green' : fav.worker.availability === 'Available Tomorrow' ? 'yellow' : 'red'}`}>
                      ● {fav.worker.availability}
                    </span>
                  )}
                </div>

                {fav.worker.portfolioImages?.length > 0 && (
                  <div className="fwc-portfolio">
                    {fav.worker.portfolioImages.slice(0, 3).map((img, i) => (
                      <img key={i} src={img.url} alt={`Portfolio ${i + 1}`} className="fwc-portfolio-img" />
                    ))}
                    {fav.worker.portfolioImages.length > 3 && (
                      <div className="fwc-portfolio-more">+{fav.worker.portfolioImages.length - 3}</div>
                    )}
                  </div>
                )}

                <div className="fwc-note-section">
                  {editingNote?.id === fav._id ? (
                    <div className="fwc-note-edit">
                      <textarea className="form-control" rows="2" placeholder="Add a private note..."
                        value={editingNote.note}
                        onChange={e => setEditingNote({ ...editingNote, note: e.target.value })} />
                      <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                        <button className="btn btn-ghost btn-sm" onClick={() => setEditingNote(null)}>Cancel</button>
                        <button className="btn btn-success btn-sm" onClick={handleSaveNote}>Save</button>
                      </div>
                    </div>
                  ) : (
                    <div className="fwc-note-display" onClick={() => setEditingNote({ id: fav._id, note: fav.note || '' })}>
                      {fav.note ? <p className="fwc-note-text">📝 {fav.note}</p> : <p className="fwc-note-placeholder">+ Add a note</p>}
                    </div>
                  )}
                </div>

                <div className="fwc-actions">
                  <button className="btn btn-outline btn-sm" onClick={() => navigate('/chat')}>💬 Message</button>
                  <button className="btn btn-primary btn-sm" onClick={() => navigate('/post-job')}>🔁 Hire Again</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default FavoriteWorkers;

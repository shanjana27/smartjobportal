import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { getCurrentUser, logout } from '../utils/profileStorage';
import { getNotifications, markNotificationsRead } from '../utils/api';
import './Navbar.css';

const NOTIF_ICONS = {
  application:  '📋',
  status_update:'🔔',
  review:       '⭐',
  job_complete: '🏁',
  verification: '✅',
  message:      '💬',
  general:      '📢',
};

function Navbar() {
  const [user, setUser]               = useState(null);
  const [showNotifs, setShowNotifs]   = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread]           = useState(0);
  const navigate  = useNavigate();
  const location  = useLocation();
  const notifRef  = useRef(null);
  const pollRef   = useRef(null);

  useEffect(() => {
    const u = getCurrentUser();
    setUser(u);
    if (u) loadNotifications(u.id);
  }, [location.pathname]);

  // Poll notifications every 10s
  useEffect(() => {
    const u = getCurrentUser();
    if (!u) return;
    pollRef.current = setInterval(() => loadNotifications(u.id), 10000);
    return () => clearInterval(pollRef.current);
  }, []);

  useEffect(() => {
    const handleClick = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setShowNotifs(false);
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const loadNotifications = async (userId) => {
    try {
      const res = await getNotifications(userId);
      const notifs = res?.data?.notifications || [];
      setNotifications(notifs);
      setUnread(res?.data?.unreadCount || 0);
    } catch {}
  };

  const handleLogout = () => {
    logout();
    localStorage.removeItem('token');
    navigate('/login');
  };

  const handleNotifClick = async () => {
    const next = !showNotifs;
    setShowNotifs(next);
    if (next && user && unread > 0) {
      try {
        await markNotificationsRead(user.id);
        setUnread(0);
        setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      } catch {}
    }
  };

  const dashPath = user?.role === 'worker' ? '/worker-dashboard' : '/employer-dashboard';

  if (!user) return null;

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <div className="navbar-brand" onClick={() => navigate(dashPath)}>
          <span className="brand-icon">⚡</span>
          <span className="brand-name">SmartHire</span>
        </div>

        <div className="navbar-links">
          {user.role === 'worker' ? (
            <>
              <NavLink to="/worker-dashboard" label="Dashboard"    icon="🏠" current={location.pathname} navigate={navigate} />
              <NavLink to="/jobs"             label="Find Jobs"    icon="🔍" current={location.pathname} navigate={navigate} />
              <NavLink to="/my-applications"  label="Applications" icon="📋" current={location.pathname} navigate={navigate} />
              <NavLink to="/saved-jobs"       label="Saved"        icon="🔖" current={location.pathname} navigate={navigate} />
              <NavLink to="/chat"             label="Messages"     icon="💬" current={location.pathname} navigate={navigate} />
              <NavLink to="/worker-profile"   label="Profile"      icon="👤" current={location.pathname} navigate={navigate} />
            </>
          ) : (
            <>
              <NavLink to="/employer-dashboard" label="Dashboard"    icon="🏠" current={location.pathname} navigate={navigate} />
              <NavLink to="/post-job"           label="Post Job"     icon="➕" current={location.pathname} navigate={navigate} />
              <NavLink to="/applications"       label="Applications" icon="📋" current={location.pathname} navigate={navigate} />
              <NavLink to="/chat"               label="Messages"     icon="💬" current={location.pathname} navigate={navigate} />
              <NavLink to="/employer-profile"   label="Profile"      icon="👤" current={location.pathname} navigate={navigate} />
            </>
          )}
        </div>

        <div className="navbar-right">
          <div className="notif-wrapper" ref={notifRef}>
            <button className="notif-btn" onClick={handleNotifClick}>
              🔔
              {unread > 0 && <span className="notif-badge">{unread > 9 ? '9+' : unread}</span>}
            </button>

            {showNotifs && (
              <div className="notif-dropdown">
                <div className="notif-header">
                  <span>Notifications</span>
                  {unread > 0 && <span className="notif-unread-label">{unread} new</span>}
                </div>
                {notifications.length === 0 ? (
                  <div className="notif-empty">No notifications yet</div>
                ) : (
                  notifications.slice(0, 10).map(n => (
                    <div key={n._id} className={`notif-item ${!n.isRead ? 'unread' : ''}`}>
                      <span className="notif-icon">{NOTIF_ICONS[n.type] || '📢'}</span>
                      <div className="notif-content">
                        <p className="notif-msg">{n.message}</p>
                        <p className="notif-time">{new Date(n.createdAt).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                      </div>
                      {!n.isRead && <span className="notif-dot-new" />}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <div className="user-menu" onClick={() => navigate('/account')}>
            <div className="user-avatar">{user.name.charAt(0).toUpperCase()}</div>
            <span className="user-name-nav">{user.name.split(' ')[0]}</span>
          </div>

          <button className="btn-logout" onClick={handleLogout}>Logout</button>
        </div>
      </div>
    </nav>
  );
}

function NavLink({ to, label, icon, current, navigate }) {
  return (
    <button
      className={`nav-link ${current === to ? 'active' : ''}`}
      onClick={() => navigate(to)}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </button>
  );
}

export default Navbar;

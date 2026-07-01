import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  MdDashboard, MdFolder, MdCheckCircle, MdPeople,
  MdNotifications, MdLogout, MdClose
} from 'react-icons/md';

const navItems = [
  { icon: <MdDashboard />, label: 'Tableau de bord', path: '/dashboard' },
  { icon: <MdFolder />, label: 'Mes projets', path: '/projects' },
  { icon: <MdCheckCircle />, label: 'Mes tâches', path: '/my-tasks' },
  { icon: <MdNotifications />, label: 'Notifications', path: '/notifications' },
];

export default function Sidebar({ open, onClose }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  const handleNav = (path) => {
    navigate(path);
    onClose?.();
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user?.fullName?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <>
      <div className={`sidebar-overlay ${open ? 'show' : ''}`} onClick={onClose} />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-icon">P</div>
          <span>ProjectHub</span>
          <button className="btn btn-ghost btn-icon" style={{ marginLeft: 'auto', display: 'none' }} onClick={onClose} id="close-sidebar">
            <MdClose />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-label">Menu</div>
          {navItems.map(item => (
            <button
              key={item.path}
              className={`nav-item ${location.pathname.startsWith(item.path) ? 'active' : ''}`}
              onClick={() => handleNav(item.path)}
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="avatar">{initials}</div>
          <div style={{ flex: 1, overflow: 'hidden' }}>
            <div style={{ fontWeight: 600, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.fullName}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{user?.email}</div>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={handleLogout} title="Déconnexion">
            <MdLogout />
          </button>
        </div>
      </aside>
    </>
  );
}
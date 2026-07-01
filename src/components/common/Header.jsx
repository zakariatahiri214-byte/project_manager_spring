import React, { useState, useEffect, useRef } from 'react';
import { MdMenu, MdNotifications, MdDoneAll } from 'react-icons/md';
import { notificationApi } from '../../services/api';
import { useNavigate } from 'react-router-dom';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function Header({ title, onMenuClick, newNotification }) {
  const [notifications, setNotifications] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const ref = useRef();
  const navigate = useNavigate();

  useEffect(() => {
    fetchNotifications();
  }, []);

  useEffect(() => {
    if (newNotification) {
      setNotifications(prev => [newNotification, ...prev]);
      setUnread(prev => prev + 1);
    }
  }, [newNotification]);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const fetchNotifications = async () => {
    try {
      const [notifRes, countRes] = await Promise.all([
        notificationApi.getAll(),
        notificationApi.getUnreadCount(),
      ]);
      setNotifications(notifRes.data);
      setUnread(countRes.data.count);
    } catch {}
  };

  const markAllRead = async () => {
    await notificationApi.markAllAsRead();
    setNotifications(n => n.map(x => ({ ...x, isRead: true })));
    setUnread(0);
  };

  const handleNotifClick = async (notif) => {
    if (!notif.isRead) {
      await notificationApi.markAsRead(notif.id);
      setNotifications(n => n.map(x => x.id === notif.id ? { ...x, isRead: true } : x));
      setUnread(prev => Math.max(0, prev - 1));
    }
    if (notif.projectId) navigate(`/projects/${notif.projectId}`);
    setOpen(false);
  };

  return (
    <header className="page-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button className="btn btn-ghost btn-icon" onClick={onMenuClick} style={{ display: 'flex' }}>
          <MdMenu size={22} />
        </button>
        <h2 style={{ fontSize: 18, fontWeight: 700 }}>{title}</h2>
      </div>

      <div ref={ref} style={{ position: 'relative' }}>
        <button className="btn btn-ghost btn-icon" style={{ position: 'relative' }} onClick={() => setOpen(o => !o)}>
          <MdNotifications size={22} />
          {unread > 0 && (
            <span style={{
              position: 'absolute', top: 4, right: 4,
              background: 'var(--danger)', color: 'white',
              borderRadius: '999px', fontSize: 10, fontWeight: 700,
              width: 16, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
              lineHeight: 1,
            }}>
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </button>

        {open && (
          <div className="notification-dropdown">
            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontWeight: 600 }}>Notifications {unread > 0 && <span style={{ color: 'var(--primary)' }}>({unread})</span>}</span>
              {unread > 0 && (
                <button className="btn btn-ghost btn-sm" onClick={markAllRead} style={{ gap: 4, fontSize: 12 }}>
                  <MdDoneAll /> Tout lire
                </button>
              )}
            </div>
            <div style={{ maxHeight: 360, overflowY: 'auto' }}>
              {notifications.length === 0 ? (
                <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 14 }}>
                  Aucune notification
                </div>
              ) : notifications.slice(0, 15).map(n => (
                <div key={n.id} className={`notif-item ${!n.isRead ? 'unread' : ''}`} onClick={() => handleNotifClick(n)}>
                  {!n.isRead && <div className="notif-dot" />}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 2 }}>{n.title}</div>
                    <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{n.message}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>
                      {n.createdAt ? formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: fr }) : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
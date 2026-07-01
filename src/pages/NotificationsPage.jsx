import React, { useState, useEffect } from 'react';
import AppLayout from '../components/common/AppLayout';
import { notificationApi } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { MdDoneAll, MdNotificationsNone } from 'react-icons/md';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';

const TYPE_ICON = {
  TASK_ASSIGNED: '📋',
  TASK_UPDATED: '✏️',
  TASK_DUE: '⏰',
  COMMENT_ADDED: '💬',
  PROJECT_INVITATION: '📩',
  PROJECT_UPDATED: '📁',
  MESSAGE_RECEIVED: '✉️',
};

export default function NotificationsPage() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchNotifications(); }, []);

  const fetchNotifications = async () => {
    try {
      const { data } = await notificationApi.getAll();
      setNotifications(data);
    } catch {}
    setLoading(false);
  };

  const handleMarkAllRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications(n => n.map(x => ({ ...x, isRead: true })));
      toast.success('Toutes les notifications marquées comme lues');
    } catch {}
  };

  const handleClick = async (notif) => {
    if (!notif.isRead) {
      await notificationApi.markAsRead(notif.id);
      setNotifications(n => n.map(x => x.id === notif.id ? { ...x, isRead: true } : x));
    }
    if (notif.projectId) navigate(`/projects/${notif.projectId}`);
  };

  const unread = notifications.filter(n => !n.isRead).length;

  return (
    <AppLayout title="Notifications">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h3 style={{ fontWeight: 700, fontSize: 18 }}>Notifications</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>
            {unread > 0 ? `${unread} non lue(s)` : 'Tout est lu'}
          </p>
        </div>
        {unread > 0 && (
          <button className="btn btn-secondary" onClick={handleMarkAllRead}>
            <MdDoneAll /> Tout marquer comme lu
          </button>
        )}
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
      ) : notifications.length === 0 ? (
        <div className="empty-state">
          <MdNotificationsNone />
          <h3>Aucune notification</h3>
          <p>Vous n'avez reçu aucune notification pour l'instant.</p>
        </div>
      ) : (
        <div className="card">
          {notifications.map((n, i) => (
            <div key={n.id}
              onClick={() => handleClick(n)}
              style={{
                padding: '16px 20px',
                display: 'flex', gap: 14, alignItems: 'flex-start',
                cursor: n.projectId ? 'pointer' : 'default',
                background: n.isRead ? '' : '#eef2ff',
                borderBottom: i < notifications.length - 1 ? '1px solid var(--border-light)' : 'none',
                transition: 'background .15s',
              }}
              onMouseEnter={e => { if (n.projectId) e.currentTarget.style.background = n.isRead ? 'var(--bg)' : '#e0e7ff'; }}
              onMouseLeave={e => { e.currentTarget.style.background = n.isRead ? '' : '#eef2ff'; }}>
              <div style={{ fontSize: 24, flexShrink: 0 }}>{TYPE_ICON[n.type] || '🔔'}</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <span style={{ fontWeight: n.isRead ? 400 : 700, fontSize: 14 }}>{n.title}</span>
                  <span style={{ fontSize: 12, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                    {n.createdAt ? formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: fr }) : ''}
                  </span>
                </div>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>{n.message}</p>
              </div>
              {!n.isRead && (
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--primary)', flexShrink: 0, marginTop: 5 }} />
              )}
            </div>
          ))}
        </div>
      )}
    </AppLayout>
  );
}
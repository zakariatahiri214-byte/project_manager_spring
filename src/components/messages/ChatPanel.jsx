import React, { useState, useEffect, useRef } from 'react';
import { projectApi } from '../../services/api';
import { subscribeToProject } from '../../services/websocket';
import { useAuth } from '../../context/AuthContext';
import { MdSend } from 'react-icons/md';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';

export default function ChatPanel({ projectId }) {
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef();

  useEffect(() => { fetchMessages(); }, [projectId]);

  useEffect(() => {
    const unsub = subscribeToProject(projectId, null, (msg) => {
      setMessages(prev => {
        if (prev.find(m => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    });
    return () => unsub?.();
  }, [projectId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchMessages = async () => {
    try {
      const { data } = await projectApi.getMessages(projectId);
      setMessages(data);
    } catch {}
    setLoading(false);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const { data } = await projectApi.sendMessage(projectId, { content: text.trim() });
      setMessages(prev => {
        if (prev.find(m => m.id === data.id)) return prev;
        return [...prev, data];
      });
      setText('');
    } catch { toast.error('Erreur envoi message'); }
    setSending(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(e); }
  };

  // Group messages by date
  const grouped = [];
  let lastDate = null;
  messages.forEach(m => {
    const d = m.sentAt ? format(new Date(m.sentAt), 'dd MMMM yyyy', { locale: fr }) : '';
    if (d !== lastDate) { grouped.push({ type: 'date', label: d }); lastDate = d; }
    grouped.push({ type: 'message', data: m });
  });

  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', height: 560 }}>
      <div style={{ padding: '14px 20px', borderBottom: '1px solid var(--border)', fontWeight: 600, fontSize: 15 }}>
        💬 Messages du projet
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {loading ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: 32 }}><div className="spinner" /></div>
        ) : messages.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', flex: 1, color: 'var(--text-muted)', gap: 8 }}>
            <div style={{ fontSize: 40 }}>💬</div>
            <p style={{ fontSize: 14 }}>Aucun message pour l'instant</p>
            <p style={{ fontSize: 13 }}>Soyez le premier à écrire !</p>
          </div>
        ) : grouped.map((item, i) => {
          if (item.type === 'date') return (
            <div key={i} style={{ textAlign: 'center', margin: '12px 0', display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
              <span style={{ fontSize: 11, color: 'var(--text-muted)', background: 'var(--surface)', padding: '2px 10px', borderRadius: 999, border: '1px solid var(--border)', whiteSpace: 'nowrap' }}>
                {item.label}
              </span>
              <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
            </div>
          );
          const m = item.data;
          const isOwn = m.sender?.id === user?.id;
          return (
            <div key={m.id} className={`chat-message ${isOwn ? 'own' : ''}`} style={{ marginBottom: 4 }}>
              {!isOwn && (
                <div className="avatar sm" style={{ flexShrink: 0, alignSelf: 'flex-end' }}>
                  {m.sender?.fullName?.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                {!isOwn && (
                  <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 3, marginLeft: 4 }}>
                    {m.sender?.fullName}
                  </div>
                )}
                <div className="chat-bubble">{m.content}</div>
                <div className={`chat-time`}>
                  {m.sentAt ? format(new Date(m.sentAt), 'HH:mm') : ''}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
 
      <form onSubmit={handleSend} className="chat-input-row">
        <input
          className="form-control"
          placeholder="Écrivez un message... (Entrée pour envoyer)"
          value={text}
          onChange={e => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          style={{ flex: 1 }}
        />
        <button type="submit" className="btn btn-primary btn-icon" disabled={sending || !text.trim()}>
          <MdSend />
        </button>
      </form>
    </div>
  );
}
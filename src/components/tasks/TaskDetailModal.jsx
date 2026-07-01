import React, { useState, useEffect, useRef } from 'react';
import { taskApi } from '../../services/api';
import { subscribeToTaskComments } from '../../services/websocket';
import { useAuth } from '../../context/AuthContext';
import TaskFormModal from './TaskFormModal';
import { MdClose, MdEdit, MdDelete, MdSend, MdCalendarToday, MdPerson, MdFlag } from 'react-icons/md';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';

const PRIORITY_COLOR = { LOW: '#10b981', MEDIUM: '#f59e0b', HIGH: '#f97316', URGENT: '#ef4444' };
const PRIORITY_LABEL = { LOW: 'Basse', MEDIUM: 'Moyenne', HIGH: 'Haute', URGENT: 'Urgent' };
const STATUS_LABEL = { TODO: 'À faire', IN_PROGRESS: 'En cours', IN_REVIEW: 'En révision', DONE: 'Terminé' };

export default function TaskDetailModal({ task, onClose, onUpdated, onDeleted }) {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const commentsEndRef = useRef(null);

  useEffect(() => { fetchComments(); }, [task.id]);

  useEffect(() => {
    const unsub = subscribeToTaskComments(task.id, (comment) => {
      setComments(prev => {
        if (prev.find(c => c.id === comment.id)) return prev;
        return [...prev, comment];
      });
    });
    return () => unsub?.();
  }, [task.id]);

  useEffect(() => {
    commentsEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [comments]);

  const fetchComments = async () => {
    try {
      const { data } = await taskApi.getComments(task.id);
      setComments(data.reverse());
    } catch {}
  };

  const handleSendComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;
    setSendingComment(true);
    try {
      const { data } = await taskApi.addComment(task.id, { content: newComment.trim() });
      setComments(prev => [...prev, data]);
      setNewComment('');
    } catch { toast.error('Erreur lors de l\'envoi'); }
    setSendingComment(false);
  };

  const handleDelete = async () => {
    if (!window.confirm('Supprimer cette tâche ?')) return;
    try {
      await taskApi.delete(task.id);
      toast.success('Tâche supprimée');
      onDeleted(task.id);
    } catch { toast.error('Erreur lors de la suppression'); }
  };

  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'DONE';

  return (
    <>
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
          <div className="modal-header">
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <span style={{
                  width: 10, height: 10, borderRadius: '50%',
                  background: PRIORITY_COLOR[task.priority], flexShrink: 0
                }} />
                <h3 className="modal-title" style={{ fontSize: 17 }}>{task.title}</h3>
              </div>
              <span className={`badge badge-${task.status?.toLowerCase()}`}>{STATUS_LABEL[task.status]}</span>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowEdit(true)} title="Modifier">
                <MdEdit />
              </button>
              <button className="btn btn-ghost btn-icon" style={{ color: 'var(--danger)' }} onClick={handleDelete} title="Supprimer">
                <MdDelete />
              </button>
              <button className="btn btn-ghost btn-icon" onClick={onClose}><MdClose /></button>
            </div>
          </div>

          <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: 24 }}>
            {/* Left: description + comments */}
            <div>
              {task.description && (
                <div style={{ marginBottom: 20 }}>
                  <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8, color: 'var(--text-secondary)' }}>Description</div>
                  <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--text)' }}>{task.description}</p>
                </div>
              )}
 
              <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 10, color: 'var(--text-secondary)' }}>
                Commentaires ({comments.length})
              </div>
 
              <div style={{ maxHeight: 260, overflowY: 'auto', marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {comments.length === 0 ? (
                  <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Aucun commentaire pour l'instant.</p>
                ) : comments.map(c => (
                  <div key={c.id} style={{ display: 'flex', gap: 10 }}>
                    <div className="avatar sm" style={{ flexShrink: 0 }}>
                      {c.author?.fullName?.charAt(0).toUpperCase()}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'baseline', marginBottom: 4 }}>
                        <span style={{ fontWeight: 600, fontSize: 13 }}>{c.author?.fullName}</span>
                        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                          {c.createdAt ? format(new Date(c.createdAt), 'dd MMM yyyy à HH:mm', { locale: fr }) : ''}
                        </span>
                      </div>
                      <div style={{ fontSize: 14, lineHeight: 1.5, background: 'var(--bg)', padding: '8px 12px', borderRadius: 8 }}>
                        {c.content}
                      </div>
                    </div>
                  </div>
                ))}
                <div ref={commentsEndRef} />
              </div>
 
              <form onSubmit={handleSendComment} style={{ display: 'flex', gap: 8 }}>
                <input
                  className="form-control"
                  placeholder="Ajouter un commentaire..."
                  value={newComment}
                  onChange={e => setNewComment(e.target.value)}
                  style={{ flex: 1 }}
                />
                <button type="submit" className="btn btn-primary btn-icon" disabled={sendingComment || !newComment.trim()}>
                  <MdSend />
                </button>
              </form>
            </div>
 
            {/* Right: metadata */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                {
                  label: 'Priorité',
                  value: (
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: PRIORITY_COLOR[task.priority] }}>
                      <MdFlag /> {PRIORITY_LABEL[task.priority]}
                    </span>
                  ),
                },
                {
                  label: 'Assigné à',
                  value: task.assignee ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="avatar sm">{task.assignee.fullName?.charAt(0).toUpperCase()}</div>
                      <span style={{ fontSize: 13 }}>{task.assignee.fullName}</span>
                    </div>
                  ) : <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Non assigné</span>,
                },
                {
                  label: 'Créé par',
                  value: (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="avatar sm">{task.createdBy?.fullName?.charAt(0).toUpperCase()}</div>
                      <span style={{ fontSize: 13 }}>{task.createdBy?.fullName}</span>
                    </div>
                  ),
                },
                {
                  label: 'Échéance',
                  value: task.dueDate ? (
                    <span style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 4, color: isOverdue ? 'var(--danger)' : 'var(--text)', fontWeight: isOverdue ? 600 : 400 }}>
                      <MdCalendarToday size={14} />
                      {format(new Date(task.dueDate), 'dd MMM yyyy', { locale: fr })}
                      {isOverdue && ' (En retard)'}
                    </span>
                  ) : <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Aucune</span>,
                },
                {
                  label: 'Créé le',
                  value: <span style={{ fontSize: 13 }}>{task.createdAt ? format(new Date(task.createdAt), 'dd MMM yyyy', { locale: fr }) : '—'}</span>,
                },
              ].map((item, i) => (
                <div key={i}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '.04em', marginBottom: 6 }}>
                    {item.label}
                  </div>
                  {item.value}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
 
      {showEdit && (
        <TaskFormModal
          projectId={task.projectId}
          task={task}
          onClose={() => setShowEdit(false)}
          onSaved={(updated) => { onUpdated(updated); setShowEdit(false); }}
        />
      )}
    </>
  );
}
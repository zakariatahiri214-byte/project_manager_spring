import React, { useState, useEffect } from 'react';
import AppLayout from '../components/common/AppLayout';
import { projectApi, taskApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import TaskDetailModal from '../components/tasks/TaskDetailModal';
import { MdFilterList } from 'react-icons/md';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const PRIORITY_COLOR = { LOW: '#10b981', MEDIUM: '#f59e0b', HIGH: '#f97316', URGENT: '#ef4444' };
const STATUS_LABEL = { TODO: 'À faire', IN_PROGRESS: 'En cours', IN_REVIEW: 'En révision', DONE: 'Terminé' };
const PRIORITY_LABEL = { LOW: 'Basse', MEDIUM: 'Moyenne', HIGH: 'Haute', URGENT: 'Urgent' };

export default function MyTasksPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState(null);
  const [filter, setFilter] = useState({ status: '', priority: '' });

  useEffect(() => { fetchMyTasks(); }, [user]);

  const fetchMyTasks = async () => {
    try {
      const { data: projects } = await projectApi.getAll();
      const allTasks = await Promise.all(projects.map(p => taskApi.getByProject(p.id).then(r => r.data)));
      const mine = allTasks.flat().filter(t => t.assignee?.id === user?.id);
      setTasks(mine);
    } catch {}
    setLoading(false);
  };

  const filtered = tasks.filter(t => {
    if (filter.status && t.status !== filter.status) return false;
    if (filter.priority && t.priority !== filter.priority) return false;
    return true;
  });

  // Sort: urgent first, then by due date
  const sorted = [...filtered].sort((a, b) => {
    const pOrder = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
    if (pOrder[a.priority] !== pOrder[b.priority]) return pOrder[a.priority] - pOrder[b.priority];
    if (a.dueDate && b.dueDate) return new Date(a.dueDate) - new Date(b.dueDate);
    return 0;
  });

  return (
    <AppLayout title="Mes tâches">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 style={{ fontWeight: 700, fontSize: 18 }}>Tâches assignées</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>{tasks.length} tâche(s) au total</p>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <MdFilterList style={{ color: 'var(--text-secondary)' }} />
          <select className="form-control" style={{ width: 140, padding: '7px 10px' }}
            value={filter.status} onChange={e => setFilter(f => ({ ...f, status: e.target.value }))}>
            <option value="">Tous les statuts</option>
            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select className="form-control" style={{ width: 140, padding: '7px 10px' }}
            value={filter.priority} onChange={e => setFilter(f => ({ ...f, priority: e.target.value }))}>
            <option value="">Toutes priorités</option>
            {Object.entries(PRIORITY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
      ) : sorted.length === 0 ? (
        <div className="empty-state">
          <div style={{ fontSize: 48 }}>✅</div>
          <h3>Aucune tâche</h3>
          <p>Vous n'avez aucune tâche assignée correspondant aux filtres sélectionnés.</p>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Tâche</th>
                  <th>Projet</th>
                  <th>Priorité</th>
                  <th>Statut</th>
                  <th>Échéance</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map(task => {
                  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'DONE';
                  return (
                    <tr key={task.id} style={{ cursor: 'pointer' }} onClick={() => setSelectedTask(task)}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <span style={{ width: 8, height: 8, borderRadius: '50%', background: PRIORITY_COLOR[task.priority], flexShrink: 0 }} />
                          <span style={{ fontWeight: 500 }}>{task.title}</span>
                        </div>
                      </td>
                      <td>
                        <button className="btn btn-ghost btn-sm" style={{ padding: '2px 8px', fontSize: 12 }}
                          onClick={e => { e.stopPropagation(); navigate(`/projects/${task.projectId}`); }}>
                          🗂 Voir projet
                        </button>
                      </td>
                      <td>
                        <span style={{ fontSize: 12, fontWeight: 600, padding: '2px 8px', borderRadius: 999, background: `${PRIORITY_COLOR[task.priority]}18`, color: PRIORITY_COLOR[task.priority] }}>
                          {PRIORITY_LABEL[task.priority]}
                        </span>
                      </td>
                      <td>
                        <span className={`badge badge-${task.status?.toLowerCase()}`}>{STATUS_LABEL[task.status]}</span>
                      </td>
                      <td style={{ color: isOverdue ? 'var(--danger)' : 'var(--text)', fontWeight: isOverdue ? 600 : 400, fontSize: 13 }}>
                        {task.dueDate ? format(new Date(task.dueDate), 'dd MMM yyyy', { locale: fr }) : '—'}
                        {isOverdue && ' ⚠️'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
 
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onUpdated={(updated) => {
            setTasks(t => t.map(x => x.id === updated.id ? updated : x));
            setSelectedTask(updated);
          }}
          onDeleted={(id) => {
            setTasks(t => t.filter(x => x.id !== id));
            setSelectedTask(null);
          }}
        />
      )}
    </AppLayout>
  );
}
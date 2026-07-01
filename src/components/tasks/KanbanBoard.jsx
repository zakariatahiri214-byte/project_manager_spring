import React, { useState, useEffect, useCallback } from 'react';
import { taskApi } from '../../services/api';
import { subscribeToProject } from '../../services/websocket';
import TaskCard from './TaskCard';
import TaskFormModal from './TaskFormModal';
import TaskDetailModal from './TaskDetailModal';
import { MdAdd } from 'react-icons/md';
import toast from 'react-hot-toast';

const COLUMNS = [
  { id: 'TODO', label: 'À faire', color: '#64748b' },
  { id: 'IN_PROGRESS', label: 'En cours', color: '#2563eb' },
  { id: 'IN_REVIEW', label: 'En révision', color: '#d97706' },
  { id: 'DONE', label: 'Terminé', color: '#16a34a' },
];

export default function KanbanBoard({ projectId }) {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formStatus, setFormStatus] = useState('TODO');
  const [selectedTask, setSelectedTask] = useState(null);
  const [dragging, setDragging] = useState(null);
  const [dragOver, setDragOver] = useState(null);

  useEffect(() => { fetchTasks(); }, [projectId]);

  useEffect(() => {
    const unsub = subscribeToProject(projectId, (updatedTask) => {
      setTasks(prev => {
        const exists = prev.find(t => t.id === updatedTask.id);
        return exists ? prev.map(t => t.id === updatedTask.id ? updatedTask : t) : [...prev, updatedTask];
      });
    });
    return () => unsub?.();
  }, [projectId]);

  const fetchTasks = async () => {
    try {
      const { data } = await taskApi.getByProject(projectId);
      setTasks(data);
    } catch { toast.error('Erreur chargement des tâches'); }
    setLoading(false);
  };

  const handleDragStart = (e, task) => {
    setDragging(task);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, colId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOver(colId);
  };

  const handleDrop = async (e, colId) => {
    e.preventDefault();
    setDragOver(null);
    if (!dragging || dragging.status === colId) { setDragging(null); return; }
    const prev = tasks;
    setTasks(t => t.map(x => x.id === dragging.id ? { ...x, status: colId } : x));
    try {
      await taskApi.update(dragging.id, { status: colId });
    } catch {
      setTasks(prev);
      toast.error('Erreur lors du changement de statut');
    }
    setDragging(null);
  };

  const tasksByStatus = useCallback((status) => tasks.filter(t => t.status === status), [tasks]);

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;

  return (
    <>
      <div className="kanban-board">
        {COLUMNS.map(col => {
          const colTasks = tasksByStatus(col.id);
          return (
            <div key={col.id}
              className="kanban-col"
              onDragOver={e => handleDragOver(e, col.id)}
              onDrop={e => handleDrop(e, col.id)}
              onDragLeave={() => setDragOver(null)}
              style={{ outline: dragOver === col.id ? `2px dashed ${col.color}` : 'none' }}>
              <div className="kanban-col-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: col.color, display: 'inline-block' }} />
                  <span className="kanban-col-title">{col.label}</span>
                  <span className="kanban-col-count">{colTasks.length}</span>
                </div>
                <button className="btn btn-ghost btn-icon"
                  style={{ padding: 4, fontSize: 18 }}
                  onClick={() => { setFormStatus(col.id); setShowForm(true); }}
                  title="Ajouter une tâche">
                  <MdAdd />
                </button>
              </div>
              <div className="kanban-col-body">
                {colTasks.map(task => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onDragStart={e => handleDragStart(e, task)}
                    onClick={() => setSelectedTask(task)}
                  />
                ))}
                {colTasks.length === 0 && (
                  <div style={{ textAlign: 'center', padding: '24px 8px', color: 'var(--text-muted)', fontSize: 13 }}>
                    Glissez des tâches ici
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
 
      {showForm && (
        <TaskFormModal
          projectId={projectId}
          initialStatus={formStatus}
          onClose={() => setShowForm(false)}
          onSaved={(task) => { setTasks(t => [...t, task]); setShowForm(false); }}
        />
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
    </>
  );
}
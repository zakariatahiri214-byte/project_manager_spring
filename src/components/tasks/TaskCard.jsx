import React from 'react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { MdCalendarToday, MdPerson } from 'react-icons/md';

const PRIORITY_COLOR = { LOW: '#10b981', MEDIUM: '#f59e0b', HIGH: '#f97316', URGENT: '#ef4444' };
const PRIORITY_LABEL = { LOW: 'Basse', MEDIUM: 'Moyenne', HIGH: 'Haute', URGENT: 'Urgent' };

export default function TaskCard({ task, onDragStart, onClick }) {
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'DONE';

  return (
    <div
      className="task-card"
      draggable
      onDragStart={onDragStart}
      onClick={onClick}
    >
      {/* Priority stripe */}
      <div style={{
        height: 3, background: PRIORITY_COLOR[task.priority] || '#94a3b8',
        borderRadius: 3, marginBottom: 10
      }} />

      <div className="task-card-title">{task.title}</div>

      {task.description && (
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 10, lineHeight: 1.4,
          overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
          {task.description}
        </p>
      )}

      <div className="task-card-meta">
        <span style={{
          fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 999,
          background: `${PRIORITY_COLOR[task.priority]}18`,
          color: PRIORITY_COLOR[task.priority]
        }}>
          {PRIORITY_LABEL[task.priority]}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {task.dueDate && (
            <span style={{
              display: 'flex', alignItems: 'center', gap: 3, fontSize: 11,
              color: isOverdue ? 'var(--danger)' : 'var(--text-muted)',
              fontWeight: isOverdue ? 600 : 400,
            }}>
              <MdCalendarToday size={12} />
              {format(new Date(task.dueDate), 'dd MMM', { locale: fr })}
            </span>
          )}
          {task.assignee && (
            <div className="avatar sm" title={task.assignee.fullName}>
              {task.assignee.fullName?.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
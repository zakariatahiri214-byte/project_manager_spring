import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import AppLayout from '../components/common/AppLayout';
import KanbanBoard from '../components/tasks/KanbanBoard';
import MembersPanel from '../components/members/MembersPanel';
import ChatPanel from '../components/messages/ChatPanel';
import ProjectFormModal from '../components/projects/ProjectFormModal';
import { projectApi } from '../services/api';
import toast from 'react-hot-toast';
import { MdArrowBack, MdEdit, MdPeople, MdViewKanban, MdChat, MdInfo } from 'react-icons/md';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

const TABS = [
  { id: 'board', label: 'Tableau', icon: <MdViewKanban /> },
  { id: 'members', label: 'Membres', icon: <MdPeople /> },
  { id: 'chat', label: 'Messages', icon: <MdChat /> },
  { id: 'info', label: 'Détails', icon: <MdInfo /> },
];

const STATUS_LABELS = { ACTIVE: 'Actif', ON_HOLD: 'En pause', COMPLETED: 'Terminé', CANCELLED: 'Annulé' };

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('board');
  const [showEdit, setShowEdit] = useState(false);

  useEffect(() => { fetchProject(); }, [id]);

  const fetchProject = async () => {
    try {
      const { data } = await projectApi.getById(id);
      setProject(data);
    } catch {
      toast.error('Projet introuvable');
      navigate('/projects');
    }
    setLoading(false);
  };

  if (loading) return (
    <AppLayout title="Chargement...">
      <div style={{ display: 'flex', justifyContent: 'center', padding: 80 }}><div className="spinner" /></div>
    </AppLayout>
  );

  if (!project) return null;

  return (
    <AppLayout title={project.name}>
      {/* Top bar */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button className="btn btn-ghost btn-icon" onClick={() => navigate('/projects')}>
            <MdArrowBack size={20} />
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{ fontWeight: 700, fontSize: 20 }}>{project.name}</h2>
              <span className={`badge badge-${project.status?.toLowerCase()}`}>{STATUS_LABELS[project.status]}</span>
            </div>
            {project.description && (
              <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>{project.description}</p>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>Progression</div>
            <div style={{ fontWeight: 700, fontSize: 18, color: 'var(--primary)' }}>{project.progress || 0}%</div>
          </div>
          <button className="btn btn-secondary" onClick={() => setShowEdit(true)}>
            <MdEdit /> Modifier
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ marginBottom: 20 }}>
        <div className="progress-bar" style={{ height: 8 }}>
          <div className="progress-fill" style={{ width: `${project.progress || 0}%` }} />
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid var(--border)', paddingBottom: 0 }}>
        {TABS.map(tab => (
          <button key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              padding: '10px 16px', border: 'none', background: 'none',
              fontWeight: activeTab === tab.id ? 600 : 400,
              color: activeTab === tab.id ? 'var(--primary)' : 'var(--text-secondary)',
              borderBottom: activeTab === tab.id ? '2px solid var(--primary)' : '2px solid transparent',
              cursor: 'pointer', fontSize: 14, transition: 'all .15s', marginBottom: -1,
            }}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>
 
      {/* Tab content */}
      {activeTab === 'board' && <KanbanBoard projectId={id} />}
      {activeTab === 'members' && <MembersPanel projectId={id} project={project} />}
      {activeTab === 'chat' && <ChatPanel projectId={id} />}
      {activeTab === 'info' && (
        <div style={{ maxWidth: 600 }}>
          <div className="card">
            <div className="card-body">
              <div style={{ display: 'grid', gap: 16 }}>
                {[
                  { label: 'Nom du projet', value: project.name },
                  { label: 'Description', value: project.description || '—' },
                  { label: 'Statut', value: STATUS_LABELS[project.status] },
                  { label: 'Propriétaire', value: project.owner?.fullName },
                  { label: 'Date de début', value: project.startDate ? format(new Date(project.startDate), 'dd MMMM yyyy', { locale: fr }) : '—' },
                  { label: 'Date de fin', value: project.endDate ? format(new Date(project.endDate), 'dd MMMM yyyy', { locale: fr }) : '—' },
                  { label: 'Créé le', value: project.createdAt ? format(new Date(project.createdAt), 'dd MMMM yyyy', { locale: fr }) : '—' },
                ].map((item, i) => (
                  <div key={i} style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: 8 }}>
                    <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-secondary)' }}>{item.label}</span>
                    <span style={{ fontSize: 14 }}>{item.value}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
 
      {showEdit && (
        <ProjectFormModal
          project={project}
          onClose={() => setShowEdit(false)}
          onSaved={(updated) => { setProject(updated); setShowEdit(false); }}
        />
      )}
    </AppLayout>
  );
}
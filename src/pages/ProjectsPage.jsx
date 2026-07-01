import React, { useState, useEffect } from 'react';
import AppLayout from '../components/common/AppLayout';
import { projectApi } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { MdAdd, MdMoreVert, MdDelete, MdEdit, MdFolder } from 'react-icons/md';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';
import ProjectFormModal from '../components/projects/ProjectFormModal';

export default function ProjectsPage() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editProject, setEditProject] = useState(null);
  const [menuOpen, setMenuOpen] = useState(null);

  useEffect(() => { fetchProjects(); }, []);

  const fetchProjects = async () => {
    try {
      const { data } = await projectApi.getAll();
      setProjects(data);
    } catch { toast.error('Erreur lors du chargement des projets'); }
    setLoading(false);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Supprimer ce projet ?')) return;
    try {
      await projectApi.delete(id);
      setProjects(p => p.filter(x => x.id !== id));
      toast.success('Projet supprimé');
    } catch { toast.error('Erreur lors de la suppression'); }
    setMenuOpen(null);
  };

  const statusLabel = { ACTIVE: 'Actif', ON_HOLD: 'En pause', COMPLETED: 'Terminé', CANCELLED: 'Annulé' };

  return (
    <AppLayout title="Mes projets">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h3 style={{ fontWeight: 700, fontSize: 18 }}>Tous les projets</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: 13, marginTop: 2 }}>{projects.length} projet(s)</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditProject(null); setShowForm(true); }}>
          <MdAdd /> Nouveau projet
        </button>
      </div>

      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>
      ) : projects.length === 0 ? (
        <div className="empty-state">
          <MdFolder />
          <h3>Aucun projet</h3>
          <p>Créez votre premier projet pour commencer</p>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowForm(true)}>
            <MdAdd /> Créer un projet
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {projects.map(p => (
            <div key={p.id} className="card" style={{ cursor: 'pointer', transition: 'box-shadow .2s, transform .2s' }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow = 'var(--shadow-md)'; e.currentTarget.style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = ''; e.currentTarget.style.transform = ''; }}>
              <div className="card-header" onClick={() => navigate(`/projects/${p.id}`)}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 8, background: 'var(--primary-light)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: 18 }}>📁</div>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: 15, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>par {p.owner?.fullName}</div>
                  </div>
                </div>
                <div className="dropdown" onClick={e => e.stopPropagation()}>
                  <button className="btn btn-ghost btn-icon" onClick={() => setMenuOpen(menuOpen === p.id ? null : p.id)}>
                    <MdMoreVert />
                  </button>
                  {menuOpen === p.id && (
                    <>
                      <div className="overlay-close" onClick={() => setMenuOpen(null)} />
                      <div className="dropdown-menu">
                        <button className="dropdown-item" onClick={() => { setEditProject(p); setShowForm(true); setMenuOpen(null); }}>
                          <MdEdit /> Modifier
                        </button>
                        <button className="dropdown-item danger" onClick={() => handleDelete(p.id)}>
                          <MdDelete /> Supprimer
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
              <div className="card-body" onClick={() => navigate(`/projects/${p.id}`)}>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 14, minHeight: 36, lineHeight: 1.5 }}>
                  {p.description || 'Aucune description'}
                </p>
                <div style={{ marginBottom: 12 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-secondary)', marginBottom: 4 }}>
                    <span>Progression</span><span style={{ fontWeight: 600 }}>{p.progress || 0}%</span>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${p.progress || 0}%` }} />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className={`badge badge-${p.status?.toLowerCase()}`}>{statusLabel[p.status] || p.status}</span>
                  {p.endDate && (
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                      📅 {format(new Date(p.endDate), 'dd MMM yyyy', { locale: fr })}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
 
      {showForm && (
        <ProjectFormModal
          project={editProject}
          onClose={() => setShowForm(false)}
          onSaved={(saved) => {
            if (editProject) setProjects(p => p.map(x => x.id === saved.id ? saved : x));
            else setProjects(p => [saved, ...p]);
            setShowForm(false);
          }}
        />
      )}
    </AppLayout>
  );
}
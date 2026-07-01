import React, { useState } from 'react';
import { projectApi } from '../../services/api';
import toast from 'react-hot-toast';
import { MdClose } from 'react-icons/md';

const STATUSES = ['ACTIVE', 'ON_HOLD', 'COMPLETED', 'CANCELLED'];
const STATUS_LABELS = { ACTIVE: 'Actif', ON_HOLD: 'En pause', COMPLETED: 'Terminé', CANCELLED: 'Annulé' };

export default function ProjectFormModal({ project, onClose, onSaved }) {
  const isEdit = !!project;
  const [form, setForm] = useState({
    name: project?.name || '',
    description: project?.description || '',
    status: project?.status || 'ACTIVE',
    startDate: project?.startDate || '',
    endDate: project?.endDate || '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) { toast.error('Le nom est requis'); return; }
    setLoading(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        startDate: form.startDate || null,
        endDate: form.endDate || null,
        ...(isEdit && { status: form.status }),
      };
      const { data } = isEdit
        ? await projectApi.update(project.id, payload)
        : await projectApi.create(payload);
      toast.success(isEdit ? 'Projet mis à jour' : 'Projet créé');
      onSaved(data);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">{isEdit ? 'Modifier le projet' : 'Nouveau projet'}</h3>
          <button className="btn btn-ghost btn-icon" onClick={onClose}><MdClose /></button>
        </div>
        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            <div className="form-group">
              <label className="form-label">Nom du projet *</label>
              <input className="form-control" placeholder="Ex: Refonte site web" value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea className="form-control" rows={3} placeholder="Décrivez le projet..." value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            {isEdit && (
              <div className="form-group">
                <label className="form-label">Statut</label>
                <select className="form-control" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                  {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
                </select>
              </div>
            )}
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Date de début</label>
                <input type="date" className="form-control" value={form.startDate}
                  onChange={e => setForm({ ...form, startDate: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Date de fin</label>
                <input type="date" className="form-control" value={form.endDate}
                  onChange={e => setForm({ ...form, endDate: e.target.value })} />
              </div>
            </div>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Annuler</button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? 'Enregistrement...' : isEdit ? 'Mettre à jour' : 'Créer le projet'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
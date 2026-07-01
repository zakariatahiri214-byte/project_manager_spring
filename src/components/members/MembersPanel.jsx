import React, { useState, useEffect } from 'react';
import { projectApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { MdPersonAdd, MdDelete, MdEdit } from 'react-icons/md';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import toast from 'react-hot-toast';

const ROLES = ['OWNER', 'ADMIN', 'MEMBER', 'VIEWER'];
const ROLE_LABELS = { OWNER: 'Propriétaire', ADMIN: 'Admin', MEMBER: 'Membre', VIEWER: 'Lecteur' };

export default function MembersPanel({ projectId, project }) {
  const { user } = useAuth();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ userId: '', role: 'MEMBER' });
  const [addLoading, setAddLoading] = useState(false);
  const [editMember, setEditMember] = useState(null);
  const [editRole, setEditRole] = useState('');

  useEffect(() => { fetchMembers(); }, [projectId]);

  const fetchMembers = async () => {
    try {
      const { data } = await projectApi.getMembers(projectId);
      setMembers(data);
    } catch {}
    setLoading(false);
  };

  const myRole = members.find(m => m.user?.id === user?.id)?.role;
  const canManage = myRole === 'OWNER' || myRole === 'ADMIN';

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!addForm.userId.trim()) { toast.error('Entrez un ID utilisateur'); return; }
    setAddLoading(true);
    try {
      const { data } = await projectApi.addMember(projectId, {
        userId: parseInt(addForm.userId),
        role: addForm.role,
      });
      setMembers(m => [...m, data]);
      setAddForm({ userId: '', role: 'MEMBER' });
      setShowAdd(false);
      toast.success('Membre ajouté');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Erreur lors de l\'ajout');
    }
    setAddLoading(false);
  };

  const handleRemove = async (memberId) => {
    if (!window.confirm('Retirer ce membre ?')) return;
    try {
      await projectApi.removeMember(projectId, memberId);
      setMembers(m => m.filter(x => x.user?.id !== memberId));
      toast.success('Membre retiré');
    } catch { toast.error('Erreur'); }
  };

  const handleUpdateRole = async (memberId) => {
    try {
      const { data } = await projectApi.updateMemberRole(projectId, memberId, { role: editRole });
      setMembers(m => m.map(x => x.user?.id === memberId ? { ...x, role: data.role } : x));
      setEditMember(null);
      toast.success('Rôle mis à jour');
    } catch { toast.error('Erreur'); }
  };

  if (loading) return <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}><div className="spinner" /></div>;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h3 style={{ fontWeight: 600 }}>{members.length} membre(s)</h3>
        {canManage && (
          <button className="btn btn-primary" onClick={() => setShowAdd(!showAdd)}>
            <MdPersonAdd /> Ajouter un membre
          </button>
        )}
      </div>

      {showAdd && (
        <div className="card" style={{ marginBottom: 20 }}>
          <div className="card-body">
            <form onSubmit={handleAdd}>
              <div className="grid-2">
                <div className="form-group mb-0">
                  <label className="form-label">ID de l'utilisateur</label>
                  <input className="form-control" placeholder="Ex: 42" value={addForm.userId}
                    onChange={e => setAddForm({ ...addForm, userId: e.target.value })} />
                </div>
                <div className="form-group mb-0">
                  <label className="form-label">Rôle</label>
                  <select className="form-control" value={addForm.role} onChange={e => setAddForm({ ...addForm, role: e.target.value })}>
                    {['ADMIN', 'MEMBER', 'VIEWER'].map(r => (
                      <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
                <button type="submit" className="btn btn-primary btn-sm" disabled={addLoading}>
                  {addLoading ? 'Ajout...' : 'Ajouter'}
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowAdd(false)}>Annuler</button>
              </div>
            </form>
          </div>
        </div>
      )}
 
      <div className="card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Membre</th>
                <th>Email</th>
                <th>Rôle</th>
                <th>Rejoint le</th>
                {canManage && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {members.map(m => (
                <tr key={m.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="avatar sm">{m.user?.fullName?.charAt(0).toUpperCase()}</div>
                      <span style={{ fontWeight: 500 }}>{m.user?.fullName}</span>
                      {m.user?.id === user?.id && (
                        <span style={{ fontSize: 11, color: 'var(--primary)', background: 'var(--primary-light)', padding: '1px 6px', borderRadius: 999 }}>Vous</span>
                      )}
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{m.user?.email}</td>
                  <td>
                    {editMember === m.user?.id ? (
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <select className="form-control" style={{ padding: '4px 8px', height: 32 }} value={editRole}
                          onChange={e => setEditRole(e.target.value)}>
                          {['ADMIN', 'MEMBER', 'VIEWER'].map(r => (
                            <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                          ))}
                        </select>
                        <button className="btn btn-primary btn-sm" onClick={() => handleUpdateRole(m.user?.id)}>✓</button>
                        <button className="btn btn-secondary btn-sm" onClick={() => setEditMember(null)}>✕</button>
                      </div>
                    ) : (
                      <span className={`badge badge-${m.role?.toLowerCase()}`}>{ROLE_LABELS[m.role]}</span>
                    )}
                  </td>
                  <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>
                    {m.joinedAt ? format(new Date(m.joinedAt), 'dd MMM yyyy', { locale: fr }) : '—'}
                  </td>
                  {canManage && (
                    <td>
                      {m.role !== 'OWNER' && (
                        <div style={{ display: 'flex', gap: 4 }}>
                          <button className="btn btn-ghost btn-icon" style={{ padding: 4, fontSize: 16 }}
                            title="Modifier le rôle"
                            onClick={() => { setEditMember(m.user?.id); setEditRole(m.role); }}>
                            <MdEdit />
                          </button>
                          <button className="btn btn-ghost btn-icon" style={{ padding: 4, fontSize: 16, color: 'var(--danger)' }}
                            title="Retirer"
                            onClick={() => handleRemove(m.user?.id)}>
                            <MdDelete />
                          </button>
                        </div>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
import React, { useState } from 'react';
import { ShieldCheck, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge } from '../../components/ui/Badge';
import { dataService } from '../../services/dataService';

export const ProfilePage: React.FC = () => {
  const { currentUser, snapshot, refresh, notify } = useApp();
  const [fullName, setFullName] = useState(currentUser?.full_name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [documentId, setDocumentId] = useState(currentUser?.document_id || '');
  const [universityId, setUniversityId] = useState(currentUser?.university_id || '');
  const [career, setCareer] = useState(currentUser?.career || '');
  const [saving, setSaving] = useState(false);

  if (!currentUser || !snapshot) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await dataService.updateProfile(currentUser.id, {
        full_name: fullName.trim(),
        phone: phone.trim(),
        document_id: documentId.trim(),
        university_id: universityId || null,
        career: career.trim(),
      });
      await refresh();
      notify('Perfil actualizado correctamente.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error guardando perfil.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#123C68] text-xl font-extrabold text-white">
            <User className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#123C68]">{currentUser.full_name}</h1>
            <p className="text-xs text-slate-500">{currentUser.email}</p>
            <div className="mt-1 flex gap-2">
              <Badge tone="blue" className="capitalize">
                {currentUser.role === 'student'
                  ? 'Estudiante'
                  : currentUser.role === 'owner'
                  ? 'Propietario'
                  : 'Administrador'}
              </Badge>
              {currentUser.is_verified && (
                <Badge tone="green">
                  <ShieldCheck className="h-3 w-3" /> Verificado
                </Badge>
              )}
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="mt-6 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600">Nombre completo</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Teléfono</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Documento de identidad (protegido)</label>
            <input
              type="text"
              value={documentId}
              onChange={(e) => setDocumentId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          {currentUser.role === 'student' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-slate-600">Universidad</label>
                <select
                  value={universityId}
                  onChange={(e) => setUniversityId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="">Seleccionar...</option>
                  {snapshot.universities.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600">Carrera / Programa</label>
                <input
                  type="text"
                  value={career}
                  onChange={(e) => setCareer(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#123C68] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#2875B9]"
          >
            {saving ? 'Guardando...' : 'Actualizar perfil'}
          </button>
        </form>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import {
  Ban,
  Building2,
  CheckCircle2,
  Megaphone,
  Plus,
  Settings,
  ShieldCheck,
  Star,
  XCircle,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../../context/AppContext';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { dataService } from '../../services/dataService';
import type { Profile, ReportStatus } from '../../types/domain';
import {
  formatCurrency,
  formatDateTime,
  INCIDENT_CATEGORY_LABELS,
  INCIDENT_STATUS_LABELS,
  REQUEST_STATUS_LABELS,
  ROOM_STATUS_LABELS,
} from '../../utils/formatters';

export const AdminUsersPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [roleFilter, setRoleFilter] = useState<'all' | 'student' | 'owner' | 'admin'>('all');
  const [suspendTarget, setSuspendTarget] = useState<Profile | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [busy, setBusy] = useState(false);

  if (!snapshot || !currentUser) return null;

  const users = snapshot.profiles.filter((p) => roleFilter === 'all' || p.role === roleFilter);

  const toggleVerify = async (u: Profile) => {
    await dataService.adminVerifyOwner(currentUser.id, u.id, !u.is_verified);
    await refresh();
    notify(!u.is_verified ? 'Propietario verificado.' : 'Verificación retirada.', 'success');
  };

  const handleSuspendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!suspendTarget) return;
    setBusy(true);
    try {
      await dataService.adminSuspendUser(currentUser.id, suspendTarget.id, true, suspendReason);
      await refresh();
      setSuspendTarget(null);
      setSuspendReason('');
      notify('Cuenta suspendida con justificación registrada.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error suspendiendo cuenta.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleReactivate = async (u: Profile) => {
    await dataService.adminSuspendUser(currentUser.id, u.id, false, 'Reactivación administrativa');
    await refresh();
    notify('Cuenta reactivada.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#123C68]">Gestión de Usuarios, Estudiantes y Propietarios</h1>
          <p className="text-xs text-slate-500">Verifica propietarios y administra suspensiones justificadas con auditoría</p>
        </div>
        <div className="flex gap-1.5 rounded-xl border border-slate-200 bg-white p-1">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'student', label: 'Estudiantes' },
            { id: 'owner', label: 'Propietarios' },
            { id: 'admin', label: 'Admins' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setRoleFilter(tab.id as typeof roleFilter)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                roleFilter === tab.id ? 'bg-[#123C68] text-white' : 'text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F7FA] text-slate-500">
              <tr>
                <th className="px-4 py-3 font-bold">Nombre / Correo</th>
                <th className="px-4 py-3 font-bold">Rol</th>
                <th className="px-4 py-3 font-bold">Teléfono</th>
                <th className="px-4 py-3 font-bold">Verificación</th>
                <th className="px-4 py-3 font-bold">Estado</th>
                <th className="px-4 py-3 font-bold">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold text-[#123C68]">{u.full_name}</p>
                    <p className="text-[11px] text-slate-400">{u.email}</p>
                  </td>
                  <td className="px-4 py-3 capitalize font-semibold">{u.role}</td>
                  <td className="px-4 py-3 text-slate-600">{u.phone || '—'}</td>
                  <td className="px-4 py-3">
                    <Badge tone={u.is_verified ? 'green' : 'orange'}>
                      {u.is_verified ? 'Verificado' : 'Sin verificar'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge tone={u.is_suspended ? 'red' : 'green'}>
                      {u.is_suspended ? 'Suspendida' : 'Activa'}
                    </Badge>
                    {u.is_suspended && u.suspension_reason && (
                      <p className="mt-0.5 text-[10px] text-red-600">{u.suspension_reason}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1.5">
                      {u.role === 'owner' && (
                        <button
                          type="button"
                          onClick={() => toggleVerify(u)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2F8] px-2.5 py-1 font-bold text-[#123C68]"
                        >
                          <ShieldCheck className="h-3 w-3" /> {u.is_verified ? 'Quitar verif.' : 'Verificar'}
                        </button>
                      )}
                      {u.role !== 'admin' &&
                        (u.is_suspended ? (
                          <button
                            type="button"
                            onClick={() => handleReactivate(u)}
                            className="rounded-lg bg-emerald-600 px-2.5 py-1 font-bold text-white"
                          >
                            Reactivar
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setSuspendTarget(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1 font-bold text-red-600 hover:bg-red-50"
                          >
                            <Ban className="h-3 w-3" /> Suspender
                          </button>
                        ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal
        open={Boolean(suspendTarget)}
        onClose={() => setSuspendTarget(null)}
        title={`Suspender cuenta: ${suspendTarget?.full_name || ''}`}
        subtitle="Toda suspensión requiere una justificación documentada en auditoría"
      >
        <form onSubmit={handleSuspendSubmit} className="space-y-3">
          <textarea
            required
            rows={3}
            value={suspendReason}
            onChange={(e) => setSuspendReason(e.target.value)}
            placeholder="Motivo justificado de la suspensión..."
            className="w-full rounded-xl border border-slate-200 p-3 text-sm"
          />
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white">
            Confirmar suspensión
          </button>
        </form>
      </Modal>
    </div>
  );
};

export const AdminResidencesPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  if (!snapshot || !currentUser) return null;

  const handleApprove = async (id: string, featured = false) => {
    await dataService.adminReviewResidence(currentUser.id, id, 'approved', '', featured);
    await refresh();
    notify('Residencia aprobada y publicada.', 'success');
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectId) return;
    await dataService.adminReviewResidence(currentUser.id, rejectId, 'rejected', rejectReason, false);
    await refresh();
    setRejectId(null);
    setRejectReason('');
    notify('Residencia rechazada con observaciones.', 'info');
  };

  const toggleFeatured = async (id: string, currentFeatured: boolean) => {
    await dataService.adminReviewResidence(currentUser.id, id, 'approved', '', !currentFeatured);
    await refresh();
    notify('Estado destacado actualizado.', 'info');
  };

  const toggleActive = async (id: string, isActive: boolean) => {
    await dataService.adminToggleResidenceActive(currentUser.id, id, !isActive);
    await refresh();
    notify('Visibilidad de publicación actualizada.', 'info');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#123C68]">Residencias y Publicaciones</h1>
        <p className="text-xs text-slate-500">Verifica residencias nuevas antes de publicarse, destaca o desactiva publicaciones</p>
      </div>

      <div className="space-y-3">
        {snapshot.residences.map((res) => {
          const owner = snapshot.profiles.find((p) => p.id === res.owner_id);
          return (
            <div key={res.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Building2 className="h-4 w-4 text-[#2875B9]" />
                    <h2 className="text-base font-bold text-[#123C68]">{res.name}</h2>
                    <Badge tone={toneFromStatus(res.approval_status)}>
                      {res.approval_status === 'approved'
                        ? 'Aprobada'
                        : res.approval_status === 'pending'
                        ? 'Pendiente aprobación'
                        : 'Rechazada'}
                    </Badge>
                    <Badge tone={res.is_active ? 'green' : 'slate'}>
                      {res.is_active ? 'Activa' : 'Inactiva'}
                    </Badge>
                    {res.is_featured && <Badge tone="blue">Destacada</Badge>}
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Propietario: <strong>{owner?.full_name}</strong> • {res.address} •{' '}
                    {formatCurrency(res.base_price, snapshot.app_settings)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {res.approval_status !== 'approved' && (
                    <button
                      type="button"
                      onClick={() => handleApprove(res.id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Aprobar
                    </button>
                  )}
                  {res.approval_status !== 'rejected' && (
                    <button
                      type="button"
                      onClick={() => setRejectId(res.id)}
                      className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Rechazar
                    </button>
                  )}
                  {res.approval_status === 'approved' && (
                    <button
                      type="button"
                      onClick={() => toggleFeatured(res.id, res.is_featured)}
                      className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800"
                    >
                      <Star className="h-3.5 w-3.5" /> {res.is_featured ? 'Quitar destacado' : 'Destacar'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => toggleActive(res.id, res.is_active)}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700"
                  >
                    {res.is_active ? 'Desactivar' : 'Activar'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={Boolean(rejectId)} onClose={() => setRejectId(null)} title="Rechazar residencia">
        <form onSubmit={handleReject} className="space-y-3">
          <textarea
            required
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Indica qué debe corregir el propietario..."
            className="w-full rounded-xl border border-slate-200 p-3 text-sm"
          />
          <button type="submit" className="w-full rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white">
            Confirmar rechazo
          </button>
        </form>
      </Modal>
    </div>
  );
};

export const AdminRoomsPage: React.FC = () => {
  const { snapshot } = useApp();
  if (!snapshot) return null;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-[#123C68]">Supervisión Global de Habitaciones</h1>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F7FA] text-slate-500">
              <tr>
                <th className="px-4 py-3 font-bold">Habitación</th>
                <th className="px-4 py-3 font-bold">Residencia</th>
                <th className="px-4 py-3 font-bold">Tipo</th>
                <th className="px-4 py-3 font-bold">Precio</th>
                <th className="px-4 py-3 font-bold">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {snapshot.rooms.map((rm) => {
                const res = snapshot.residences.find((r) => r.id === rm.residence_id);
                return (
                  <tr key={rm.id}>
                    <td className="px-4 py-3 font-bold text-[#123C68]">#{rm.code} — {rm.name}</td>
                    <td className="px-4 py-3 text-slate-600">{res?.name}</td>
                    <td className="px-4 py-3 capitalize">{rm.room_type}</td>
                    <td className="px-4 py-3 font-bold text-[#2875B9]">{formatCurrency(rm.price, snapshot.app_settings)}</td>
                    <td className="px-4 py-3"><Badge tone={toneFromStatus(rm.status)}>{ROOM_STATUS_LABELS[rm.status]}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const AdminRequestsPage: React.FC = () => {
  const { snapshot } = useApp();
  if (!snapshot) return null;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-[#123C68]">Supervisión de Solicitudes</h1>
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F7FA] text-slate-500">
              <tr>
                <th className="px-4 py-3 font-bold">Estudiante</th>
                <th className="px-4 py-3 font-bold">Residencia / Habitación</th>
                <th className="px-4 py-3 font-bold">Fecha</th>
                <th className="px-4 py-3 font-bold">Estado</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {snapshot.rental_requests.map((rq) => {
                const st = snapshot.profiles.find((p) => p.id === rq.student_id);
                const res = snapshot.residences.find((r) => r.id === rq.residence_id);
                const rm = snapshot.rooms.find((r) => r.id === rq.room_id);
                return (
                  <tr key={rq.id}>
                    <td className="px-4 py-3 font-bold text-[#123C68]">{st?.full_name}</td>
                    <td className="px-4 py-3">{res?.name} (#{rm?.code})</td>
                    <td className="px-4 py-3 text-slate-500">{formatDateTime(rq.created_at)}</td>
                    <td className="px-4 py-3"><Badge tone={toneFromStatus(rq.status)}>{REQUEST_STATUS_LABELS[rq.status]}</Badge></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export const AdminIncidentsPage: React.FC = () => {
  const { snapshot } = useApp();
  if (!snapshot) return null;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-[#123C68]">Incidencias Generales de la Plataforma</h1>
      <div className="space-y-3">
        {snapshot.incidents.map((inc) => {
          const res = snapshot.residences.find((r) => r.id === inc.residence_id);
          const st = snapshot.profiles.find((p) => p.id === inc.student_id);
          return (
            <div key={inc.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#2875B9]">{inc.code}</span>
                  <span className="font-bold text-[#123C68]">{INCIDENT_CATEGORY_LABELS[inc.category]}</span>
                  <Badge tone={toneFromStatus(inc.status)}>{INCIDENT_STATUS_LABELS[inc.status]}</Badge>
                </div>
                <span className="text-slate-400">{formatDateTime(inc.created_at)}</span>
              </div>
              <p className="mt-1 text-slate-600">
                Residencia: <strong>{res?.name}</strong> • Reporta: {st?.full_name}
              </p>
              <p className="mt-1 text-slate-700">{inc.description}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AdminReportsPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  if (!snapshot || !currentUser) return null;

  const handleResolve = async (id: string, status: ReportStatus) => {
    await dataService.adminResolveReport(currentUser.id, id, status, notesById[id] || 'Revisado por administración.');
    await refresh();
    notify('Denuncia actualizada.', 'success');
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold text-[#123C68]">Revisión de Denuncias</h1>
      <div className="space-y-3">
        {snapshot.platform_reports.map((rep) => {
          const reporter = snapshot.profiles.find((p) => p.id === rep.reporter_id);
          return (
            <div key={rep.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-[#123C68]">{rep.reason}</p>
                  <p className="text-slate-500">
                    Reportado por: {reporter?.full_name || rep.reporter_id} • {formatDateTime(rep.created_at)}
                  </p>
                </div>
                <Badge tone={toneFromStatus(rep.status)} className="capitalize">
                  {rep.status.replace('_', ' ')}
                </Badge>
              </div>
              <p className="mt-2 rounded-xl bg-[#F4F7FA] p-3 text-slate-700">{rep.description}</p>

              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={notesById[rep.id] ?? rep.admin_notes}
                  onChange={(e) => setNotesById((p) => ({ ...p, [rep.id]: e.target.value }))}
                  placeholder="Nota administrativa de resolución..."
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={() => handleResolve(rep.id, 'resuelta')}
                  className="rounded-xl bg-emerald-600 px-3 py-2 font-bold text-white"
                >
                  Marcar resuelta
                </button>
                <button
                  type="button"
                  onClick={() => handleResolve(rep.id, 'desestimada')}
                  className="rounded-xl border border-slate-200 px-3 py-2 font-bold text-slate-600"
                >
                  Desestimar
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const AdminStatsPage: React.FC = () => {
  const { snapshot } = useApp();
  if (!snapshot) return null;

  const byPolicy = [
    { name: 'Mixta', Cantidad: snapshot.residences.filter((r) => r.gender_policy === 'mixta').length },
    { name: 'Femenina', Cantidad: snapshot.residences.filter((r) => r.gender_policy === 'femenina').length },
    { name: 'Masculina', Cantidad: snapshot.residences.filter((r) => r.gender_policy === 'masculina').length },
  ];

  const byRoomStatus = [
    { name: 'Disponibles', Cantidad: snapshot.rooms.filter((r) => r.status === 'disponible').length },
    { name: 'Ocupadas', Cantidad: snapshot.rooms.filter((r) => r.status === 'ocupada').length },
    { name: 'Reservadas', Cantidad: snapshot.rooms.filter((r) => r.status === 'reservada').length },
    { name: 'Mantenimiento', Cantidad: snapshot.rooms.filter((r) => r.status === 'mantenimiento').length },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#123C68]">Estadísticas Generales</h1>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="text-sm font-extrabold text-[#123C68]">Residencias por política</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byPolicy}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="Cantidad" fill="#123C68" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="text-sm font-extrabold text-[#123C68]">Estado global de habitaciones</h2>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byRoomStatus}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="Cantidad" fill="#2875B9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminAnnouncementsPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [targetRole, setTargetRole] = useState<'all' | 'student' | 'owner'>('all');

  const [uniName, setUniName] = useState('');
  const [uniShort, setUniShort] = useState('');
  const [uniAddress, setUniAddress] = useState('');
  const [uniLat, setUniLat] = useState('4.6400');
  const [uniLng, setUniLng] = useState('-74.0800');

  if (!snapshot || !currentUser) return null;

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    await dataService.adminSaveAnnouncement(currentUser.id, { title, content, targetRole });
    await refresh();
    setTitle('');
    setContent('');
    notify('Anuncio publicado.', 'success');
  };

  const handleAddUni = async (e: React.FormEvent) => {
    e.preventDefault();
    await dataService.adminSaveUniversity({
      name: uniName,
      shortName: uniShort,
      city: snapshot.app_settings.city_name,
      address: uniAddress,
      latitude: Number(uniLat),
      longitude: Number(uniLng),
    });
    await refresh();
    setUniName('');
    setUniShort('');
    setUniAddress('');
    notify('Universidad agregada al catálogo.', 'success');
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-[#123C68]">Anuncios y Universidades</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#123C68]">
            <Megaphone className="h-4 w-4 text-[#2875B9]" /> Publicar anuncio global
          </h2>
          <form onSubmit={handleCreateAnnouncement} className="mt-3 space-y-3">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Título del anuncio"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value as 'all' | 'student' | 'owner')}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="all">Para toda la plataforma</option>
              <option value="student">Solo estudiantes</option>
              <option value="owner">Solo propietarios</option>
            </select>
            <textarea
              required
              rows={2}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Mensaje del anuncio..."
              className="w-full rounded-xl border border-slate-200 p-2.5 text-sm"
            />
            <button type="submit" className="rounded-xl bg-[#123C68] px-4 py-2 text-xs font-bold text-white">
              Publicar anuncio
            </button>
          </form>

          <div className="mt-4 space-y-2">
            {snapshot.announcements.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-xl bg-[#F4F7FA] p-3 text-xs">
                <div>
                  <p className="font-bold text-[#123C68]">{a.title}</p>
                  <p className="text-slate-600">{a.content}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await dataService.adminToggleAnnouncement(a.id, !a.is_active);
                    await refresh();
                  }}
                  className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-bold"
                >
                  {a.is_active ? 'Desactivar' : 'Activar'}
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
          <h2 className="flex items-center gap-2 text-base font-extrabold text-[#123C68]">
            <Plus className="h-4 w-4 text-[#2875B9]" /> Catálogo de Universidades
          </h2>
          <form onSubmit={handleAddUni} className="mt-3 space-y-2.5">
            <div className="grid gap-2 sm:grid-cols-3">
              <input
                type="text"
                required
                value={uniName}
                onChange={(e) => setUniName(e.target.value)}
                placeholder="Nombre universidad"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs sm:col-span-2"
              />
              <input
                type="text"
                required
                value={uniShort}
                onChange={(e) => setUniShort(e.target.value)}
                placeholder="Siglas (ej. UNV)"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <input
              type="text"
              required
              value={uniAddress}
              onChange={(e) => setUniAddress(e.target.value)}
              placeholder="Dirección del campus"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.000001"
                required
                value={uniLat}
                onChange={(e) => setUniLat(e.target.value)}
                placeholder="Latitud"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
              <input
                type="number"
                step="0.000001"
                required
                value={uniLng}
                onChange={(e) => setUniLng(e.target.value)}
                placeholder="Longitud"
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <button type="submit" className="rounded-xl bg-[#2875B9] px-4 py-2 text-xs font-bold text-white">
              Agregar universidad
            </button>
          </form>

          <div className="mt-4 space-y-2">
            {snapshot.universities.map((u) => (
              <div key={u.id} className="rounded-xl bg-[#F4F7FA] p-2.5 text-xs">
                <span className="font-bold text-[#123C68]">{u.short_name}</span> — {u.name}
                <p className="text-[11px] text-slate-500">{u.address}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export const AdminSettingsPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [currencyCode, setCurrencyCode] = useState(snapshot?.app_settings.currency_code || 'USD');
  const [currencySymbol, setCurrencySymbol] = useState(snapshot?.app_settings.currency_symbol || '$');
  const [cityName, setCityName] = useState(snapshot?.app_settings.city_name || 'Ciudad Universitaria');
  const [categories, setCategories] = useState(
    (snapshot?.app_settings.accommodation_categories || []).join(', ')
  );

  if (!snapshot || !currentUser) return null;

  const PRESETS = [
    { code: 'USD', symbol: '$', label: 'Dólar estadounidense (USD $)' },
    { code: 'COP', symbol: '$', label: 'Peso colombiano (COP $)' },
    { code: 'MXN', symbol: '$', label: 'Peso mexicano (MXN $)' },
    { code: 'PEN', symbol: 'S/', label: 'Sol peruano (PEN S/)' },
    { code: 'VES', symbol: 'Bs.', label: 'Bolívar (VES Bs.)' },
    { code: 'ARS', symbol: '$', label: 'Peso argentino (ARS $)' },
    { code: 'EUR', symbol: '€', label: 'Euro (EUR €)' },
  ];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await dataService.adminUpdateSettings(currentUser.id, {
      currency_code: currencyCode.trim().toUpperCase(),
      currency_symbol: currencySymbol.trim(),
      city_name: cityName.trim(),
      accommodation_categories: categories
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
    });
    await refresh();
    notify('Configuración global y moneda local actualizadas en toda la plataforma.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <h1 className="flex items-center gap-2 text-xl font-extrabold text-[#123C68]">
          <Settings className="h-5 w-5 text-[#2875B9]" /> Configuración de Plataforma y Moneda Local
        </h1>
        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600">Preajuste rápido de moneda local</label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.code}
                  type="button"
                  onClick={() => {
                    setCurrencyCode(p.code);
                    setCurrencySymbol(p.symbol);
                  }}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                    currencyCode === p.code ? 'border-[#2875B9] bg-[#EAF2F8] text-[#123C68]' : 'border-slate-200'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-slate-600">Código moneda</label>
              <input
                type="text"
                required
                value={currencyCode}
                onChange={(e) => setCurrencyCode(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Símbolo</label>
              <input
                type="text"
                required
                value={currencySymbol}
                onChange={(e) => setCurrencySymbol(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Ciudad universitaria</label>
              <input
                type="text"
                required
                value={cityName}
                onChange={(e) => setCityName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Categorías de alojamiento (separadas por coma)</label>
            <input
              type="text"
              value={categories}
              onChange={(e) => setCategories(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <button type="submit" className="rounded-xl bg-[#123C68] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#2875B9]">
            Guardar configuración
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
        <h2 className="mb-3 text-base font-extrabold text-[#123C68]">Registro de Auditoría (audit_logs)</h2>
        <div className="max-h-72 overflow-y-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F7FA] text-slate-500">
              <tr>
                <th className="px-3 py-2 font-bold">Fecha</th>
                <th className="px-3 py-2 font-bold">Acción</th>
                <th className="px-3 py-2 font-bold">Entidad</th>
                <th className="px-3 py-2 font-bold">Detalles</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {snapshot.audit_logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-3 py-2 text-slate-500">{formatDateTime(log.created_at)}</td>
                  <td className="px-3 py-2 font-mono font-bold text-[#123C68]">{log.action}</td>
                  <td className="px-3 py-2">{log.entity_type} ({log.entity_id})</td>
                  <td className="px-3 py-2 font-mono text-[11px] text-slate-600">{JSON.stringify(log.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

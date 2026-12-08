import React, { useMemo, useState } from 'react';
import { AlertTriangle, Archive, CheckCircle2, Filter, Shield } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { dataService } from '../../services/dataService';
import type { Incident, IncidentStatus } from '../../types/domain';
import {
  formatDateTime,
  INCIDENT_CATEGORY_LABELS,
  INCIDENT_PRIORITY_LABELS,
  INCIDENT_STATUS_LABELS,
} from '../../utils/formatters';

export const OwnerIncidentsPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();

  const [filterRes, setFilterRes] = useState('');
  const [filterCat, setFilterCat] = useState('');
  const [filterPriority, setFilterPriority] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');

  const [selected, setSelected] = useState<Incident | null>(null);
  const [nextStatus, setNextStatus] = useState<IncidentStatus>('en_proceso');
  const [assignedTo, setAssignedTo] = useState('');
  const [ownerResponse, setOwnerResponse] = useState('');
  const [resolutionApplied, setResolutionApplied] = useState('');

  const [auditModal, setAuditModal] = useState<Incident | null>(null);
  const [auditReason, setAuditReason] = useState('');
  const [busy, setBusy] = useState(false);

  if (!snapshot || !currentUser) return null;

  const myResidences = snapshot.residences.filter((r) => r.owner_id === currentUser.id);
  const myIncidents = useMemo(() => {
    return snapshot.incidents.filter((inc) => {
      if (inc.owner_id !== currentUser.id) return false;
      if (filterRes && inc.residence_id !== filterRes) return false;
      if (filterCat && inc.category !== filterCat) return false;
      if (filterPriority && inc.priority !== filterPriority) return false;
      if (filterStatus && inc.status !== filterStatus) return false;
      if (filterDate && !inc.created_at.startsWith(filterDate)) return false;
      return true;
    });
  }, [snapshot.incidents, currentUser.id, filterRes, filterCat, filterPriority, filterStatus, filterDate]);

  const openManage = (inc: Incident) => {
    setSelected(inc);
    setNextStatus(inc.status);
    setAssignedTo(inc.assigned_to || currentUser.full_name);
    setOwnerResponse(inc.owner_response || '');
    setResolutionApplied(inc.resolution_applied || '');
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setBusy(true);
    try {
      const updated = await dataService.updateIncident({
        incidentId: selected.id,
        actorId: currentUser.id,
        actorRole: 'owner',
        status: nextStatus,
        assignedTo,
        ownerResponse,
        resolutionApplied,
      });
      await refresh();
      setSelected(updated);
      notify('Incidencia actualizada y estudiante notificado.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error actualizando incidencia.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleArchiveWithAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auditModal) return;
    setBusy(true);
    try {
      await dataService.archiveIncidentWithAudit(auditModal.id, currentUser.id, auditReason);
      await refresh();
      setAuditModal(null);
      setAuditReason('');
      notify('Incidencia cerrada con registro de auditoría.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo cerrar con auditoría.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#123C68]">Módulo de Quejas e Incidencias</h1>
        <p className="text-xs text-slate-500">
          Atiende reportes de estudiantes, registra soluciones y conserva trazabilidad completa con auditoría
        </p>
      </div>

      {/* Filtros */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-extrabold uppercase text-[#123C68]">
          <Filter className="h-3.5 w-3.5 text-[#2875B9]" /> Filtrar incidencias
        </p>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
          />
          <select
            value={filterRes}
            onChange={(e) => setFilterRes(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
          >
            <option value="">Todas las residencias</option>
            {myResidences.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
          >
            <option value="">Todas las categorías</option>
            {Object.entries(INCIDENT_CATEGORY_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
          >
            <option value="">Todas las prioridades</option>
            {Object.entries(INCIDENT_PRIORITY_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs"
          >
            <option value="">Todos los estados</option>
            {Object.entries(INCIDENT_STATUS_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Lista */}
      <div className="space-y-3">
        {myIncidents.map((inc) => {
          const student = snapshot.profiles.find((p) => p.id === inc.student_id);
          const res = myResidences.find((r) => r.id === inc.residence_id);
          const room = snapshot.rooms.find((rm) => rm.id === inc.room_id);
          return (
            <div key={inc.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#2875B9]">{inc.code}</span>
                    <Badge tone={inc.report_kind === 'queja' ? 'orange' : 'blue'}>
                      {inc.report_kind === 'queja' ? 'Queja' : 'Incidencia'}
                    </Badge>
                    <Badge tone={toneFromStatus(inc.status)}>{INCIDENT_STATUS_LABELS[inc.status]}</Badge>
                    <Badge tone={toneFromStatus(inc.priority)}>Prioridad {INCIDENT_PRIORITY_LABELS[inc.priority]}</Badge>
                    {inc.is_confidential && (
                      <Badge tone="slate">
                        <Shield className="h-3 w-3" /> Confidencial
                      </Badge>
                    )}
                  </div>
                  <h2 className="mt-1.5 text-sm font-extrabold text-[#123C68]">
                    {INCIDENT_CATEGORY_LABELS[inc.category]} — {res?.name} {room ? `(#${room.code})` : ''}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Reportado por: <strong>{student?.full_name || 'Residente'}</strong> • {formatDateTime(inc.created_at)}
                  </p>
                  <p className="mt-2 text-xs text-slate-700">{inc.description}</p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openManage(inc)}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#123C68] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#2875B9]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Atender y responder
                  </button>
                  {!inc.archived_at && (
                    <button
                      type="button"
                      onClick={() => {
                        setAuditModal(inc);
                        setAuditReason('');
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    >
                      <Archive className="h-3.5 w-3.5" /> Cerrar con auditoría
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {myIncidents.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
            <AlertTriangle className="mx-auto mb-2 h-8 w-8 text-slate-300" />
            No hay incidencias que coincidan con los filtros seleccionados.
          </div>
        )}
      </div>

      {/* Modal Atender */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Gestionar ${selected.code}` : ''}
        subtitle={selected ? INCIDENT_CATEGORY_LABELS[selected.category] : ''}
        maxWidth="2xl"
      >
        {selected && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#F4F7FA] p-3 text-xs">
              <p className="font-bold text-[#123C68]">Descripción</p>
              <p className="mt-1 text-slate-700">{selected.description}</p>
              {selected.evidences.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {selected.evidences.map((src, i) => (
                    <img key={i} src={src} alt="Evidencia" className="h-20 w-20 rounded-lg border object-cover" />
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleUpdate} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-bold text-slate-600">Estado</label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value as IncidentStatus)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  >
                    {Object.entries(INCIDENT_STATUS_LABELS).map(([k, lbl]) => (
                      <option key={k} value={k}>
                        {lbl}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">Responsable de atención</label>
                  <input
                    type="text"
                    required
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600">Respuesta al estudiante</label>
                <textarea
                  rows={2}
                  value={ownerResponse}
                  onChange={(e) => setOwnerResponse(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600">Solución aplicada</label>
                <textarea
                  rows={2}
                  value={resolutionApplied}
                  onChange={(e) => setResolutionApplied(e.target.value)}
                  placeholder="Describe la reparación o acuerdo aplicado..."
                  className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs"
                />
              </div>

              <button type="submit" disabled={busy} className="w-full rounded-xl bg-[#123C68] py-2.5 text-xs font-bold text-white">
                {busy ? 'Guardando...' : 'Guardar actualización y notificar'}
              </button>
            </form>

            <div className="border-t border-slate-100 pt-3">
              <p className="mb-2 text-xs font-bold uppercase text-slate-500">Historial de la incidencia</p>
              <div className="max-h-44 space-y-2 overflow-y-auto">
                {snapshot.incident_updates
                  .filter((u) => u.incident_id === selected.id)
                  .map((u) => (
                    <div key={u.id} className="rounded-xl border border-slate-100 p-2 text-xs">
                      <div className="flex justify-between text-[10px] text-slate-400">
                        <span className="font-bold uppercase text-[#123C68]">{u.author_role} • {u.update_type}</span>
                        <span>{formatDateTime(u.created_at)}</span>
                      </div>
                      <p className="mt-0.5 text-slate-700">{u.message}</p>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Modal Cierre Auditado */}
      <Modal
        open={Boolean(auditModal)}
        onClose={() => setAuditModal(null)}
        title="Cierre con registro de auditoría"
        subtitle="Por integridad, las incidencias no se eliminan sin dejar constancia en auditoría"
      >
        <form onSubmit={handleArchiveWithAudit} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-600">Motivo obligatorio del cierre</label>
            <textarea
              required
              rows={3}
              value={auditReason}
              onChange={(e) => setAuditReason(e.target.value)}
              placeholder="Ej. Incidencia verificada y cerrada conforme con el residente."
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm"
            />
          </div>
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-[#123C68] py-2.5 text-sm font-bold text-white">
            Confirmar cierre auditado
          </button>
        </form>
      </Modal>
    </div>
  );
};

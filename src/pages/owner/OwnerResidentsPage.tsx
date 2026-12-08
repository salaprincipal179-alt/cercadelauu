import React, { useState } from 'react';
import { Eye, EyeOff, FileText, Plus, UserCheck } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { dataService } from '../../services/dataService';
import type { Resident, ResidentRentalStatus } from '../../types/domain';
import { formatCurrency, formatDate, maskDocumentId, PAYMENT_STATUS_LABELS, INCIDENT_STATUS_LABELS } from '../../utils/formatters';

export const OwnerResidentsPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [selectedResident, setSelectedResident] = useState<Resident | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [obsInput, setObsInput] = useState('');
  const [statusInput, setStatusInput] = useState<ResidentRentalStatus>('activo');
  const [moveOutInput, setMoveOutInput] = useState('');

  // Modal registrar residente manualmente
  const [createOpen, setCreateOpen] = useState(false);
  const [residenceId, setResidenceId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [fullName, setFullName] = useState('');
  const [docId, setDocId] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [moveInDate, setMoveInDate] = useState(new Date().toISOString().slice(0, 10));
  const [monthlyRent, setMonthlyRent] = useState('250');
  const [internalObs, setInternalObs] = useState('');
  const [busy, setBusy] = useState(false);

  if (!snapshot || !currentUser) return null;

  const myResidences = snapshot.residences.filter((r) => r.owner_id === currentUser.id);
  const myResidents = snapshot.residents.filter((rd) => rd.owner_id === currentUser.id);

  const openExpediente = (rd: Resident) => {
    setSelectedResident(rd);
    setObsInput(rd.internal_observations);
    setStatusInput(rd.rental_status);
    setMoveOutInput(rd.move_out_date || '');
  };

  const handleSaveExpediente = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedResident) return;
    setBusy(true);
    try {
      const updated = await dataService.updateResident(currentUser.id, selectedResident.id, {
        internal_observations: obsInput,
        rental_status: statusInput,
        move_out_date: moveOutInput || null,
      });
      await refresh();
      setSelectedResident(updated);
      notify('Expediente administrativo actualizado.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error guardando expediente.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateResident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!residenceId || !roomId) return;
    setBusy(true);
    try {
      await dataService.registerManualResident(currentUser.id, {
        residenceId,
        roomId,
        fullName,
        documentId: docId,
        phone,
        email,
        moveInDate,
        monthlyRent: Number(monthlyRent) || 0,
        internalObservations: internalObs,
      });
      await refresh();
      setCreateOpen(false);
      setFullName('');
      setDocId('');
      setPhone('');
      setEmail('');
      setInternalObs('');
      notify('Residente registrado y habitación asignada.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo registrar el residente.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const roomsForSelectedRes = snapshot.rooms.filter((rm) => rm.residence_id === residenceId);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#123C68]">Administración de Residentes</h1>
          <p className="text-xs text-slate-500">
            Documentos protegidos y expedientes administrativos confidenciales (no visibles para otros estudiantes)
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const firstRes = myResidences[0]?.id || '';
            setResidenceId(firstRes);
            const firstRoom = snapshot.rooms.find((rm) => rm.residence_id === firstRes && rm.status === 'disponible')?.id || '';
            setRoomId(firstRoom);
            setCreateOpen(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#123C68] px-4 py-2 text-xs font-bold text-white hover:bg-[#2875B9]"
        >
          <Plus className="h-4 w-4" /> Registrar residente
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F7FA] text-slate-500">
              <tr>
                <th className="px-4 py-3 font-bold">Residente</th>
                <th className="px-4 py-3 font-bold">Documento (protegido)</th>
                <th className="px-4 py-3 font-bold">Contacto</th>
                <th className="px-4 py-3 font-bold">Residencia / Habitación</th>
                <th className="px-4 py-3 font-bold">Ingreso / Salida</th>
                <th className="px-4 py-3 font-bold">Estado</th>
                <th className="px-4 py-3 font-bold">Expediente</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myResidents.map((rd) => {
                const res = myResidences.find((r) => r.id === rd.residence_id);
                const rm = snapshot.rooms.find((room) => room.id === rd.room_id);
                const isRevealed = Boolean(revealedIds[rd.id]);
                return (
                  <tr key={rd.id}>
                    <td className="px-4 py-3 font-bold text-[#123C68]">{rd.full_name}</td>
                    <td className="px-4 py-3">
                      <div className="inline-flex items-center gap-1.5 font-mono text-slate-700">
                        <span>{isRevealed ? rd.document_id_protected : maskDocumentId(rd.document_id_protected)}</span>
                        <button
                          type="button"
                          onClick={() => setRevealedIds((p) => ({ ...p, [rd.id]: !p[rd.id] }))}
                          className="rounded p-1 text-slate-400 hover:text-[#123C68]"
                          title="Mostrar/ocultar documento"
                        >
                          {isRevealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{rd.phone || '—'}</p>
                      <p className="text-[11px] text-slate-400">{rd.email}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {res?.name} <span className="font-bold">#{rm?.code}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {formatDate(rd.move_in_date)} {rd.move_out_date ? `→ ${formatDate(rd.move_out_date)}` : ''}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={toneFromStatus(rd.rental_status)} className="capitalize">
                        {rd.rental_status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => openExpediente(rd)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2F8] px-2.5 py-1 font-bold text-[#123C68] hover:bg-[#2875B9] hover:text-white"
                      >
                        <FileText className="h-3.5 w-3.5" /> Expediente
                      </button>
                    </td>
                  </tr>
                );
              })}
              {myResidents.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    <UserCheck className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                    No hay residentes registrados aún.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Expediente Administrativo */}
      <Modal
        open={Boolean(selectedResident)}
        onClose={() => setSelectedResident(null)}
        title={selectedResident ? `Expediente: ${selectedResident.full_name}` : ''}
        subtitle="Información confidencial administrativa — No visible para otros estudiantes"
        maxWidth="2xl"
      >
        {selectedResident && (
          <div className="space-y-4 text-xs">
            {(() => {
              const room = snapshot.rooms.find((r) => r.id === selectedResident.room_id);
              const deliveredInv = snapshot.inventory_items.filter((i) => i.room_id === selectedResident.room_id);
              const resPayments = snapshot.payments.filter(
                (p) => p.student_id === selectedResident.student_id && p.owner_id === currentUser.id
              );
              const resIncidents = snapshot.incidents.filter(
                (i) => i.student_id === selectedResident.student_id && i.owner_id === currentUser.id
              );

              return (
                <>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-xl bg-[#F4F7FA] p-3">
                      <p className="text-slate-500">Habitación</p>
                      <p className="mt-0.5 font-bold text-[#123C68]">#{room?.code} — {room?.name}</p>
                    </div>
                    <div className="rounded-xl bg-[#F4F7FA] p-3">
                      <p className="text-slate-500">Ingreso</p>
                      <p className="mt-0.5 font-bold text-[#123C68]">{formatDate(selectedResident.move_in_date)}</p>
                    </div>
                    <div className="rounded-xl bg-[#F4F7FA] p-3">
                      <p className="text-slate-500">Documento</p>
                      <p className="mt-0.5 font-mono font-bold text-[#123C68]">{selectedResident.document_id_protected}</p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-3">
                    <p className="font-bold text-[#123C68]">Inventario entregado en habitación ({deliveredInv.length})</p>
                    {deliveredInv.length === 0 ? (
                      <p className="mt-1 text-slate-500">Sin artículos asignados directamente a esta habitación.</p>
                    ) : (
                      <ul className="mt-1.5 space-y-1 text-slate-700">
                        {deliveredInv.map((item) => (
                          <li key={item.id}>• {item.name} (Cant: {item.quantity}) — {item.status}</li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 p-3">
                      <p className="font-bold text-[#123C68]">Pagos registrados ({resPayments.length})</p>
                      <div className="mt-1.5 space-y-1">
                        {resPayments.map((p) => (
                          <div key={p.id} className="flex items-center justify-between">
                            <span>{p.concept}</span>
                            <Badge tone={toneFromStatus(p.status)}>
                              {formatCurrency(p.amount, snapshot.app_settings)} ({PAYMENT_STATUS_LABELS[p.status]})
                            </Badge>
                          </div>
                        ))}
                        {resPayments.length === 0 && <p className="text-slate-500">Sin pagos.</p>}
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 p-3">
                      <p className="font-bold text-[#123C68]">Reportes e incidencias ({resIncidents.length})</p>
                      <div className="mt-1.5 space-y-1">
                        {resIncidents.map((inc) => (
                          <div key={inc.id} className="flex items-center justify-between">
                            <span>{inc.code}</span>
                            <Badge tone={toneFromStatus(inc.status)}>{INCIDENT_STATUS_LABELS[inc.status]}</Badge>
                          </div>
                        ))}
                        {resIncidents.length === 0 && <p className="text-slate-500">Sin reportes.</p>}
                      </div>
                    </div>
                  </div>

                  <form onSubmit={handleSaveExpediente} className="space-y-3 border-t border-slate-100 pt-3">
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="block font-bold text-slate-600">Estado del alquiler</label>
                        <select
                          value={statusInput}
                          onChange={(e) => setStatusInput(e.target.value as ResidentRentalStatus)}
                          className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                        >
                          <option value="activo">Activo</option>
                          <option value="finalizado">Finalizado</option>
                          <option value="suspendido">Suspendido</option>
                        </select>
                      </div>
                      <div>
                        <label className="block font-bold text-slate-600">Fecha de salida (si aplica)</label>
                        <input
                          type="date"
                          value={moveOutInput}
                          onChange={(e) => setMoveOutInput(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-600">
                        Observaciones administrativas justificadas (privadas)
                      </label>
                      <textarea
                        rows={3}
                        value={obsInput}
                        onChange={(e) => setObsInput(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={busy}
                      className="rounded-xl bg-[#123C68] px-4 py-2 font-bold text-white"
                    >
                      Guardar expediente
                    </button>
                  </form>
                </>
              );
            })()}
          </div>
        )}
      </Modal>

      {/* Modal Registrar Residente Manual */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Registrar residente manualmente">
        <form onSubmit={handleCreateResident} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600">Residencia</label>
              <select
                required
                value={residenceId}
                onChange={(e) => {
                  setResidenceId(e.target.value);
                  const first = snapshot.rooms.find((r) => r.residence_id === e.target.value)?.id || '';
                  setRoomId(first);
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                {myResidences.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Habitación</label>
              <select
                required
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                {roomsForSelectedRes.map((rm) => (
                  <option key={rm.id} value={rm.id}>
                    #{rm.code} — {rm.name} ({rm.status})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600">Nombre y apellido</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Documento de identificación</label>
              <input
                type="text"
                required
                value={docId}
                onChange={(e) => setDocId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600">Teléfono</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Correo electrónico</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600">Fecha de ingreso</label>
              <input
                type="date"
                required
                value={moveInDate}
                onChange={(e) => setMoveInDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Alquiler mensual</label>
              <input
                type="number"
                required
                min="0"
                value={monthlyRent}
                onChange={(e) => setMonthlyRent(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Observaciones administrativas iniciales</label>
            <textarea
              rows={2}
              value={internalObs}
              onChange={(e) => setInternalObs(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-[#123C68] py-2.5 text-sm font-bold text-white"
          >
            {busy ? 'Registrando...' : 'Registrar residente'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

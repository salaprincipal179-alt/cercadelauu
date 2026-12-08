import React, { useState } from 'react';
import { Calendar, CheckCircle2, ClipboardList, MessageSquare, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { dataService } from '../../services/dataService';
import type { RentalRequest, RequestStatus } from '../../types/domain';
import { formatDate, formatDateTime, REQUEST_STATUS_LABELS } from '../../utils/formatters';

export const OwnerRequestsPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const navigate = useNavigate();

  const [selectedReq, setSelectedReq] = useState<RentalRequest | null>(null);
  const [actionStatus, setActionStatus] = useState<RequestStatus>('aprobada');
  const [ownerResponse, setOwnerResponse] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [conditions, setConditions] = useState('Incluye servicios básicos. Pago mensual dentro de los primeros 5 días.');
  const [busy, setBusy] = useState(false);

  if (!snapshot || !currentUser) return null;

  const myResIds = new Set(
    snapshot.residences.filter((r) => r.owner_id === currentUser.id).map((r) => r.id)
  );
  const requests = snapshot.rental_requests.filter((rq) => myResIds.has(rq.residence_id));

  const openActionModal = (req: RentalRequest, nextStatus: RequestStatus) => {
    setSelectedReq(req);
    setActionStatus(nextStatus);
    setOwnerResponse(req.owner_response || '');
    setVisitDate(req.visit_date ? req.visit_date.slice(0, 16) : '');
  };

  const handleConfirmAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;
    setBusy(true);
    try {
      await dataService.updateRentalRequestStatus({
        requestId: selectedReq.id,
        actorId: currentUser.id,
        status: actionStatus,
        ownerResponse,
        visitDate: actionStatus === 'visita_programada' && visitDate ? new Date(visitDate).toISOString() : null,
        conditions,
      });
      await refresh();
      setSelectedReq(null);
      notify(
        actionStatus === 'alquiler_confirmado'
          ? 'Alquiler confirmado. El estudiante ya tiene acceso a Mi Residencia.'
          : 'Solicitud actualizada.',
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error procesando solicitud.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleOpenChat = async (req: RentalRequest) => {
    await dataService.ensureConversationAndSendMessage({
      residenceId: req.residence_id,
      studentId: req.student_id,
      ownerId: currentUser.id,
      senderId: currentUser.id,
      requestId: req.id,
      content: 'Hola, recibimos tu solicitud de alojamiento y estamos disponibles para resolver tus dudas.',
    });
    await refresh();
    navigate('/mensajes');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-[#123C68]">Solicitudes de Alojamiento</h1>
        <p className="text-xs text-slate-500">Programa visitas, aprueba solicitudes o confirma el alquiler del residente</p>
      </div>

      {requests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-2 text-sm font-bold text-[#123C68]">No hay solicitudes registradas aún</p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((rq) => {
            const student = snapshot.profiles.find((p) => p.id === rq.student_id);
            const res = snapshot.residences.find((r) => r.id === rq.residence_id);
            const room = snapshot.rooms.find((rm) => rm.id === rq.room_id);
            return (
              <div key={rq.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-[#123C68]">{student?.full_name || 'Estudiante'}</h2>
                      <Badge tone={toneFromStatus(rq.status)}>{REQUEST_STATUS_LABELS[rq.status]}</Badge>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-slate-600">
                      {res?.name} — Habitación #{room?.code} ({room?.name})
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Ingreso deseado: {formatDate(rq.desired_move_in_date)} • Carrera: {student?.career || 'No indicada'}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleOpenChat(rq)}
                      className="inline-flex items-center gap-1 rounded-xl border border-[#2875B9] px-3 py-1.5 text-xs font-bold text-[#2875B9] hover:bg-[#EAF2F8]"
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> Chat
                    </button>
                    {rq.status !== 'alquiler_confirmado' && rq.status !== 'cancelada' && rq.status !== 'rechazada' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openActionModal(rq, 'visita_programada')}
                          className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800"
                        >
                          <Calendar className="h-3.5 w-3.5" /> Programar visita
                        </button>
                        <button
                          type="button"
                          onClick={() => openActionModal(rq, 'aprobada')}
                          className="rounded-xl bg-[#2875B9] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          Aprobar
                        </button>
                        <button
                          type="button"
                          onClick={() => openActionModal(rq, 'alquiler_confirmado')}
                          className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Confirmar alquiler
                        </button>
                        <button
                          type="button"
                          onClick={() => openActionModal(rq, 'rechazada')}
                          className="inline-flex items-center gap-1 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Rechazar
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {rq.student_message && (
                  <p className="mt-3 rounded-xl bg-[#F4F7FA] p-3 text-xs text-slate-700">
                    <strong>Mensaje del estudiante:</strong> {rq.student_message}
                  </p>
                )}
                {rq.visit_date && (
                  <p className="mt-2 text-xs font-semibold text-amber-800">
                    Visita agendada para: {formatDateTime(rq.visit_date)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(selectedReq)}
        onClose={() => setSelectedReq(null)}
        title={`Actualizar solicitud: ${REQUEST_STATUS_LABELS[actionStatus]}`}
      >
        <form onSubmit={handleConfirmAction} className="space-y-4">
          {actionStatus === 'visita_programada' && (
            <div>
              <label className="block text-xs font-bold text-slate-600">Fecha y hora de visita</label>
              <input
                type="datetime-local"
                required
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          )}

          {actionStatus === 'alquiler_confirmado' && (
            <div>
              <label className="block text-xs font-bold text-slate-600">Condiciones del alquiler</label>
              <textarea
                required
                rows={3}
                value={conditions}
                onChange={(e) => setConditions(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-600">Respuesta / indicaciones al estudiante</label>
            <textarea
              required
              rows={3}
              value={ownerResponse}
              onChange={(e) => setOwnerResponse(e.target.value)}
              placeholder="Escribe el mensaje que recibirá el estudiante..."
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-[#123C68] py-2.5 text-sm font-bold text-white"
          >
            {busy ? 'Guardando...' : 'Confirmar acción'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

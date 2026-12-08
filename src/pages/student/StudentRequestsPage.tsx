import React from 'react';
import { Calendar, ClipboardList, MessageSquare, XCircle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { dataService } from '../../services/dataService';
import { formatCurrency, formatDate, formatDateTime, REQUEST_STATUS_LABELS } from '../../utils/formatters';

export const StudentRequestsPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const navigate = useNavigate();

  if (!snapshot || !currentUser) return null;

  const myRequests = snapshot.rental_requests.filter((r) => r.student_id === currentUser.id);

  const handleCancel = async (requestId: string) => {
    try {
      await dataService.updateRentalRequestStatus({
        requestId,
        actorId: currentUser.id,
        status: 'cancelada',
      });
      await refresh();
      notify('Solicitud cancelada.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo cancelar.', 'error');
    }
  };

  const handleChat = async (residenceId: string, ownerId: string, requestId: string) => {
    try {
      await dataService.ensureConversationAndSendMessage({
        residenceId,
        studentId: currentUser.id,
        ownerId,
        senderId: currentUser.id,
        requestId,
        content: 'Hola, te escribo en seguimiento a mi solicitud de alojamiento.',
      });
      await refresh();
      navigate('/mensajes');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo abrir el chat.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#123C68]">Mis Solicitudes de Alojamiento</h1>
          <p className="text-xs text-slate-500">Consulta el estado de tus solicitudes, visitas programadas y confirmaciones</p>
        </div>
        <Link
          to="/buscar"
          className="rounded-xl bg-[#2875B9] px-4 py-2 text-xs font-bold text-white hover:bg-[#123C68]"
        >
          Explorar residencias
        </Link>
      </div>

      {myRequests.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <ClipboardList className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-2 text-base font-bold text-[#123C68]">Aún no has enviado solicitudes</p>
          <p className="mt-1 text-xs text-slate-500">Busca una residencia cercana a tu universidad y solicita una habitación.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {myRequests.map((req) => {
            const res = snapshot.residences.find((r) => r.id === req.residence_id);
            const room = snapshot.rooms.find((rm) => rm.id === req.room_id);
            if (!res || !room) return null;

            return (
              <div key={req.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link to={`/residencias/${res.id}`} className="text-base font-bold text-[#123C68] hover:text-[#2875B9]">
                        {res.name}
                      </Link>
                      <Badge tone={toneFromStatus(req.status)}>{REQUEST_STATUS_LABELS[req.status]}</Badge>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-slate-600">
                      Habitación #{room.code} — {room.name} ({formatCurrency(room.price, snapshot.app_settings)}/mes)
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Ingreso deseado: {formatDate(req.desired_move_in_date)} • Enviada: {formatDateTime(req.created_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleChat(res.id, res.owner_id, req.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#2875B9] px-3 py-1.5 text-xs font-bold text-[#2875B9] hover:bg-[#EAF2F8]"
                    >
                      <MessageSquare className="h-3.5 w-3.5" /> Chatear
                    </button>
                    {['pendiente', 'visita_programada', 'aprobada'].includes(req.status) && (
                      <button
                        type="button"
                        onClick={() => handleCancel(req.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Cancelar
                      </button>
                    )}
                    {req.status === 'alquiler_confirmado' && (
                      <Link
                        to="/mi-residencia"
                        className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                      >
                        Ver Mi Residencia
                      </Link>
                    )}
                  </div>
                </div>

                {req.visit_date && (
                  <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
                    <Calendar className="h-3.5 w-3.5" /> Visita programada: {formatDateTime(req.visit_date)}
                  </div>
                )}

                {req.student_message && (
                  <p className="mt-3 rounded-xl bg-[#F4F7FA] p-3 text-xs text-slate-700">
                    <span className="font-bold text-[#123C68]">Tu mensaje: </span>
                    {req.student_message}
                  </p>
                )}

                {req.owner_response && (
                  <p className="mt-2 rounded-xl bg-[#EAF2F8] p-3 text-xs text-[#123C68]">
                    <span className="font-bold">Respuesta del propietario: </span>
                    {req.owner_response}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

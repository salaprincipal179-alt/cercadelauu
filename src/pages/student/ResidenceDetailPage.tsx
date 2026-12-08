import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Flag,
  Heart,
  MapPin,
  MessageSquare,
  ShieldCheck,
  Star,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { ResidenceMap } from '../../components/map/ResidenceMap';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { ImageWithFallback } from '../../components/ui/ImageWithFallback';
import { Modal } from '../../components/ui/Modal';
import { dataService } from '../../services/dataService';
import {
  calculateDistanceKm,
  formatCurrency,
  formatDate,
  formatDistance,
  ROOM_STATUS_LABELS,
} from '../../utils/formatters';

export const ResidenceDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { snapshot, currentUser, refresh, notify } = useApp();
  const navigate = useNavigate();

  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [selectedRoomId, setSelectedRoomId] = useState('');
  const [moveInDate, setMoveInDate] = useState(new Date().toISOString().slice(0, 10));
  const [requestMessage, setRequestMessage] = useState('');

  const [chatModalOpen, setChatModalOpen] = useState(false);
  const [chatMessage, setChatMessage] = useState('');

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('Información inexacta');
  const [reportDesc, setReportDesc] = useState('');

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [busy, setBusy] = useState(false);

  if (!snapshot) return null;

  const residence = snapshot.residences.find((r) => r.id === id);
  if (!residence) {
    return (
      <div className="mx-auto max-w-3xl p-8 text-center">
        <p className="text-lg font-bold text-[#123C68]">Residencia no encontrada</p>
        <Link to="/buscar" className="mt-3 inline-block text-sm font-semibold text-[#2875B9]">
          Volver al buscador
        </Link>
      </div>
    );
  }

  const rooms = snapshot.rooms.filter((rm) => rm.residence_id === residence.id);
  const availableRooms = rooms.filter((rm) => rm.status === 'disponible');
  const owner = snapshot.profiles.find((p) => p.id === residence.owner_id);
  const resServices = snapshot.residence_services.filter((s) => s.residence_id === residence.id);
  const reviews = snapshot.reviews.filter((rv) => rv.residence_id === residence.id);
  const isFav = Boolean(
    currentUser && snapshot.favorites.some((f) => f.student_id === currentUser.id && f.residence_id === residence.id)
  );

  const openRequestModal = (roomId?: string) => {
    if (!currentUser) {
      navigate('/auth?tab=login');
      return;
    }
    setSelectedRoomId(roomId || availableRooms[0]?.id || rooms[0]?.id || '');
    setRequestModalOpen(true);
  };

  const handleToggleFavorite = async () => {
    if (!currentUser) {
      navigate('/auth?tab=login');
      return;
    }
    const added = await dataService.toggleFavorite(currentUser.id, residence.id);
    await refresh();
    notify(added ? 'Residencia guardada en favoritos.' : 'Residencia eliminada de favoritos.', 'info');
  };

  const handleSubmitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !selectedRoomId) return;
    setBusy(true);
    try {
      await dataService.createRentalRequest({
        studentId: currentUser.id,
        residenceId: residence.id,
        roomId: selectedRoomId,
        desiredMoveInDate: moveInDate,
        studentMessage: requestMessage,
      });
      await refresh();
      setRequestModalOpen(false);
      setRequestMessage('');
      notify('Solicitud enviada correctamente al propietario.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo enviar la solicitud.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      navigate('/auth?tab=login');
      return;
    }
    setBusy(true);
    try {
      await dataService.ensureConversationAndSendMessage({
        residenceId: residence.id,
        studentId: currentUser.id,
        ownerId: residence.owner_id,
        senderId: currentUser.id,
        content: chatMessage,
      });
      await refresh();
      setChatModalOpen(false);
      setChatMessage('');
      notify('Mensaje enviado. Puedes continuar la conversación en Mensajes.', 'success');
      navigate('/mensajes');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo enviar el mensaje.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      navigate('/auth?tab=login');
      return;
    }
    setBusy(true);
    try {
      await dataService.addReview(currentUser.id, residence.id, reviewRating, reviewComment);
      await refresh();
      setReviewComment('');
      notify('Reseña publicada.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error guardando reseña.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      navigate('/auth?tab=login');
      return;
    }
    setBusy(true);
    try {
      await dataService.submitPlatformReport({
        reporterId: currentUser.id,
        targetType: 'residence',
        targetId: residence.id,
        reason: reportReason,
        description: reportDesc,
      });
      await refresh();
      setReportModalOpen(false);
      setReportDesc('');
      notify('Denuncia enviada al Administrador General para revisión.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo enviar la denuncia.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to="/buscar" className="inline-flex items-center gap-1.5 text-sm font-bold text-[#123C68] hover:text-[#2875B9]">
          <ArrowLeft className="h-4 w-4" /> Volver al buscador
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleFavorite}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
              isFav ? 'border-red-200 bg-red-50 text-red-600' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
            {isFav ? 'En favoritos' : 'Guardar en favoritos'}
          </button>
          <button
            type="button"
            onClick={() => setReportModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:text-red-600"
          >
            <Flag className="h-3.5 w-3.5" /> Denunciar
          </button>
        </div>
      </div>

      {/* Gallery Bento estilo Airbnb/Yummy */}
      <div className="grid gap-3 overflow-hidden rounded-[2rem] sm:grid-cols-3">
        <div className="relative h-64 overflow-hidden sm:col-span-2 sm:h-80">
          <ImageWithFallback src={residence.photos[0]} alt={residence.name} className="h-full w-full object-cover" />
          <span className="glass-surface absolute bottom-3.5 left-3.5 rounded-full px-3 py-1 text-[11px] font-extrabold text-[#123C68] shadow">
            📸 {residence.photos.length} fotografía(s)
          </span>
        </div>
        <div className="grid gap-3">
          <div className="h-36 overflow-hidden sm:h-full">
            <ImageWithFallback
              src={residence.photos[1] || residence.photos[0]}
              alt={residence.name}
              className="h-full w-full object-cover"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main Details */}
        <div className="space-y-6 lg:col-span-8">
          <div className="yummy-card rounded-[2rem] p-6">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="blue" className="capitalize">
                Residencia {residence.gender_policy}
              </Badge>
              <Badge tone={availableRooms.length > 0 ? 'green' : 'orange'}>
                {availableRooms.length} habitación(es) disponible(s)
              </Badge>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-[#123C68]">{residence.name}</h1>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
              <MapPin className="h-4 w-4 text-[#2875B9]" /> {residence.address} ({residence.neighborhood})
            </p>
            <p className="mt-4 text-sm leading-relaxed text-slate-700">{residence.description}</p>

            {/* Distancias a universidades */}
            <div className="mt-5 rounded-xl bg-[#F4F7FA] p-4">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#123C68]">
                Distancia aproximada a universidades
              </h3>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {snapshot.universities.map((u) => {
                  const km = calculateDistanceKm(residence.latitude, residence.longitude, u.latitude, u.longitude);
                  return (
                    <div key={u.id} className="rounded-xl bg-white p-2.5 text-xs shadow-sm">
                      <p className="font-bold text-[#123C68]">{u.short_name}</p>
                      <p className="truncate text-slate-500">{u.name}</p>
                      <p className="mt-1 font-extrabold text-[#2875B9]">{formatDistance(km)}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Habitaciones */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <h2 className="text-lg font-extrabold text-[#123C68]">Habitaciones de la residencia</h2>
            <div className="mt-4 space-y-3">
              {rooms.map((rm) => (
                <div
                  key={rm.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3">
                    <ImageWithFallback
                      src={rm.photos[0]}
                      alt={rm.name}
                      className="h-20 w-24 shrink-0 rounded-xl object-cover"
                    />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-400">#{rm.code}</span>
                        <h3 className="text-sm font-bold text-[#123C68]">{rm.name}</h3>
                        <Badge tone={toneFromStatus(rm.status)}>{ROOM_STATUS_LABELS[rm.status]}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">{rm.description}</p>
                      <p className="mt-1 text-[11px] font-medium text-slate-500">
                        Tipo: <span className="capitalize">{rm.room_type}</span> • Capacidad: {rm.capacity} persona(s)
                      </p>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {rm.amenities.map((am) => (
                          <span key={am} className="rounded bg-[#EAF2F8] px-2 py-0.5 text-[10px] font-semibold text-[#123C68]">
                            {am}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className="text-base font-extrabold text-[#2875B9]">
                      {formatCurrency(rm.price, snapshot.app_settings)}/mes
                    </span>
                    {rm.status === 'disponible' && (
                      <button
                        type="button"
                        onClick={() => openRequestModal(rm.id)}
                        className="rounded-xl bg-[#123C68] px-4 py-2 text-xs font-bold text-white hover:bg-[#2875B9]"
                      >
                        Solicitar habitación
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Servicios, Equipamiento y Normas */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <h3 className="text-sm font-extrabold text-[#123C68]">Servicios básicos y equipamiento</h3>
              <div className="mt-3 space-y-2">
                {resServices.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-xl bg-[#F4F7FA] px-3 py-2 text-xs">
                    <span className="font-semibold text-slate-700">{s.label}</span>
                    <Badge tone={toneFromStatus(s.status)}>{s.status}</Badge>
                  </div>
                ))}
              </div>
              {residence.amenities.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {residence.amenities.map((a) => (
                    <span key={a} className="rounded-full bg-[#EAF2F8] px-2.5 py-1 text-[11px] font-semibold text-[#123C68]">
                      {a}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <h3 className="text-sm font-extrabold text-[#123C68]">Normas de convivencia</h3>
              <ul className="mt-3 space-y-2 text-xs text-slate-600">
                {residence.rules.map((rule, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#2875B9]" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Mapa */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <h3 className="mb-3 text-sm font-extrabold text-[#123C68]">Ubicación en mapa</h3>
            <ResidenceMap
              residences={[residence]}
              universities={snapshot.universities}
              selectedUniversityId={residence.nearest_university_id || undefined}
              settings={snapshot.app_settings}
              heightClass="h-72"
            />
          </div>

          {/* Reseñas */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            <h3 className="text-base font-extrabold text-[#123C68]">Reseñas de estudiantes ({reviews.length})</h3>
            <div className="mt-3 space-y-3">
              {reviews.map((rv) => {
                const author = snapshot.profiles.find((p) => p.id === rv.student_id);
                return (
                  <div key={rv.id} className="rounded-xl bg-[#F4F7FA] p-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#123C68]">{author?.full_name || 'Estudiante'}</span>
                      <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                        <Star className="h-3.5 w-3.5 fill-current" /> {rv.rating}/5
                      </span>
                    </div>
                    <p className="mt-1 text-slate-700">{rv.comment}</p>
                    <p className="mt-1 text-[10px] text-slate-400">{formatDate(rv.created_at)}</p>
                  </div>
                );
              })}
            </div>

            {currentUser?.role === 'student' && (
              <form onSubmit={handleAddReview} className="mt-4 space-y-2 border-t border-slate-100 pt-4">
                <p className="text-xs font-bold text-[#123C68]">Publicar una reseña</p>
                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-600">Calificación:</label>
                  <select
                    value={reviewRating}
                    onChange={(e) => setReviewRating(Number(e.target.value))}
                    className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n} estrella(s)
                      </option>
                    ))}
                  </select>
                </div>
                <textarea
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  rows={2}
                  placeholder="Comparte tu experiencia sobre la residencia..."
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs outline-none focus:border-[#2875B9]"
                />
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-[#2875B9] px-4 py-2 text-xs font-bold text-white hover:bg-[#123C68]"
                >
                  Enviar reseña
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Sticky Sidebar: Owner & Actions */}
        <div className="space-y-4 lg:col-span-4">
          <div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <p className="text-xs font-semibold text-slate-500">Precio base mensual</p>
            <p className="text-2xl font-extrabold text-[#123C68]">
              {formatCurrency(residence.base_price, snapshot.app_settings)}
            </p>

            <div className="mt-4 rounded-xl bg-[#F4F7FA] p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Propietario</p>
              <p className="mt-0.5 text-sm font-bold text-[#123C68]">{owner?.full_name || 'Propietario registrado'}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                {owner?.is_verified ? 'Identidad verificada' : 'En proceso de verificación'}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Por seguridad, los datos de contacto directo se protegen y la comunicación inicial se realiza por el chat interno.
              </p>
            </div>

            <div className="mt-4 space-y-2.5">
              <button
                type="button"
                disabled={availableRooms.length === 0}
                onClick={() => openRequestModal()}
                className="w-full rounded-xl bg-[#123C68] py-3 text-sm font-bold text-white transition hover:bg-[#2875B9] disabled:opacity-50"
              >
                {availableRooms.length > 0 ? 'Solicitar habitación' : 'Sin habitaciones disponibles'}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!currentUser) navigate('/auth?tab=login');
                  else setChatModalOpen(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#2875B9] py-2.5 text-sm font-bold text-[#2875B9] transition hover:bg-[#EAF2F8]"
              >
                <MessageSquare className="h-4 w-4" /> Comunicarse con propietario
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Solicitar Habitación */}
      <Modal
        open={requestModalOpen}
        onClose={() => setRequestModalOpen(false)}
        title="Solicitar habitación"
        subtitle={residence.name}
      >
        <form onSubmit={handleSubmitRequest} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600">Habitación</label>
            <select
              required
              value={selectedRoomId}
              onChange={(e) => setSelectedRoomId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {availableRooms.map((rm) => (
                <option key={rm.id} value={rm.id}>
                  #{rm.code} — {rm.name} ({formatCurrency(rm.price, snapshot.app_settings)})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600">Fecha deseada de ingreso</label>
            <input
              type="date"
              required
              value={moveInDate}
              onChange={(e) => setMoveInDate(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600">Mensaje para el propietario</label>
            <textarea
              required
              rows={3}
              value={requestMessage}
              onChange={(e) => setRequestMessage(e.target.value)}
              placeholder="Cuéntale qué carrera estudias, si deseas agendar visita, etc."
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-[#123C68] py-2.5 text-sm font-bold text-white hover:bg-[#2875B9]"
          >
            {busy ? 'Enviando...' : 'Enviar solicitud'}
          </button>
        </form>
      </Modal>

      {/* Modal Chat inicial */}
      <Modal
        open={chatModalOpen}
        onClose={() => setChatModalOpen(false)}
        title="Mensaje privado al propietario"
        subtitle={`Vinculado a ${residence.name}`}
      >
        <form onSubmit={handleSendChat} className="space-y-4">
          <textarea
            required
            rows={4}
            value={chatMessage}
            onChange={(e) => setChatMessage(e.target.value)}
            placeholder="Escribe tu consulta sobre disponibilidad, visita o servicios..."
            className="w-full rounded-xl border border-slate-200 p-3 text-sm"
          />
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-[#2875B9] py-2.5 text-sm font-bold text-white hover:bg-[#123C68]"
          >
            {busy ? 'Enviando...' : 'Enviar mensaje'}
          </button>
        </form>
      </Modal>

      {/* Modal Denuncia */}
      <Modal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title="Denunciar publicación"
        subtitle="El Administrador General revisará este reporte de forma confidencial"
      >
        <form onSubmit={handleReportSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600">Motivo</label>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option>Información inexacta</option>
              <option>Precios engañosos</option>
              <option>Incumplimiento de normas</option>
              <option>Sospecha de fraude</option>
              <option>Otro motivo</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600">Descripción detallada</label>
            <textarea
              required
              rows={3}
              value={reportDesc}
              onChange={(e) => setReportDesc(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full rounded-xl bg-red-600 py-2.5 text-sm font-bold text-white hover:bg-red-700"
          >
            Enviar denuncia
          </button>
        </form>
      </Modal>
    </div>
  );
};

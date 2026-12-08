import React, { useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  MessageSquare,
  PlusCircle,
  Upload,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { dataService } from '../../services/dataService';
import type { Incident, IncidentCategory, IncidentKind, IncidentPriority, Payment } from '../../types/domain';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  INCIDENT_CATEGORY_LABELS,
  INCIDENT_PRIORITY_LABELS,
  INCIDENT_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../../utils/formatters';

export const MyResidencePage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [tab, setTab] = useState<'resumen' | 'reportes' | 'pagos'>('resumen');

  // Formulario reporte de problema / queja
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportKind, setReportKind] = useState<IncidentKind>('incidencia');
  const [category, setCategory] = useState<IncidentCategory>('falta_agua');
  const [priority, setPriority] = useState<IncidentPriority>('media');
  const [description, setDescription] = useState('');
  const [isConfidential, setIsConfidential] = useState(false);
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Detalle / aclaración de incidencia
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [clarificationText, setClarificationText] = useState('');

  // Comprobante de pago
  const [paymentModal, setPaymentModal] = useState<Payment | null>(null);
  const [payMethod, setPayMethod] = useState('Transferencia bancaria');
  const [payNotes, setPayNotes] = useState('');
  const [payReceiptFile, setPayReceiptFile] = useState<File | null>(null);

  if (!snapshot || !currentUser) return null;

  const activeRental = snapshot.rentals.find(
    (rt) => rt.student_id === currentUser.id && rt.status === 'activo'
  );

  if (!activeRental) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <Building2 className="mx-auto h-12 w-12 text-[#2875B9]/60" />
        <h1 className="mt-3 text-xl font-extrabold text-[#123C68]">Aún no tienes una residencia activa</h1>
        <p className="mx-auto mt-1 max-w-md text-xs text-slate-600">
          Cuando un propietario confirme tu solicitud de alquiler, aquí aparecerá tu panel privado con habitación asignada, servicios básicos, reportes e historial de pagos.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Link to="/buscar" className="rounded-xl bg-[#123C68] px-4 py-2.5 text-xs font-bold text-white">
            Buscar residencias
          </Link>
          <Link to="/solicitudes" className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-[#123C68]">
            Ver mis solicitudes
          </Link>
        </div>
      </div>
    );
  }

  const residence = snapshot.residences.find((r) => r.id === activeRental.residence_id);
  const room = snapshot.rooms.find((rm) => rm.id === activeRental.room_id);
  const owner = snapshot.profiles.find((p) => p.id === activeRental.owner_id);
  const services = snapshot.residence_services.filter((s) => s.residence_id === activeRental.residence_id);
  const myIncidents = snapshot.incidents.filter((i) => i.student_id === currentUser.id);
  const myPayments = snapshot.payments.filter((p) => p.student_id === currentUser.id);

  const handleSubmitIncident = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!residence) return;
    setSubmitting(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of evidenceFiles) {
        const url = await dataService.uploadFile('incident-evidences', currentUser.id, file);
        uploadedUrls.push(url);
      }
      await dataService.createIncident({
        studentId: currentUser.id,
        residenceId: residence.id,
        roomId: room?.id ?? null,
        reportKind,
        category,
        description,
        evidences: uploadedUrls,
        priority,
        isConfidential: reportKind === 'queja' ? true : isConfidential,
      });
      await refresh();
      setReportModalOpen(false);
      setDescription('');
      setEvidenceFiles([]);
      setTab('reportes');
      notify('Reporte enviado al propietario correctamente.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo enviar el reporte.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddClarification = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIncident || !clarificationText.trim()) return;
    setSubmitting(true);
    try {
      const updated = await dataService.updateIncident({
        incidentId: selectedIncident.id,
        actorId: currentUser.id,
        actorRole: 'student',
        clarificationMessage: clarificationText,
      });
      await refresh();
      setSelectedIncident(updated);
      setClarificationText('');
      notify('Aclaración agregada al historial del reporte.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo guardar la aclaración.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitPaymentProof = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModal) return;
    setSubmitting(true);
    try {
      let receiptUrl = '';
      if (payReceiptFile) {
        receiptUrl = await dataService.uploadFile('payment-receipts', currentUser.id, payReceiptFile);
      }
      await dataService.submitStudentPaymentProof(currentUser.id, paymentModal.id, payMethod, receiptUrl, payNotes);
      await refresh();
      setPaymentModal(null);
      setPayNotes('');
      setPayReceiptFile(null);
      notify('Comprobante enviado. El propietario lo verificará pronto.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error enviando comprobante.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-gradient-to-r from-[#123C68] to-[#2875B9] p-6 text-white shadow-card">
        <div>
          <span className="rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-bold uppercase">
            Alquiler activo • Mi Residencia
          </span>
          <h1 className="mt-2 text-2xl font-extrabold">{residence?.name}</h1>
          <p className="text-sm text-[#EAF2F8]">
            Habitación #{room?.code} — {room?.name} • Propietario: {owner?.full_name}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setReportModalOpen(true)}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#123C68] shadow transition hover:bg-[#EAF2F8]"
        >
          <PlusCircle className="h-4 w-4 text-red-600" /> Reportar problema o queja
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-1.5">
        {[
          { id: 'resumen', label: 'Información y Servicios', icon: Building2 },
          { id: 'reportes', label: `Mis Reportes (${myIncidents.length})`, icon: AlertTriangle },
          { id: 'pagos', label: `Pagos Registrados (${myPayments.length})`, icon: CreditCard },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
              tab === t.id ? 'bg-[#123C68] text-white' : 'text-slate-600 hover:bg-[#EAF2F8]'
            }`}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {tab === 'resumen' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <h2 className="text-base font-extrabold text-[#123C68]">Detalles de tu alquiler</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 text-xs">
                <div className="rounded-xl bg-[#F4F7FA] p-3">
                  <p className="text-slate-500">Fecha de ingreso</p>
                  <p className="mt-0.5 font-bold text-[#123C68]">{formatDate(activeRental.start_date)}</p>
                </div>
                <div className="rounded-xl bg-[#F4F7FA] p-3">
                  <p className="text-slate-500">Mensualidad acordada</p>
                  <p className="mt-0.5 font-bold text-[#2875B9]">
                    {formatCurrency(activeRental.monthly_rent, snapshot.app_settings)}
                  </p>
                </div>
              </div>
              <div className="mt-3 rounded-xl bg-[#EAF2F8] p-3 text-xs text-[#123C68]">
                <p className="font-bold">Condiciones del alquiler</p>
                <p className="mt-1 text-slate-700">{activeRental.conditions}</p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
              <h2 className="flex items-center gap-2 text-base font-extrabold text-[#123C68]">
                <FileText className="h-4 w-4 text-[#2875B9]" /> Normas de convivencia
              </h2>
              <ul className="mt-3 space-y-2 text-xs text-slate-700">
                {(residence?.rules || []).map((rule, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card lg:col-span-5">
            <h2 className="flex items-center gap-2 text-base font-extrabold text-[#123C68]">
              <Wrench className="h-4 w-4 text-[#2875B9]" /> Estado de servicios básicos
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">Actualizado por la administración de tu residencia</p>
            <div className="mt-4 space-y-3">
              {services.map((srv) => (
                <div key={srv.id} className="rounded-xl border border-slate-100 bg-[#F4F7FA] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#123C68]">{srv.label}</span>
                    <Badge tone={toneFromStatus(srv.status)}>{srv.status}</Badge>
                  </div>
                  {srv.observations && <p className="mt-1 text-xs text-slate-600">{srv.observations}</p>}
                  <p className="mt-1 text-[10px] text-slate-400">Última actualización: {formatDateTime(srv.updated_at)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'reportes' && (
        <div className="space-y-3">
          {myIncidents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
              No has registrado reportes ni quejas todavía.
            </div>
          ) : (
            myIncidents.map((inc) => (
              <div key={inc.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#2875B9]">{inc.code}</span>
                      <Badge tone={inc.report_kind === 'queja' ? 'orange' : 'blue'}>
                        {inc.report_kind === 'queja' ? 'Queja formal' : 'Incidencia'}
                      </Badge>
                      <Badge tone={toneFromStatus(inc.status)}>{INCIDENT_STATUS_LABELS[inc.status]}</Badge>
                      <Badge tone={toneFromStatus(inc.priority)}>Prioridad: {INCIDENT_PRIORITY_LABELS[inc.priority]}</Badge>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-[#123C68]">
                      {INCIDENT_CATEGORY_LABELS[inc.category]}
                    </p>
                    <p className="mt-1 text-xs text-slate-700">{inc.description}</p>
                    <p className="mt-1 text-[11px] text-slate-400">Registrado: {formatDateTime(inc.created_at)}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedIncident(inc)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#2875B9] px-3 py-1.5 text-xs font-bold text-[#2875B9] hover:bg-[#EAF2F8]"
                  >
                    <MessageSquare className="h-3.5 w-3.5" /> Seguimiento y aclaración
                  </button>
                </div>

                {inc.owner_response && (
                  <div className="mt-3 rounded-xl bg-[#EAF2F8] p-3 text-xs text-[#123C68]">
                    <span className="font-bold">Respuesta del propietario: </span>
                    {inc.owner_response}
                  </div>
                )}
                {inc.resolution_applied && (
                  <div className="mt-2 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900">
                    <span className="font-bold">Solución aplicada: </span>
                    {inc.resolution_applied}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'pagos' && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
          <div className="border-b border-slate-100 bg-[#EAF2F8]/60 px-5 py-3 text-xs text-[#123C68]">
            Nota: Los pagos mostrados son registros administrativos de tu residencia. Puedes adjuntar tu comprobante para validación del propietario.
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F4F7FA] text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-bold">Concepto</th>
                  <th className="px-4 py-3 font-bold">Vencimiento</th>
                  <th className="px-4 py-3 font-bold">Monto</th>
                  <th className="px-4 py-3 font-bold">Método</th>
                  <th className="px-4 py-3 font-bold">Estado</th>
                  <th className="px-4 py-3 font-bold">Acción</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myPayments.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-3 font-semibold text-[#123C68]">{p.concept}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(p.due_date)}</td>
                    <td className="px-4 py-3 font-bold text-[#123C68]">
                      {formatCurrency(p.amount, snapshot.app_settings)}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{p.payment_method}</td>
                    <td className="px-4 py-3">
                      <Badge tone={toneFromStatus(p.status)}>{PAYMENT_STATUS_LABELS[p.status]}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      {(p.status === 'pendiente' || p.status === 'vencido') && (
                        <button
                          type="button"
                          onClick={() => setPaymentModal(p)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#2875B9] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#123C68]"
                        >
                          <Upload className="h-3 w-3" /> Reportar pago
                        </button>
                      )}
                      {p.status === 'pagado' && <span className="text-emerald-700 font-semibold">Verificado</span>}
                      {p.status === 'en_verificacion' && <span className="text-amber-700 font-semibold">En revisión</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Nuevo Reporte / Queja */}
      <Modal
        open={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        title="Reportar problema o presentar queja"
        subtitle={`${residence?.name} — Habitación #${room?.code}`}
      >
        <form onSubmit={handleSubmitIncident} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setReportKind('incidencia')}
              className={`rounded-xl border p-2.5 text-xs font-bold ${
                reportKind === 'incidencia' ? 'border-[#2875B9] bg-[#EAF2F8] text-[#123C68]' : 'border-slate-200'
              }`}
            >
              Incidencia técnica / servicio
            </button>
            <button
              type="button"
              onClick={() => setReportKind('queja')}
              className={`rounded-xl border p-2.5 text-xs font-bold ${
                reportKind === 'queja' ? 'border-[#2875B9] bg-[#EAF2F8] text-[#123C68]' : 'border-slate-200'
              }`}
            >
              Queja formal / convivencia
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as IncidentCategory)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                {Object.entries(INCIDENT_CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Prioridad</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as IncidentPriority)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="baja">Baja</option>
                <option value="media">Media</option>
                <option value="alta">Alta</option>
                <option value="urgente">Urgente</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Descripción del problema</label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe con detalle qué ocurrió y dónde..."
              className="mt-1 w-full rounded-xl border border-slate-200 p-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Adjuntar fotografías de evidencia (opcional)</label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setEvidenceFiles(Array.from(e.target.files || []))}
              className="mt-1 w-full text-xs text-slate-600"
            />
          </div>

          {reportKind === 'queja' && (
            <label className="flex items-center gap-2 rounded-xl bg-[#EAF2F8] p-2.5 text-xs text-[#123C68]">
              <input
                type="checkbox"
                checked={true}
                onChange={(e) => setIsConfidential(e.target.checked)}
                className="accent-[#2875B9]"
              />
              Tratar queja con confidencialidad (no visible para otros residentes).
            </label>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#123C68] py-2.5 text-sm font-bold text-white hover:bg-[#2875B9]"
          >
            {submitting ? 'Registrando...' : 'Enviar reporte'}
          </button>
        </form>
      </Modal>

      {/* Modal Seguimiento y Aclaración */}
      <Modal
        open={Boolean(selectedIncident)}
        onClose={() => setSelectedIncident(null)}
        title={selectedIncident ? `Seguimiento ${selectedIncident.code}` : ''}
        subtitle={selectedIncident ? INCIDENT_CATEGORY_LABELS[selectedIncident.category] : ''}
      >
        {selectedIncident && (
          <div className="space-y-4">
            <div className="rounded-xl bg-[#F4F7FA] p-3 text-xs">
              <p className="font-bold text-[#123C68]">Descripción original</p>
              <p className="mt-1 text-slate-700">{selectedIncident.description}</p>
              {selectedIncident.evidences.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedIncident.evidences.map((src, i) => (
                    <img key={i} src={src} alt="Evidencia" className="h-20 w-20 rounded-lg object-cover border" />
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="mb-2 text-xs font-bold uppercase text-slate-500">Historial completo</p>
              <div className="space-y-2">
                {snapshot.incident_updates
                  .filter((u) => u.incident_id === selectedIncident.id)
                  .map((u) => (
                    <div key={u.id} className="rounded-xl border border-slate-100 p-2.5 text-xs">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-bold uppercase text-[#123C68]">{u.author_role}</span>
                        <span>{formatDateTime(u.created_at)}</span>
                      </div>
                      <p className="mt-1 text-slate-700">{u.message}</p>
                    </div>
                  ))}
              </div>
            </div>

            {selectedIncident.status !== 'cerrado' && (
              <form onSubmit={handleAddClarification} className="space-y-2 border-t border-slate-100 pt-3">
                <label className="block text-xs font-bold text-[#123C68]">Agregar aclaración del residente</label>
                <textarea
                  required
                  rows={2}
                  value={clarificationText}
                  onChange={(e) => setClarificationText(e.target.value)}
                  placeholder="Aporta detalles adicionales o confirma si el problema persiste..."
                  className="w-full rounded-xl border border-slate-200 p-2.5 text-xs"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#2875B9] px-4 py-2 text-xs font-bold text-white"
                >
                  Enviar aclaración
                </button>
              </form>
            )}
          </div>
        )}
      </Modal>

      {/* Modal Comprobante de Pago */}
      <Modal
        open={Boolean(paymentModal)}
        onClose={() => setPaymentModal(null)}
        title="Registrar comprobante de pago"
        subtitle={paymentModal ? `${paymentModal.concept} — ${formatCurrency(paymentModal.amount, snapshot.app_settings)}` : ''}
      >
        <form onSubmit={handleSubmitPaymentProof} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-600">Método de pago utilizado</label>
            <select
              value={payMethod}
              onChange={(e) => setPayMethod(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option>Transferencia bancaria</option>
              <option>Pago móvil</option>
              <option>Efectivo</option>
              <option>Otro método acordado</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600">Comprobante (imagen o captura)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setPayReceiptFile(e.target.files?.[0] || null)}
              className="mt-1 w-full text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600">Referencia o nota</label>
            <input
              type="text"
              value={payNotes}
              onChange={(e) => setPayNotes(e.target.value)}
              placeholder="Ej. Comprobante #49201"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#123C68] py-2.5 text-sm font-bold text-white"
          >
            {submitting ? 'Enviando...' : 'Enviar para verificación'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

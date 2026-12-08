import React, { useState } from 'react';
import { History, Wrench } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { dataService } from '../../services/dataService';
import type { BasicServiceType } from '../../types/domain';
import { formatDateTime, SERVICE_LABELS, SERVICE_SUGGESTED_STATUSES } from '../../utils/formatters';

export const OwnerServicesPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [selectedResId, setSelectedResId] = useState('');

  const [editService, setEditService] = useState<{
    residenceId: string;
    serviceType: BasicServiceType;
    status: string;
    observations: string;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  if (!snapshot || !currentUser) return null;

  const myResidences = snapshot.residences.filter((r) => r.owner_id === currentUser.id);
  const activeResId = selectedResId || myResidences[0]?.id || '';
  const activeRes = myResidences.find((r) => r.id === activeResId);

  const serviceTypes: BasicServiceType[] = ['agua', 'gas', 'electricidad', 'internet', 'otros'];
  const logs = snapshot.residence_service_logs.filter((l) => l.residence_id === activeResId);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editService) return;
    setBusy(true);
    try {
      await dataService.updateResidenceService(currentUser.id, editService);
      await refresh();
      setEditService(null);
      notify('Estado de servicio actualizado y residentes notificados.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error actualizando servicio.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#123C68]">Control de Servicios Básicos</h1>
          <p className="text-xs text-slate-500">
            Supervisa agua, gas, electricidad e internet; cada actualización notifica automáticamente a los residentes
          </p>
        </div>
        <select
          value={activeResId}
          onChange={(e) => setSelectedResId(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#123C68]"
        >
          {myResidences.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </div>

      {!activeRes ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          Registra una residencia primero para administrar sus servicios básicos.
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {serviceTypes.map((type) => {
              const current = snapshot.residence_services.find(
                (s) => s.residence_id === activeRes.id && s.service_type === type
              );
              const status = current?.status || 'Disponible';
              return (
                <div key={type} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-sm font-extrabold text-[#123C68]">
                        <Wrench className="h-4 w-4 text-[#2875B9]" />
                        {SERVICE_LABELS[type]}
                      </span>
                      <Badge tone={toneFromStatus(status)}>{status}</Badge>
                    </div>
                    <p className="mt-2 text-xs text-slate-600">
                      {current?.observations || 'Sin observaciones registradas.'}
                    </p>
                    <p className="mt-2 text-[11px] text-slate-400">
                      Última actualización: {current ? formatDateTime(current.updated_at) : 'Inicial'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setEditService({
                        residenceId: activeRes.id,
                        serviceType: type,
                        status,
                        observations: current?.observations || '',
                      })
                    }
                    className="mt-4 w-full rounded-xl bg-[#EAF2F8] py-2 text-xs font-bold text-[#123C68] transition hover:bg-[#2875B9] hover:text-white"
                  >
                    Actualizar estado
                  </button>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
            <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-[#123C68]">
              <History className="h-4 w-4 text-[#2875B9]" /> Historial de cambios en servicios
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F4F7FA] text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-bold">Fecha</th>
                    <th className="px-3 py-2 font-bold">Cambio</th>
                    <th className="px-3 py-2 font-bold">Observaciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {logs.map((lg) => (
                    <tr key={lg.id}>
                      <td className="px-3 py-2 text-slate-500">{formatDateTime(lg.created_at)}</td>
                      <td className="px-3 py-2 font-semibold text-[#123C68]">
                        {lg.previous_status} → <span className="text-[#2875B9]">{lg.new_status}</span>
                      </td>
                      <td className="px-3 py-2 text-slate-600">{lg.observations || '—'}</td>
                    </tr>
                  ))}
                  {logs.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-3 py-4 text-center text-slate-400">
                        Sin cambios registrados aún para esta residencia.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <Modal
        open={Boolean(editService)}
        onClose={() => setEditService(null)}
        title={editService ? `Actualizar ${SERVICE_LABELS[editService.serviceType]}` : ''}
      >
        {editService && (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-600">Estado actual</label>
              <select
                value={editService.status}
                onChange={(e) => setEditService({ ...editService, status: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {SERVICE_SUGGESTED_STATUSES[editService.serviceType].map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Observaciones para los residentes</label>
              <textarea
                required
                rows={3}
                value={editService.observations}
                onChange={(e) => setEditService({ ...editService, observations: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#123C68] py-2.5 text-sm font-bold text-white"
            >
              {busy ? 'Guardando...' : 'Guardar y notificar'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
};

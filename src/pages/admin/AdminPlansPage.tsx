import React, { useState } from 'react';
import { CheckCircle2, Crown, Edit3, XCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { dataService } from '../../services/dataService';
import type { SubscriptionPlan } from '../../types/domain';
import { formatCurrency, formatDateTime, PAYMENT_STATUS_LABELS } from '../../utils/formatters';

export const AdminPlansPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [planName, setPlanName] = useState('');
  const [tagline, setTagline] = useState('');
  const [monthlyPrice, setMonthlyPrice] = useState('0');
  const [annualPrice, setAnnualPrice] = useState('0');
  const [maxResidences, setMaxResidences] = useState('1');
  const [maxRooms, setMaxRooms] = useState('5');
  const [featuresText, setFeaturesText] = useState('');
  const [notesMap, setNotesMap] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  if (!snapshot || !currentUser) return null;

  const openEditPlan = (p: SubscriptionPlan) => {
    setEditingPlan(p);
    setPlanName(p.name);
    setTagline(p.tagline);
    setMonthlyPrice(String(p.monthly_price));
    setAnnualPrice(String(p.annual_price));
    setMaxResidences(String(p.max_residences));
    setMaxRooms(String(p.max_rooms));
    setFeaturesText(p.features.join('\n'));
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    setBusy(true);
    try {
      await dataService.adminUpdatePlan(currentUser.id, editingPlan.code, {
        name: planName.trim(),
        tagline: tagline.trim(),
        monthly_price: Number(monthlyPrice) || 0,
        annual_price: Number(annualPrice) || 0,
        max_residences: Number(maxResidences) || 1,
        max_rooms: Number(maxRooms) || 1,
        features: featuresText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      await refresh();
      setEditingPlan(null);
      notify('Plan actualizado en toda la plataforma.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error guardando plan.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleReviewPayment = async (paymentId: string, approve: boolean) => {
    await dataService.adminReviewSubscriptionPayment(
      currentUser.id,
      paymentId,
      approve,
      notesMap[paymentId] || (approve ? 'Aprobado por administración' : 'Comprobante inválido')
    );
    await refresh();
    notify(approve ? 'Pago aprobado y Plan Premium activado.' : 'Pago rechazado.', approve ? 'success' : 'info');
  };

  const totalCollected = snapshot.subscription_payments
    .filter((p) => p.status === 'pagado')
    .reduce((acc, p) => acc + p.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#123C68]">Planes Básico / Premium y Cobros</h1>
          <p className="text-xs text-slate-500">
            Configura precios y límites de suscripción, y valida los pagos recibidos de propietarios
          </p>
        </div>
        <div className="rounded-2xl bg-[#EAF2F8] px-4 py-2 text-xs font-bold text-[#123C68]">
          Ingresos por suscripciones: {formatCurrency(totalCollected, snapshot.app_settings)}
        </div>
      </div>

      {/* Configuración de Planes */}
      <div className="grid gap-5 md:grid-cols-2">
        {snapshot.subscription_plans.map((plan) => (
          <div key={plan.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card">
            <div className="flex items-start justify-between">
              <div>
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#123C68]">
                  <Crown className={`h-5 w-5 ${plan.code === 'premium' ? 'text-amber-500' : 'text-[#2875B9]'}`} />
                  {plan.name}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">{plan.tagline}</p>
              </div>
              <button
                type="button"
                onClick={() => openEditPlan(plan)}
                className="inline-flex items-center gap-1 rounded-xl bg-[#EAF2F8] px-3 py-1.5 text-xs font-bold text-[#123C68] hover:bg-[#2875B9] hover:text-white"
              >
                <Edit3 className="h-3.5 w-3.5" /> Editar tarifa
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-[#F4F7FA] p-3">
                <p className="text-slate-500">Precio mensual</p>
                <p className="mt-0.5 text-base font-extrabold text-[#123C68]">
                  {formatCurrency(plan.monthly_price, snapshot.app_settings)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F4F7FA] p-3">
                <p className="text-slate-500">Precio anual</p>
                <p className="mt-0.5 text-base font-extrabold text-[#2875B9]">
                  {formatCurrency(plan.annual_price, snapshot.app_settings)}
                </p>
              </div>
            </div>
            <p className="mt-3 text-xs text-slate-600">
              Límites: <strong>{plan.max_residences >= 999 ? 'Ilimitadas' : plan.max_residences}</strong> residencia(s) •{' '}
              <strong>{plan.max_rooms >= 9999 ? 'Ilimitadas' : plan.max_rooms}</strong> habitación(es)
            </p>
          </div>
        ))}
      </div>

      {/* Pagos de suscripción para verificar */}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-card">
        <h2 className="mb-3 text-base font-extrabold text-[#123C68]">Cobros y solicitudes de Plan Premium</h2>
        <div className="space-y-3">
          {snapshot.subscription_payments.map((sp) => {
            const owner = snapshot.profiles.find((p) => p.id === sp.user_id);
            return (
              <div key={sp.id} className="rounded-2xl border border-slate-200 bg-[#F4F7FA] p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#123C68]">{owner?.full_name || sp.user_id}</p>
                    <p className="text-slate-600">
                      Plan <strong className="uppercase">{sp.plan_code}</strong> ({sp.billing_cycle}) •{' '}
                      <strong>{formatCurrency(sp.amount, snapshot.app_settings)}</strong> • {sp.payment_method}
                    </p>
                    <p className="text-[11px] text-slate-400">{formatDateTime(sp.created_at)}</p>
                  </div>
                  <Badge tone={toneFromStatus(sp.status)}>
                    {PAYMENT_STATUS_LABELS[sp.status as keyof typeof PAYMENT_STATUS_LABELS] || sp.status}
                  </Badge>
                </div>

                {sp.notes && <p className="mt-2 text-slate-700">Referencia: {sp.notes}</p>}
                {sp.receipt_url && (
                  <a
                    href={sp.receipt_url}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block font-bold text-[#2875B9] underline"
                  >
                    Ver comprobante adjunto
                  </a>
                )}

                {sp.status === 'en_verificacion' && (
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={notesMap[sp.id] || ''}
                      onChange={(e) => setNotesMap((m) => ({ ...m, [sp.id]: e.target.value }))}
                      placeholder="Nota administrativa opcional..."
                      className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleReviewPayment(sp.id, true)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl bg-emerald-600 px-3.5 py-2 font-bold text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Aprobar y activar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleReviewPayment(sp.id, false)}
                      className="inline-flex items-center justify-center gap-1 rounded-xl border border-red-200 bg-white px-3.5 py-2 font-bold text-red-600"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Rechazar
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal Editar Plan */}
      <Modal open={Boolean(editingPlan)} onClose={() => setEditingPlan(null)} title={`Editar ${editingPlan?.name || ''}`}>
        <form onSubmit={handleSavePlan} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-600">Nombre del plan</label>
            <input
              type="text"
              required
              value={planName}
              onChange={(e) => setPlanName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600">Subtítulo</label>
            <input
              type="text"
              required
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600">Precio mensual</label>
              <input
                type="number"
                min="0"
                required
                value={monthlyPrice}
                onChange={(e) => setMonthlyPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Precio anual</label>
              <input
                type="number"
                min="0"
                required
                value={annualPrice}
                onChange={(e) => setAnnualPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600">Máx. residencias (999=ilimitado)</label>
              <input
                type="number"
                min="1"
                required
                value={maxResidences}
                onChange={(e) => setMaxResidences(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Máx. habitaciones (9999=ilimitado)</label>
              <input
                type="number"
                min="1"
                required
                value={maxRooms}
                onChange={(e) => setMaxRooms(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600">Beneficios (uno por línea)</label>
            <textarea
              rows={4}
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs"
            />
          </div>
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-[#123C68] py-2.5 text-sm font-bold text-white">
            {busy ? 'Guardando...' : 'Guardar cambios del plan'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

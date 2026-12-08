import React, { useState } from 'react';
import { Check, Crown, ShieldCheck, Sparkles, Upload } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { dataService } from '../../services/dataService';
import type { BillingCycle, SubscriptionPlan } from '../../types/domain';
import { formatCurrency, formatDate, formatDateTime, PAYMENT_STATUS_LABELS } from '../../utils/formatters';

export const OwnerPlansPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionPlan | null>(null);
  const [paymentMethod, setPaymentMethod] = useState('Transferencia bancaria');
  const [notes, setNotes] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  if (!snapshot || !currentUser) return null;

  const mySub = snapshot.subscriptions.find((s) => s.user_id === currentUser.id);
  const activePlanCode = mySub?.plan_code || 'basic';
  const activePlan =
    snapshot.subscription_plans.find((p) => p.code === activePlanCode) || snapshot.subscription_plans[0];

  const myResidences = snapshot.residences.filter((r) => r.owner_id === currentUser.id);
  const myResIds = new Set(myResidences.map((r) => r.id));
  const myRoomsCount = snapshot.rooms.filter((rm) => myResIds.has(rm.residence_id)).length;
  const mySubPayments = snapshot.subscription_payments.filter((p) => p.user_id === currentUser.id);

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!checkoutPlan) return;
    setBusy(true);
    try {
      let receiptUrl = '';
      if (receiptFile) {
        receiptUrl = await dataService.uploadFile('payment-receipts', currentUser.id, receiptFile);
      }
      await dataService.requestSubscriptionUpgrade(currentUser.id, {
        planCode: checkoutPlan.code,
        billingCycle,
        paymentMethod,
        receiptUrl,
        notes,
      });
      await refresh();
      setCheckoutPlan(null);
      setNotes('');
      setReceiptFile(null);
      notify(
        checkoutPlan.monthly_price === 0
          ? 'Plan Básico activado.'
          : 'Comprobante enviado. El Administrador General activará tu Plan Premium al verificar el pago.',
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error procesando solicitud de plan.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#123C68]">Planes Básico y Premium</h1>
          <p className="text-xs text-slate-500">
            Administra tu suscripción, revisa el consumo de cupos y desbloquea beneficios Premium
          </p>
        </div>

        <div className="inline-flex rounded-full border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className={`rounded-full px-4 py-1.5 text-xs font-bold ${
              billingCycle === 'monthly' ? 'bg-[#123C68] text-white' : 'text-slate-600'
            }`}
          >
            Mensual
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('annual')}
            className={`rounded-full px-4 py-1.5 text-xs font-bold ${
              billingCycle === 'annual' ? 'bg-[#123C68] text-white' : 'text-slate-600'
            }`}
          >
            Anual (ahorro)
          </button>
        </div>
      </div>

      {/* Estado actual y consumo */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl bg-gradient-to-br from-[#123C68] to-[#2875B9] p-5 text-white shadow-card">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#EAF2F8]">Plan actual</span>
            <Crown className="h-5 w-5 text-amber-300" />
          </div>
          <p className="mt-2 text-2xl font-extrabold">{activePlan?.name || 'Plan Básico'}</p>
          <p className="mt-1 text-xs text-[#EAF2F8]">
            Estado:{' '}
            <strong>
              {mySub?.status === 'pending_verification'
                ? 'Pago en verificación'
                : mySub?.status === 'expired'
                ? 'Vencido'
                : 'Activo'}
            </strong>
            {mySub?.expires_at ? ` • Vence ${formatDate(mySub.expires_at)}` : ''}
          </p>
        </div>

        <div className="yummy-card rounded-3xl p-5">
          <p className="text-xs font-bold uppercase text-slate-400">Residencias publicadas</p>
          <p className="mt-2 text-2xl font-extrabold text-[#123C68]">
            {myResidences.length}{' '}
            <span className="text-sm font-semibold text-slate-400">
              / {activePlan && activePlan.max_residences >= 999 ? 'Ilimitadas' : activePlan?.max_residences ?? 1}
            </span>
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EAF2F8]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#2875B9] to-[#123C68]"
              style={{
                width: `${
                  activePlan && activePlan.max_residences >= 999
                    ? 25
                    : Math.min(100, (myResidences.length / (activePlan?.max_residences ?? 1)) * 100)
                }%`,
              }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">Cupo según tu suscripción vigente</p>
        </div>

        <div className="yummy-card rounded-3xl p-5">
          <p className="text-xs font-bold uppercase text-slate-400">Habitaciones registradas</p>
          <p className="mt-2 text-2xl font-extrabold text-[#123C68]">
            {myRoomsCount}{' '}
            <span className="text-sm font-semibold text-slate-400">
              / {activePlan && activePlan.max_rooms >= 9999 ? 'Ilimitadas' : activePlan?.max_rooms ?? 5}
            </span>
          </p>
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[#EAF2F8]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-[#2875B9]"
              style={{
                width: `${
                  activePlan && activePlan.max_rooms >= 9999
                    ? 25
                    : Math.min(100, (myRoomsCount / (activePlan?.max_rooms ?? 5)) * 100)
                }%`,
              }}
            />
          </div>
          <p className="mt-2 text-xs text-slate-500">Total entre todas tus residencias</p>
        </div>
      </div>

      {/* Comparativa de planes */}
      <div className="grid gap-6 md:grid-cols-2">
        {snapshot.subscription_plans.map((plan) => {
          const isCurrent = activePlanCode === plan.code;
          const isPremium = plan.code === 'premium';
          const price = billingCycle === 'annual' ? plan.annual_price : plan.monthly_price;

          return (
            <div
              key={plan.id}
              className={`flex flex-col justify-between rounded-3xl p-6 shadow-card ${
                isPremium
                  ? 'bg-gradient-to-br from-[#123C68] to-[#2875B9] text-white'
                  : 'border border-slate-200 bg-white text-slate-800'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-xl font-extrabold">
                    {isPremium ? <Sparkles className="h-5 w-5 text-amber-300" /> : <ShieldCheck className="h-5 w-5 text-[#2875B9]" />}
                    {plan.name}
                  </h2>
                  {isCurrent && (
                    <span className="rounded-full bg-emerald-500 px-3 py-1 text-[11px] font-extrabold text-white">
                      Plan activo
                    </span>
                  )}
                </div>
                <p className={`mt-1 text-xs ${isPremium ? 'text-[#EAF2F8]' : 'text-slate-500'}`}>
                  {plan.tagline}
                </p>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold">
                    {price === 0 ? 'Gratis' : formatCurrency(price, snapshot.app_settings)}
                  </span>
                  {price > 0 && (
                    <span className={`text-xs ${isPremium ? 'text-[#EAF2F8]' : 'text-slate-500'}`}>
                      / {billingCycle === 'annual' ? 'año' : 'mes'}
                    </span>
                  )}
                </div>
                <ul className="mt-5 space-y-2 text-xs sm:text-sm">
                  {plan.features.map((f, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className={`mt-0.5 h-4 w-4 shrink-0 ${isPremium ? 'text-emerald-300' : 'text-[#2875B9]'}`} />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent && mySub?.status === 'active'}
                onClick={() => setCheckoutPlan(plan)}
                className={`mt-6 w-full rounded-2xl py-3 text-sm font-extrabold transition disabled:opacity-60 ${
                  isPremium
                    ? 'bg-white text-[#123C68] hover:bg-[#EAF2F8]'
                    : 'bg-[#123C68] text-white hover:bg-[#2875B9]'
                }`}
              >
                {isCurrent
                  ? 'Plan actual activo'
                  : isPremium
                  ? 'Actualizar a Plan Premium'
                  : 'Cambiar a Plan Básico'}
              </button>
            </div>
          );
        })}
      </div>

      {/* Historial de pagos de suscripción */}
      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="text-base font-extrabold text-[#123C68]">Historial de cobros y comprobantes de suscripción</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F7FA] text-slate-500">
              <tr>
                <th className="px-4 py-3 font-bold">Fecha</th>
                <th className="px-4 py-3 font-bold">Plan / Ciclo</th>
                <th className="px-4 py-3 font-bold">Monto</th>
                <th className="px-4 py-3 font-bold">Método</th>
                <th className="px-4 py-3 font-bold">Estado</th>
                <th className="px-4 py-3 font-bold">Notas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mySubPayments.map((sp) => (
                <tr key={sp.id}>
                  <td className="px-4 py-3 text-slate-500">{formatDateTime(sp.created_at)}</td>
                  <td className="px-4 py-3 font-bold capitalize text-[#123C68]">
                    {sp.plan_code} ({sp.billing_cycle === 'annual' ? 'Anual' : 'Mensual'})
                  </td>
                  <td className="px-4 py-3 font-bold text-[#2875B9]">
                    {formatCurrency(sp.amount, snapshot.app_settings)}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{sp.payment_method}</td>
                  <td className="px-4 py-3">
                    <Badge tone={toneFromStatus(sp.status)}>
                      {PAYMENT_STATUS_LABELS[sp.status as keyof typeof PAYMENT_STATUS_LABELS] || sp.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-slate-600">{sp.notes || '—'}</td>
                </tr>
              ))}
              {mySubPayments.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                    No has registrado pagos de suscripción todavía.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Checkout administrativo de suscripción */}
      <Modal
        open={Boolean(checkoutPlan)}
        onClose={() => setCheckoutPlan(null)}
        title={checkoutPlan ? `Suscripción: ${checkoutPlan.name}` : ''}
        subtitle={
          checkoutPlan
            ? `${billingCycle === 'annual' ? 'Ciclo Anual' : 'Ciclo Mensual'} — ${formatCurrency(
                billingCycle === 'annual' ? checkoutPlan.annual_price : checkoutPlan.monthly_price,
                snapshot.app_settings
              )}`
            : ''
        }
      >
        {checkoutPlan && (
          <form onSubmit={handleCheckout} className="space-y-4">
            <div className="rounded-xl bg-[#EAF2F8] p-3 text-xs text-[#123C68]">
              Registro administrativo de suscripción: adjunta tu comprobante o referencia de pago y el Administrador General activará el plan tras validarlo.
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Método de pago</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option>Transferencia bancaria</option>
                <option>Pago móvil</option>
                <option>Depósito / Efectivo</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Comprobante (imagen opcional)</label>
              <label className="mt-1 flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 p-3 text-xs text-slate-600 hover:bg-[#F4F7FA]">
                <Upload className="h-4 w-4 text-[#2875B9]" />
                <span>{receiptFile ? receiptFile.name : 'Seleccionar archivo de comprobante...'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setReceiptFile(e.target.files?.[0] || null)}
                />
              </label>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Número de referencia / nota</label>
              <input
                type="text"
                required={(billingCycle === 'annual' ? checkoutPlan.annual_price : checkoutPlan.monthly_price) > 0}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej. Ref #884920 - Banco Nacional"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-[#123C68] py-3 text-sm font-bold text-white hover:bg-[#2875B9]"
            >
              {busy ? 'Enviando...' : 'Confirmar solicitud de plan'}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
};

import React, { useState } from 'react';
import { CheckCircle2, Plus, Wallet } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { dataService } from '../../services/dataService';
import type { Payment, PaymentStatus } from '../../types/domain';
import { formatCurrency, formatDate, PAYMENT_STATUS_LABELS } from '../../utils/formatters';

export const OwnerPaymentsPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [filterStatus, setFilterStatus] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [selectedRentalId, setSelectedRentalId] = useState('');
  const [concept, setConcept] = useState('Mensualidad de alquiler');
  const [periodMonth, setPeriodMonth] = useState(new Date().toISOString().slice(0, 7));
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [amount, setAmount] = useState('260');
  const [paidAt, setPaidAt] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Transferencia bancaria');
  const [status, setStatus] = useState<PaymentStatus>('pendiente');
  const [notes, setNotes] = useState('');
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  if (!snapshot || !currentUser) return null;

  const myRentals = snapshot.rentals.filter((rt) => rt.owner_id === currentUser.id && rt.status === 'activo');
  const myPayments = snapshot.payments.filter(
    (p) => p.owner_id === currentUser.id && (!filterStatus || p.status === filterStatus)
  );

  const openCreate = () => {
    setEditingPayment(null);
    const first = myRentals[0];
    setSelectedRentalId(first?.id || '');
    setConcept(`Mensualidad ${new Date().toISOString().slice(0, 7)}`);
    setPeriodMonth(new Date().toISOString().slice(0, 7));
    setDueDate(new Date().toISOString().slice(0, 10));
    setAmount(String(first?.monthly_rent || 250));
    setPaidAt('');
    setPaymentMethod('Transferencia bancaria');
    setStatus('pendiente');
    setNotes('');
    setReceiptFile(null);
    setModalOpen(true);
  };

  const openEdit = (p: Payment) => {
    setEditingPayment(p);
    setSelectedRentalId(p.rental_id || '');
    setConcept(p.concept);
    setPeriodMonth(p.period_month);
    setDueDate(p.due_date);
    setAmount(String(p.amount));
    setPaidAt(p.paid_at || '');
    setPaymentMethod(p.payment_method);
    setStatus(p.status);
    setNotes(p.notes);
    setReceiptFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const rental = myRentals.find((r) => r.id === selectedRentalId) || myRentals[0];
    if (!editingPayment && !rental) {
      notify('Necesitas al menos un alquiler activo para registrar una mensualidad.', 'error');
      return;
    }
    setBusy(true);
    try {
      let receiptUrl = editingPayment?.receipt_url || '';
      if (receiptFile) {
        receiptUrl = await dataService.uploadFile('payment-receipts', currentUser.id, receiptFile);
      }
      await dataService.savePayment(currentUser.id, {
        id: editingPayment?.id,
        rentalId: editingPayment ? editingPayment.rental_id : rental!.id,
        residenceId: editingPayment ? editingPayment.residence_id : rental!.residence_id,
        roomId: editingPayment ? editingPayment.room_id : rental!.room_id,
        studentId: editingPayment ? editingPayment.student_id : rental!.student_id,
        concept,
        periodMonth,
        dueDate,
        amount: Number(amount) || 0,
        paidAt: paidAt || (status === 'pagado' ? new Date().toISOString().slice(0, 10) : null),
        paymentMethod,
        receiptUrl,
        status,
        notes,
      });
      await refresh();
      setModalOpen(false);
      notify('Registro de pago guardado correctamente.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error guardando pago.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const quickMarkPaid = async (p: Payment) => {
    await dataService.savePayment(currentUser.id, {
      id: p.id,
      rentalId: p.rental_id,
      residenceId: p.residence_id,
      roomId: p.room_id,
      studentId: p.student_id,
      concept: p.concept,
      periodMonth: p.period_month,
      dueDate: p.due_date,
      amount: p.amount,
      paidAt: p.paid_at || new Date().toISOString().slice(0, 10),
      paymentMethod: p.payment_method,
      receiptUrl: p.receipt_url,
      status: 'pagado',
      notes: p.notes,
    });
    await refresh();
    notify('Pago verificado y marcado como Pagado.', 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#123C68]">Control de Pagos y Alquileres</h1>
          <p className="text-xs text-slate-500">
            Registros administrativos de mensualidades, fechas de vencimiento y verificación de comprobantes
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="">Todos los estados</option>
            {Object.entries(PAYMENT_STATUS_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={myRentals.length === 0}
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#123C68] px-4 py-2 text-xs font-bold text-white hover:bg-[#2875B9] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" /> Registrar mensualidad
          </button>
        </div>
      </div>

      <div className="rounded-2xl border border-[#2875B9]/25 bg-[#EAF2F8] px-4 py-3 text-xs text-[#123C68]">
        <strong>Aviso administrativo:</strong> Los pagos registrados aquí funcionan como control contable interno (no realizan cobros bancarios automáticos).
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F7FA] text-slate-500">
              <tr>
                <th className="px-4 py-3 font-bold">Residente</th>
                <th className="px-4 py-3 font-bold">Concepto</th>
                <th className="px-4 py-3 font-bold">Vencimiento</th>
                <th className="px-4 py-3 font-bold">Monto</th>
                <th className="px-4 py-3 font-bold">Método / Fecha pago</th>
                <th className="px-4 py-3 font-bold">Estado</th>
                <th className="px-4 py-3 font-bold">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myPayments.map((p) => {
                const st = snapshot.profiles.find((pr) => pr.id === p.student_id);
                const res = snapshot.residences.find((r) => r.id === p.residence_id);
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#123C68]">{st?.full_name || 'Residente'}</p>
                      <p className="text-[11px] text-slate-400">{res?.name}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700">{p.concept}</td>
                    <td className="px-4 py-3 text-slate-600">{formatDate(p.due_date)}</td>
                    <td className="px-4 py-3 font-bold text-[#2875B9]">
                      {formatCurrency(p.amount, snapshot.app_settings)}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{p.payment_method}</p>
                      <p className="text-[11px] text-slate-400">{p.paid_at ? formatDate(p.paid_at) : 'Sin fecha de pago'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={toneFromStatus(p.status)}>{PAYMENT_STATUS_LABELS[p.status]}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {p.status !== 'pagado' && (
                          <button
                            type="button"
                            onClick={() => quickMarkPaid(p)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Confirmar pago
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="rounded-lg bg-[#EAF2F8] px-2.5 py-1 text-[11px] font-bold text-[#123C68]"
                        >
                          Editar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {myPayments.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    <Wallet className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                    No hay pagos registrados.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingPayment ? 'Editar registro de pago' : 'Registrar mensualidad'}>
        <form onSubmit={handleSave} className="space-y-3">
          {!editingPayment && (
            <div>
              <label className="block text-xs font-bold text-slate-600">Residente / Alquiler activo</label>
              <select
                required
                value={selectedRentalId}
                onChange={(e) => {
                  setSelectedRentalId(e.target.value);
                  const found = myRentals.find((r) => r.id === e.target.value);
                  if (found) setAmount(String(found.monthly_rent));
                }}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                {myRentals.map((rt) => {
                  const st = snapshot.profiles.find((p) => p.id === rt.student_id);
                  const rm = snapshot.rooms.find((r) => r.id === rt.room_id);
                  return (
                    <option key={rt.id} value={rt.id}>
                      {st?.full_name} — Hab. #{rm?.code}
                    </option>
                  );
                })}
              </select>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600">Concepto</label>
              <input
                type="text"
                required
                value={concept}
                onChange={(e) => setConcept(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Mes (AAAA-MM)</label>
              <input
                type="month"
                required
                value={periodMonth}
                onChange={(e) => setPeriodMonth(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-slate-600">Monto</label>
              <input
                type="number"
                required
                min="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Vencimiento</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Fecha pago</label>
              <input
                type="date"
                value={paidAt}
                onChange={(e) => setPaidAt(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600">Método de pago</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option>Transferencia bancaria</option>
                <option>Efectivo</option>
                <option>Pago móvil</option>
                <option>Por confirmar</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Estado</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as PaymentStatus)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="pendiente">Pendiente</option>
                <option value="pagado">Pagado</option>
                <option value="en_verificacion">En verificación</option>
                <option value="vencido">Vencido</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Comprobante opcional</label>
            <input type="file" accept="image/*" onChange={(e) => setReceiptFile(e.target.files?.[0] || null)} className="mt-1 text-xs" />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Notas administrativas</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs" />
          </div>

          <button type="submit" disabled={busy} className="w-full rounded-xl bg-[#123C68] py-2.5 text-sm font-bold text-white">
            {busy ? 'Guardando...' : 'Guardar registro'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

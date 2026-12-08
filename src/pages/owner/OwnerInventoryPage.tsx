import React, { useState } from 'react';
import { AlertCircle, ArrowLeftRight, History, Package, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { dataService } from '../../services/dataService';
import type { InventoryCategory, InventoryItem, InventoryMovementType, InventoryStatus } from '../../types/domain';
import {
  formatDate,
  formatDateTime,
  INVENTORY_CATEGORY_LABELS,
  INVENTORY_STATUS_LABELS,
} from '../../utils/formatters';

export const OwnerInventoryPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [filterResId, setFilterResId] = useState('');
  const [filterCat, setFilterCat] = useState('');

  // Modal nuevo artículo
  const [createOpen, setCreateOpen] = useState(false);
  const [residenceId, setResidenceId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState<InventoryCategory>('mobiliario');
  const [quantity, setQuantity] = useState('1');
  const [minQuantity, setMinQuantity] = useState('1');
  const [location, setLocation] = useState('Área común');
  const [status, setStatus] = useState<InventoryStatus>('disponible');
  const [observations, setObservations] = useState('');

  // Modal movimiento
  const [movItem, setMovItem] = useState<InventoryItem | null>(null);
  const [movType, setMovType] = useState<InventoryMovementType>('entrada');
  const [movAmount, setMovAmount] = useState('1');
  const [movReason, setMovReason] = useState('');
  const [busy, setBusy] = useState(false);

  if (!snapshot || !currentUser) return null;

  const myResidences = snapshot.residences.filter((r) => r.owner_id === currentUser.id);
  const myResIds = new Set(myResidences.map((r) => r.id));

  const myItems = snapshot.inventory_items.filter(
    (it) =>
      myResIds.has(it.residence_id) &&
      (!filterResId || it.residence_id === filterResId) &&
      (!filterCat || it.category === filterCat)
  );
  const myMovements = snapshot.inventory_movements.filter((m) => myResIds.has(m.residence_id));

  const alerts = myItems.filter(
    (it) => it.quantity <= it.min_quantity || it.status === 'agotado' || it.status === 'danado' || it.status === 'bajo_inventario'
  );

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!residenceId) return;
    setBusy(true);
    try {
      await dataService.createInventoryItem(currentUser.id, {
        residenceId,
        roomId: roomId || null,
        name,
        category,
        quantity: Number(quantity) || 0,
        minQuantity: Number(minQuantity) || 0,
        location,
        status,
        observations,
      });
      await refresh();
      setCreateOpen(false);
      setName('');
      setObservations('');
      notify('Artículo registrado en el inventario.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error registrando artículo.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleMovement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movItem) return;
    setBusy(true);
    try {
      await dataService.recordInventoryMovement(currentUser.id, {
        itemId: movItem.id,
        movementType: movType,
        amount: Number(movAmount) || 0,
        reason: movReason,
      });
      await refresh();
      setMovItem(null);
      setMovReason('');
      notify('Movimiento registrado e inventario actualizado.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo registrar el movimiento.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#123C68]">Módulo de Inventario</h1>
          <p className="text-xs text-slate-500">Controla bienes por residencia, movimientos y alertas de stock mínimo</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            value={filterResId}
            onChange={(e) => setFilterResId(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="">Todas mis residencias</option>
            {myResidences.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <select
            value={filterCat}
            onChange={(e) => setFilterCat(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
          >
            <option value="">Todas las categorías</option>
            {Object.entries(INVENTORY_CATEGORY_LABELS).map(([k, lbl]) => (
              <option key={k} value={k}>
                {lbl}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={myResidences.length === 0}
            onClick={() => {
              setResidenceId(myResidences[0]?.id || '');
              setRoomId('');
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#123C68] px-4 py-2 text-xs font-bold text-white hover:bg-[#2875B9]"
          >
            <Plus className="h-4 w-4" /> Nuevo artículo
          </button>
        </div>
      </div>

      {alerts.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="flex items-center gap-2 text-sm font-extrabold text-amber-900">
            <AlertCircle className="h-4 w-4" /> Alertas automáticas de inventario ({alerts.length})
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {alerts.map((al) => (
              <span key={al.id} className="rounded-xl border border-amber-300 bg-white px-3 py-1 text-xs text-amber-900">
                <strong>{al.name}</strong>: {al.quantity} / mín. {al.min_quantity} ({INVENTORY_STATUS_LABELS[al.status]})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Tabla artículos */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F7FA] text-slate-500">
              <tr>
                <th className="px-4 py-3 font-bold">Artículo</th>
                <th className="px-4 py-3 font-bold">Categoría</th>
                <th className="px-4 py-3 font-bold">Residencia / Ubicación</th>
                <th className="px-4 py-3 font-bold">Cant. / Mín.</th>
                <th className="px-4 py-3 font-bold">Estado</th>
                <th className="px-4 py-3 font-bold">Últ. revisión</th>
                <th className="px-4 py-3 font-bold">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myItems.map((it) => {
                const res = myResidences.find((r) => r.id === it.residence_id);
                return (
                  <tr key={it.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#123C68]">{it.name}</p>
                      {it.observations && <p className="text-[11px] text-slate-500">{it.observations}</p>}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{INVENTORY_CATEGORY_LABELS[it.category]}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {res?.name} • {it.location}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#123C68]">
                      {it.quantity} <span className="font-normal text-slate-400">/ mín {it.min_quantity}</span>
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={toneFromStatus(it.status)}>{INVENTORY_STATUS_LABELS[it.status]}</Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{formatDate(it.last_reviewed_at)}</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          setMovItem(it);
                          setMovType('entrada');
                          setMovAmount('1');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2F8] px-2.5 py-1 font-bold text-[#123C68] hover:bg-[#2875B9] hover:text-white"
                      >
                        <ArrowLeftRight className="h-3 w-3" /> Movimiento
                      </button>
                    </td>
                  </tr>
                );
              })}
              {myItems.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                    <Package className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                    Sin artículos registrados en inventario.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historial de movimientos */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <h2 className="mb-3 flex items-center gap-2 text-base font-extrabold text-[#123C68]">
          <History className="h-4 w-4 text-[#2875B9]" /> Historial de movimientos de inventario
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F7FA] text-slate-500">
              <tr>
                <th className="px-3 py-2 font-bold">Fecha</th>
                <th className="px-3 py-2 font-bold">Artículo</th>
                <th className="px-3 py-2 font-bold">Movimiento</th>
                <th className="px-3 py-2 font-bold">Cambio</th>
                <th className="px-3 py-2 font-bold">Motivo</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myMovements.slice(0, 15).map((m) => {
                const it = snapshot.inventory_items.find((i) => i.id === m.item_id);
                return (
                  <tr key={m.id}>
                    <td className="px-3 py-2 text-slate-500">{formatDateTime(m.created_at)}</td>
                    <td className="px-3 py-2 font-semibold text-[#123C68]">{it?.name || m.item_id}</td>
                    <td className="px-3 py-2 capitalize font-semibold">{m.movement_type}</td>
                    <td className="px-3 py-2 font-mono">
                      {m.previous_quantity} → <strong>{m.new_quantity}</strong> ({m.quantity_delta >= 0 ? `+${m.quantity_delta}` : m.quantity_delta})
                    </td>
                    <td className="px-3 py-2 text-slate-600">{m.reason}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Nuevo Artículo */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Registrar bien en inventario">
        <form onSubmit={handleCreateItem} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600">Residencia</label>
              <select
                required
                value={residenceId}
                onChange={(e) => setResidenceId(e.target.value)}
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
              <label className="block text-xs font-bold text-slate-600">Habitación (opcional)</label>
              <select
                value={roomId}
                onChange={(e) => setRoomId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">Área común / general</option>
                {snapshot.rooms
                  .filter((rm) => rm.residence_id === residenceId)
                  .map((rm) => (
                    <option key={rm.id} value={rm.id}>
                      #{rm.code} — {rm.name}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600">Nombre del artículo</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as InventoryCategory)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {Object.entries(INVENTORY_CATEGORY_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-slate-600">Cantidad</label>
              <input
                type="number"
                min="0"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Stock mínimo alerta</label>
              <input
                type="number"
                min="0"
                required
                value={minQuantity}
                onChange={(e) => setMinQuantity(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Estado inicial</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as InventoryStatus)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {Object.entries(INVENTORY_STATUS_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Ubicación exacta</label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Observaciones</label>
            <textarea
              rows={2}
              value={observations}
              onChange={(e) => setObservations(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2 text-xs"
            />
          </div>

          <button type="submit" disabled={busy} className="w-full rounded-xl bg-[#123C68] py-2.5 text-sm font-bold text-white">
            {busy ? 'Guardando...' : 'Guardar artículo'}
          </button>
        </form>
      </Modal>

      {/* Modal Movimiento */}
      <Modal
        open={Boolean(movItem)}
        onClose={() => setMovItem(null)}
        title={movItem ? `Movimiento: ${movItem.name}` : ''}
        subtitle={movItem ? `Cantidad actual: ${movItem.quantity} (Mínimo: ${movItem.min_quantity})` : ''}
      >
        <form onSubmit={handleMovement} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-600">Tipo de movimiento</label>
            <select
              value={movType}
              onChange={(e) => setMovType(e.target.value as InventoryMovementType)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="entrada">Entrada (+)</option>
              <option value="reposicion">Reposición (+)</option>
              <option value="salida">Salida (-)</option>
              <option value="consumo">Consumo (-)</option>
              <option value="dano">Daño (-)</option>
              <option value="ajuste">Ajuste exacto (=)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600">
              {movType === 'ajuste' ? 'Nueva cantidad total' : 'Cantidad del movimiento'}
            </label>
            <input
              type="number"
              min="0"
              required
              value={movAmount}
              onChange={(e) => setMovAmount(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-600">Motivo / observación</label>
            <input
              type="text"
              required
              value={movReason}
              onChange={(e) => setMovReason(e.target.value)}
              placeholder="Ej. Reposición mensual de cilindros"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-[#2875B9] py-2.5 text-sm font-bold text-white">
            {busy ? 'Aplicando...' : 'Registrar movimiento'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

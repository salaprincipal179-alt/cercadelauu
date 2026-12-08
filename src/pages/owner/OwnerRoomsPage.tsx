import React, { useState } from 'react';
import { BedDouble, Edit3, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { dataService } from '../../services/dataService';
import type { Room, RoomStatus, RoomType } from '../../types/domain';
import { formatCurrency, ROOM_STATUS_LABELS } from '../../utils/formatters';

export const OwnerRoomsPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [filterResId, setFilterResId] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [residenceId, setResidenceId] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [roomType, setRoomType] = useState<RoomType>('individual');
  const [capacity, setCapacity] = useState('1');
  const [price, setPrice] = useState('250');
  const [status, setStatus] = useState<RoomStatus>('disponible');
  const [description, setDescription] = useState('');
  const [amenities, setAmenities] = useState('Cama, Escritorio, Clóset');
  const [photos, setPhotos] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  if (!snapshot || !currentUser) return null;

  const myResidences = snapshot.residences.filter((r) => r.owner_id === currentUser.id);
  const myResIds = new Set(myResidences.map((r) => r.id));
  const myRooms = snapshot.rooms.filter(
    (rm) => myResIds.has(rm.residence_id) && (!filterResId || rm.residence_id === filterResId)
  );

  const openCreate = () => {
    setEditingId(undefined);
    setResidenceId(myResidences[0]?.id || '');
    setCode('');
    setName('');
    setRoomType('individual');
    setCapacity('1');
    setPrice('250');
    setStatus('disponible');
    setDescription('');
    setAmenities('Cama, Escritorio, Clóset');
    setPhotos([]);
    setModalOpen(true);
  };

  const openEdit = (rm: Room) => {
    setEditingId(rm.id);
    setResidenceId(rm.residence_id);
    setCode(rm.code);
    setName(rm.name);
    setRoomType(rm.room_type);
    setCapacity(String(rm.capacity));
    setPrice(String(rm.price));
    setStatus(rm.status);
    setDescription(rm.description);
    setAmenities(rm.amenities.join(', '));
    setPhotos(rm.photos);
    setModalOpen(true);
  };

  const handlePhotoUpload = async (files: FileList | null) => {
    if (!files) return;
    const urls: string[] = [];
    for (const f of Array.from(files)) {
      urls.push(await dataService.uploadFile('room-photos', currentUser.id, f));
    }
    setPhotos((prev) => [...prev, ...urls]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!residenceId) return;
    setSaving(true);
    try {
      await dataService.saveRoom(currentUser.id, {
        id: editingId,
        residence_id: residenceId,
        code: code.trim(),
        name: name.trim(),
        room_type: roomType,
        capacity: Number(capacity) || 1,
        price: Number(price) || 0,
        description: description.trim(),
        photos:
          photos.length > 0
            ? photos
            : ['https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=900&q=80'],
        status,
        amenities: amenities
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      await refresh();
      setModalOpen(false);
      notify(editingId ? 'Habitación actualizada.' : 'Habitación publicada.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error guardando habitación.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#123C68]">Administración de Habitaciones</h1>
          <p className="text-xs text-slate-500">Gestiona disponibilidad, precios, capacidad e inventario asociado</p>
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
          <button
            type="button"
            disabled={myResidences.length === 0}
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#123C68] px-4 py-2 text-xs font-bold text-white hover:bg-[#2875B9] disabled:opacity-50"
          >
            <Plus className="h-4 w-4" /> Nueva habitación
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F4F7FA] text-slate-500">
              <tr>
                <th className="px-4 py-3 font-bold">Código / Nombre</th>
                <th className="px-4 py-3 font-bold">Residencia</th>
                <th className="px-4 py-3 font-bold">Tipo / Cap.</th>
                <th className="px-4 py-3 font-bold">Precio</th>
                <th className="px-4 py-3 font-bold">Estado</th>
                <th className="px-4 py-3 font-bold">Residente asignado</th>
                <th className="px-4 py-3 font-bold">Inventario</th>
                <th className="px-4 py-3 font-bold">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {myRooms.map((rm) => {
                const res = myResidences.find((r) => r.id === rm.residence_id);
                const resident = snapshot.residents.find(
                  (rd) => rd.room_id === rm.id && rd.rental_status === 'activo'
                );
                const invCount = snapshot.inventory_items.filter((i) => i.room_id === rm.id).length;
                return (
                  <tr key={rm.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-[#123C68]">#{rm.code} — {rm.name}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{res?.name}</td>
                    <td className="px-4 py-3 capitalize text-slate-600">
                      {rm.room_type} ({rm.capacity})
                    </td>
                    <td className="px-4 py-3 font-bold text-[#2875B9]">
                      {formatCurrency(rm.price, snapshot.app_settings)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={toneFromStatus(rm.status)}>{ROOM_STATUS_LABELS[rm.status]}</Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{resident?.full_name || 'Sin asignar'}</td>
                    <td className="px-4 py-3 text-slate-600">{invCount} bien(es)</td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => openEdit(rm)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#EAF2F8] px-2.5 py-1 font-bold text-[#123C68] hover:bg-[#2875B9] hover:text-white"
                      >
                        <Edit3 className="h-3 w-3" /> Editar
                      </button>
                    </td>
                  </tr>
                );
              })}
              {myRooms.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-slate-500">
                    <BedDouble className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                    No hay habitaciones registradas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Editar habitación' : 'Nueva habitación'}>
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-600">Residencia</label>
            <select
              required
              value={residenceId}
              onChange={(e) => setResidenceId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {myResidences.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600">Código o número</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Ej. 104"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Nombre</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Habitación Individual Sol"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-slate-600">Tipo</label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value as RoomType)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="individual">Individual</option>
                <option value="compartida">Compartida</option>
                <option value="estudio">Estudio</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Capacidad</label>
              <input
                type="number"
                min="1"
                required
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Precio mensual</label>
              <input
                type="number"
                min="0"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Estado</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as RoomStatus)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="disponible">Disponible</option>
              <option value="ocupada">Ocupada</option>
              <option value="reservada">Reservada</option>
              <option value="mantenimiento">En mantenimiento</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Descripción</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Mobiliario / Equipamiento (comas)</label>
            <input
              type="text"
              value={amenities}
              onChange={(e) => setAmenities(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Fotografías</label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handlePhotoUpload(e.target.files)}
              className="mt-1 w-full text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-[#123C68] py-2.5 text-sm font-bold text-white"
          >
            {saving ? 'Guardando...' : 'Guardar habitación'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

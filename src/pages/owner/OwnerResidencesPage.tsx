import React, { useState } from 'react';
import { Building2, Crown, Edit3, Eye, EyeOff, MapPin, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { ResidenceMap } from '../../components/map/ResidenceMap';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { ImageWithFallback } from '../../components/ui/ImageWithFallback';
import { Modal } from '../../components/ui/Modal';
import { dataService } from '../../services/dataService';
import type { GenderPolicy, Residence, ResidenceServicesFlags } from '../../types/domain';
import { formatCurrency } from '../../utils/formatters';

const DEFAULT_SERVICES: ResidenceServicesFlags = {
  agua: true,
  gas: true,
  electricidad: true,
  internet: true,
  mobiliario: true,
  lavadora: false,
  cocina: true,
};

export const OwnerResidencesPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('Ciudad Universitaria');
  const [latitude, setLatitude] = useState(4.639);
  const [longitude, setLongitude] = useState(-74.081);
  const [genderPolicy, setGenderPolicy] = useState<GenderPolicy>('mixta');
  const [basePrice, setBasePrice] = useState('250');
  const [nearestUniId, setNearestUniId] = useState('');
  const [services, setServices] = useState<ResidenceServicesFlags>(DEFAULT_SERVICES);
  const [amenitiesText, setAmenitiesText] = useState('Wi-Fi fibra óptica, Sala de estudio');
  const [rulesText, setRulesText] = useState('Respetar horario de descanso nocturno.\nMantener limpias las zonas comunes.');
  const [photos, setPhotos] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [saving, setSaving] = useState(false);

  if (!snapshot || !currentUser) return null;

  const myResidences = snapshot.residences.filter((r) => r.owner_id === currentUser.id);
  const mySub = snapshot.subscriptions.find((s) => s.user_id === currentUser.id);
  const activePlan = snapshot.subscription_plans.find((p) => p.code === (mySub?.plan_code || 'basic'));
  const maxResidences = activePlan?.max_residences ?? 1;
  const reachedLimit = myResidences.length >= maxResidences;

  const openCreate = () => {
    setEditingId(undefined);
    setName('');
    setDescription('');
    setAddress('');
    setNeighborhood('');
    setCity(snapshot.app_settings.city_name);
    setLatitude(snapshot.universities[0]?.latitude || 4.639);
    setLongitude(snapshot.universities[0]?.longitude || -74.081);
    setGenderPolicy('mixta');
    setBasePrice('250');
    setNearestUniId(snapshot.universities[0]?.id || '');
    setServices(DEFAULT_SERVICES);
    setAmenitiesText('Wi-Fi fibra óptica, Sala de estudio');
    setRulesText('Horario de silencio de 22:00 a 06:00.\nMantener limpias las áreas comunes.');
    setPhotos([]);
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (res: Residence) => {
    setEditingId(res.id);
    setName(res.name);
    setDescription(res.description);
    setAddress(res.address);
    setNeighborhood(res.neighborhood);
    setCity(res.city);
    setLatitude(res.latitude);
    setLongitude(res.longitude);
    setGenderPolicy(res.gender_policy);
    setBasePrice(String(res.base_price));
    setNearestUniId(res.nearest_university_id || '');
    setServices(res.services);
    setAmenitiesText(res.amenities.join(', '));
    setRulesText(res.rules.join('\n'));
    setPhotos(res.photos);
    setIsActive(res.is_active);
    setModalOpen(true);
  };

  const handlePhotoUpload = async (files: FileList | null) => {
    if (!files) return;
    try {
      const urls: string[] = [];
      for (const f of Array.from(files)) {
        const u = await dataService.uploadFile('residence-photos', currentUser.id, f);
        urls.push(u);
      }
      setPhotos((prev) => [...prev, ...urls]);
      notify(`${urls.length} fotografía(s) agregada(s).`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error subiendo fotografía.', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await dataService.saveResidence(currentUser.id, {
        id: editingId,
        name: name.trim(),
        description: description.trim(),
        address: address.trim(),
        neighborhood: neighborhood.trim(),
        city: city.trim(),
        latitude,
        longitude,
        gender_policy: genderPolicy,
        base_price: Number(basePrice) || 0,
        photos:
          photos.length > 0
            ? photos
            : ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1000&q=80'],
        services,
        amenities: amenitiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        rules: rulesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        nearest_university_id: nearestUniId || null,
        is_active: isActive,
      });
      await refresh();
      setModalOpen(false);
      notify(
        editingId
          ? 'Residencia actualizada correctamente.'
          : 'Residencia registrada. El administrador la revisará para aprobar su publicación.',
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error guardando residencia.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (res: Residence) => {
    await dataService.saveResidence(currentUser.id, {
      ...res,
      is_active: !res.is_active,
    });
    await refresh();
    notify(res.is_active ? 'Publicación desactivada.' : 'Publicación activada.', 'info');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#123C68]">Mis Residencias</h1>
          <p className="text-xs text-slate-500">Registra, ubica en el mapa y administra tus publicaciones</p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-[#123C68] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#2875B9]"
        >
          <Plus className="h-4 w-4" /> Registrar residencia
        </button>
      </div>

      {reachedLimit && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950">
          <span className="flex items-center gap-2 font-semibold">
            <Crown className="h-4 w-4 text-amber-600" />
            Has alcanzado el límite de {maxResidences} residencia(s) de tu {activePlan?.name || 'Plan Básico'}.
          </span>
          <Link
            to="/propietario/planes"
            className="rounded-xl bg-[#123C68] px-3 py-1.5 font-bold text-white hover:bg-[#2875B9]"
          >
            Mejorar a Plan Premium
          </Link>
        </div>
      )}

      {myResidences.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Building2 className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-2 text-base font-bold text-[#123C68]">Aún no has registrado residencias</p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-3 rounded-xl bg-[#2875B9] px-4 py-2 text-xs font-bold text-white"
          >
            Registrar mi primera residencia
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {myResidences.map((res) => {
            const roomsCount = snapshot.rooms.filter((rm) => rm.residence_id === res.id).length;
            return (
              <div key={res.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card">
                <div className="relative h-44">
                  <ImageWithFallback src={res.photos[0]} alt={res.name} className="h-full w-full object-cover" />
                  <div className="absolute left-3 top-3 flex gap-1.5">
                    <Badge tone={toneFromStatus(res.approval_status)}>
                      {res.approval_status === 'approved'
                        ? 'Aprobada'
                        : res.approval_status === 'pending'
                        ? 'Pendiente aprobación'
                        : 'Rechazada'}
                    </Badge>
                    <Badge tone={res.is_active ? 'green' : 'slate'}>
                      {res.is_active ? 'Publicada' : 'Oculta'}
                    </Badge>
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-[#123C68]">{res.name}</h2>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                        <MapPin className="h-3.5 w-3.5 text-[#2875B9]" /> {res.address}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-[#2875B9]">
                      {formatCurrency(res.base_price, snapshot.app_settings)}
                    </span>
                  </div>
                  {res.rejection_reason && (
                    <p className="mt-2 rounded-xl bg-red-50 p-2 text-xs text-red-800">
                      Motivo de rechazo: {res.rejection_reason}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <span className="text-xs font-semibold text-slate-600">{roomsCount} habitación(es)</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => toggleActive(res)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        {res.is_active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        {res.is_active ? 'Desactivar' : 'Activar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(res)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#EAF2F8] px-3 py-1.5 text-xs font-bold text-[#123C68] hover:bg-[#2875B9] hover:text-white"
                      >
                        <Edit3 className="h-3.5 w-3.5" /> Editar
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Editar residencia' : 'Registrar nueva residencia'}
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600">Nombre de la residencia</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Precio base mensual</label>
              <input
                type="number"
                required
                min="0"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-bold text-slate-600">Política de residencia</label>
              <select
                value={genderPolicy}
                onChange={(e) => setGenderPolicy(e.target.value as GenderPolicy)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="mixta">Mixta</option>
                <option value="femenina">Femenina</option>
                <option value="masculina">Masculina</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Universidad cercana</label>
              <select
                value={nearestUniId}
                onChange={(e) => setNearestUniId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="">Seleccionar...</option>
                {snapshot.universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.short_name} — {u.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Barrio / Sector</label>
              <input
                type="text"
                required
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600">Dirección exacta</label>
              <input
                type="text"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Ciudad</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Descripción</label>
            <textarea
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600">
              Ubicación en mapa (Lat: {latitude}, Lng: {longitude})
            </label>
            <ResidenceMap
              residences={[]}
              universities={snapshot.universities}
              heightClass="h-52"
              pickerCoords={{ lat: latitude, lng: longitude }}
              onPickCoords={(lat, lng) => {
                setLatitude(lat);
                setLongitude(lng);
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Servicios incluidos</label>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {(Object.keys(DEFAULT_SERVICES) as Array<keyof ResidenceServicesFlags>).map((k) => (
                <label key={k} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs capitalize">
                  <input
                    type="checkbox"
                    checked={services[k]}
                    onChange={(e) => setServices((prev) => ({ ...prev, [k]: e.target.checked }))}
                    className="accent-[#2875B9]"
                  />
                  {k}
                </label>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-slate-600">Equipamiento (separado por comas)</label>
              <input
                type="text"
                value={amenitiesText}
                onChange={(e) => setAmenitiesText(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600">Subir fotografías</label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handlePhotoUpload(e.target.files)}
                className="mt-1 w-full text-xs"
              />
              {photos.length > 0 && <p className="mt-1 text-[11px] text-emerald-700">{photos.length} foto(s) cargada(s)</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-600">Normas (una por línea)</label>
            <textarea
              rows={3}
              value={rulesText}
              onChange={(e) => setRulesText(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 p-2.5 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-[#123C68] py-2.5 text-sm font-bold text-white hover:bg-[#2875B9]"
          >
            {saving ? 'Guardando...' : editingId ? 'Guardar cambios' : 'Registrar residencia'}
          </button>
        </form>
      </Modal>
    </div>
  );
};

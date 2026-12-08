import React, { useMemo, useState } from 'react';
import { Filter, Heart, List, MapPin, RotateCcw, Search } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { ResidenceMap } from '../../components/map/ResidenceMap';
import { Badge } from '../../components/ui/Badge';
import { ImageWithFallback } from '../../components/ui/ImageWithFallback';
import type { GenderPolicy, ResidenceServicesFlags, RoomType } from '../../types/domain';
import { calculateDistanceKm, formatCurrency, formatDistance } from '../../utils/formatters';
import { dataService } from '../../services/dataService';

const SERVICE_FILTER_OPTIONS: Array<{ key: keyof ResidenceServicesFlags; label: string }> = [
  { key: 'agua', label: 'Agua' },
  { key: 'gas', label: 'Gas' },
  { key: 'electricidad', label: 'Electricidad' },
  { key: 'internet', label: 'Internet' },
  { key: 'mobiliario', label: 'Mobiliario' },
  { key: 'lavadora', label: 'Lavadora' },
  { key: 'cocina', label: 'Cocina' },
];

export const SearchResidencesPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState<'lista' | 'mapa'>(
    params.get('vista') === 'mapa' ? 'mapa' : 'lista'
  );
  const [query, setQuery] = useState(params.get('q') || '');
  const [universityId, setUniversityId] = useState(params.get('uni') || '');
  const [location, setLocation] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [roomType, setRoomType] = useState<'' | RoomType>((params.get('tipo') as RoomType) || '');
  const [genderPolicy, setGenderPolicy] = useState<'' | GenderPolicy>(
    (params.get('politica') as GenderPolicy) || ''
  );
  const [onlyAvailable, setOnlyAvailable] = useState(true);
  const [services, setServices] = useState<Array<keyof ResidenceServicesFlags>>([]);

  if (!snapshot) return null;

  const approvedResidences = snapshot.residences.filter(
    (r) => r.approval_status === 'approved' && r.is_active
  );

  const selectedUniversity =
    snapshot.universities.find((u) => u.id === universityId) || snapshot.universities[0] || null;

  const myFavorites = new Set(
    currentUser
      ? snapshot.favorites.filter((f) => f.student_id === currentUser.id).map((f) => f.residence_id)
      : []
  );

  const filtered = useMemo(() => {
    return approvedResidences
      .filter((res) => {
        const resRooms = snapshot.rooms.filter((rm) => rm.residence_id === res.id);
        const availRooms = resRooms.filter((rm) => rm.status === 'disponible');

        if (onlyAvailable && availRooms.length === 0) return false;
        if (genderPolicy && res.gender_policy !== genderPolicy) return false;
        if (roomType && !resRooms.some((rm) => rm.room_type === roomType && (!onlyAvailable || rm.status === 'disponible'))) {
          return false;
        }
        if (minPrice && res.base_price < Number(minPrice)) return false;
        if (maxPrice && res.base_price > Number(maxPrice)) return false;
        if (universityId && res.nearest_university_id !== universityId) {
          // También incluir si está dentro de 3 km de esa universidad
          const uni = snapshot.universities.find((u) => u.id === universityId);
          if (!uni || calculateDistanceKm(res.latitude, res.longitude, uni.latitude, uni.longitude) > 3) {
            return false;
          }
        }
        if (location.trim()) {
          const loc = location.trim().toLowerCase();
          const matchLoc =
            res.address.toLowerCase().includes(loc) ||
            res.neighborhood.toLowerCase().includes(loc) ||
            res.city.toLowerCase().includes(loc);
          if (!matchLoc) return false;
        }
        if (query.trim()) {
          const q = query.trim().toLowerCase();
          const matchQ =
            res.name.toLowerCase().includes(q) ||
            res.description.toLowerCase().includes(q) ||
            res.address.toLowerCase().includes(q) ||
            res.neighborhood.toLowerCase().includes(q);
          if (!matchQ) return false;
        }
        for (const srv of services) {
          if (!res.services[srv]) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (!selectedUniversity) return 0;
        const da = calculateDistanceKm(a.latitude, a.longitude, selectedUniversity.latitude, selectedUniversity.longitude);
        const db = calculateDistanceKm(b.latitude, b.longitude, selectedUniversity.latitude, selectedUniversity.longitude);
        return da - db;
      });
  }, [
    approvedResidences,
    snapshot.rooms,
    snapshot.universities,
    onlyAvailable,
    genderPolicy,
    roomType,
    minPrice,
    maxPrice,
    universityId,
    location,
    query,
    services,
    selectedUniversity,
  ]);

  const resetFilters = () => {
    setQuery('');
    setUniversityId('');
    setLocation('');
    setMinPrice('');
    setMaxPrice('');
    setRoomType('');
    setGenderPolicy('');
    setOnlyAvailable(false);
    setServices([]);
  };

  const toggleService = (key: keyof ResidenceServicesFlags) => {
    setServices((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const handleToggleFav = async (resId: string) => {
    if (!currentUser) {
      navigate('/auth?tab=login');
      return;
    }
    const added = await dataService.toggleFavorite(currentUser.id, resId);
    await refresh();
    notify(added ? 'Guardado en favoritos.' : 'Quitado de favoritos.', 'info');
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-4">
      {/* Header & View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#123C68]">Buscador de Residencias</h1>
          <p className="text-xs text-slate-500">
            {filtered.length} residencia(s) encontrada(s) • Filtra por universidad, precio, tipo y servicios
          </p>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1">
          <button
            type="button"
            onClick={() => setViewMode('lista')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              viewMode === 'lista' ? 'bg-[#123C68] text-white' : 'text-slate-600'
            }`}
          >
            <List className="h-4 w-4" /> Lista
          </button>
          <button
            type="button"
            onClick={() => setViewMode('mapa')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              viewMode === 'mapa' ? 'bg-[#123C68] text-white' : 'text-slate-600'
            }`}
          >
            <MapPin className="h-4 w-4" /> Mapa
          </button>
        </div>
      </div>

      {/* Filters Panel */}
      <div className="yummy-card rounded-3xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#123C68]">
            <Filter className="h-4 w-4 text-[#2875B9]" /> Filtros de búsqueda
          </span>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#2875B9] hover:underline"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Limpiar filtros
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nombre o palabra clave..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#2875B9]"
            />
          </div>

          <select
            value={universityId}
            onChange={(e) => setUniversityId(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2875B9]"
          >
            <option value="">Todas las universidades</option>
            {snapshot.universities.map((u) => (
              <option key={u.id} value={u.id}>
                {u.short_name} — {u.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Ubicación / Barrio..."
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2875B9]"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Precio mín."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2875B9]"
            />
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Precio máx."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2875B9]"
            />
          </div>

          <select
            value={roomType}
            onChange={(e) => setRoomType(e.target.value as '' | RoomType)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2875B9]"
          >
            <option value="">Cualquier tipo de habitación</option>
            <option value="individual">Habitación individual</option>
            <option value="compartida">Habitación compartida</option>
            <option value="estudio">Estudio</option>
          </select>

          <select
            value={genderPolicy}
            onChange={(e) => setGenderPolicy(e.target.value as '' | GenderPolicy)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#2875B9]"
          >
            <option value="">Cualquier residencia (M/F/Mixta)</option>
            <option value="mixta">Residencia Mixta</option>
            <option value="femenina">Residencia Femenina</option>
            <option value="masculina">Residencia Masculina</option>
          </select>

          <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 sm:col-span-2">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="h-4 w-4 rounded accent-[#2875B9]"
            />
            Solo con habitaciones disponibles
          </label>
        </div>

        {/* Service chips */}
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
          <span className="text-xs font-bold text-slate-500">Servicios:</span>
          {SERVICE_FILTER_OPTIONS.map((opt) => {
            const active = services.includes(opt.key);
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => toggleService(opt.key)}
                className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                  active
                    ? 'border-[#2875B9] bg-[#2875B9] text-white'
                    : 'border-slate-200 bg-[#F4F7FA] text-slate-600 hover:border-[#2875B9]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results: Map or List */}
      {viewMode === 'mapa' ? (
        <ResidenceMap
          residences={filtered}
          universities={snapshot.universities}
          selectedUniversityId={universityId || snapshot.universities[0]?.id}
          settings={snapshot.app_settings}
          heightClass="h-[520px]"
          onSelectResidence={(id) => navigate(`/residencias/${id}`)}
        />
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-bold text-[#123C68]">No se encontraron residencias con esos criterios</p>
          <p className="mt-1 text-xs text-slate-500">Prueba ampliando el rango de precios o limpiando los filtros.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-xl bg-[#2875B9] px-4 py-2 text-xs font-bold text-white"
          >
            Mostrar todas las residencias
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((res) => {
            const avail = snapshot.rooms.filter(
              (rm) => rm.residence_id === res.id && rm.status === 'disponible'
            ).length;
            const dist = selectedUniversity
              ? calculateDistanceKm(res.latitude, res.longitude, selectedUniversity.latitude, selectedUniversity.longitude)
              : null;
            const isFav = myFavorites.has(res.id);

            return (
              <div
                key={res.id}
                className="yummy-card group flex flex-col overflow-hidden rounded-[1.75rem] hover:-translate-y-1"
              >
                <div className="relative h-48">
                  <Link to={`/residencias/${res.id}`}>
                    <ImageWithFallback src={res.photos[0]} alt={res.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  </Link>
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />
                  <button
                    type="button"
                    onClick={() => handleToggleFav(res.id)}
                    aria-label="Guardar en favoritos"
                    className={`absolute right-3 top-3 rounded-full p-2 shadow ${
                      isFav ? 'bg-red-500 text-white' : 'bg-white/90 text-slate-600'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                  <span className="absolute left-3 top-3 rounded-full bg-[#123C68]/90 px-2.5 py-0.5 text-[11px] font-bold capitalize text-white">
                    {res.gender_policy}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/residencias/${res.id}`} className="text-base font-bold text-[#123C68] hover:text-[#2875B9]">
                        {res.name}
                      </Link>
                      <span className="shrink-0 text-sm font-extrabold text-[#2875B9]">
                        {formatCurrency(res.base_price, snapshot.app_settings)}
                      </span>
                    </div>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-[#2875B9]" /> {res.address}
                    </p>
                    {dist !== null && selectedUniversity && (
                      <p className="mt-1 text-xs font-semibold text-emerald-700">
                        A {formatDistance(dist)} de {selectedUniversity.short_name}
                      </p>
                    )}
                    <div className="mt-2.5 flex flex-wrap gap-1">
                      {SERVICE_FILTER_OPTIONS.filter((o) => res.services[o.key]).map((o) => (
                        <span key={o.key} className="rounded-md bg-[#F4F7FA] px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {o.label}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <Badge tone={avail > 0 ? 'green' : 'orange'}>{avail} hab. disponibles</Badge>
                    <Link
                      to={`/residencias/${res.id}`}
                      className="rounded-xl bg-[#123C68] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#2875B9]"
                    >
                      Ver perfil
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

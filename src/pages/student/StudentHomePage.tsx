import React, { useState } from 'react';
import {
  ArrowRight,
  BedDouble,
  Building2,
  CheckCircle2,
  Crown,
  Droplets,
  Heart,
  MapPin,
  Megaphone,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  Wifi,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { ImageWithFallback } from '../../components/ui/ImageWithFallback';
import { Badge } from '../../components/ui/Badge';
import { calculateDistanceKm, formatCurrency, formatDistance } from '../../utils/formatters';
import { dataService } from '../../services/dataService';

export const StudentHomePage: React.FC = () => {
  const { currentUser, snapshot, refresh, notify } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeUniId, setActiveUniId] = useState(
    currentUser?.university_id || snapshot?.universities[0]?.id || ''
  );

  if (!snapshot || !currentUser) return null;

  const approvedResidences = snapshot.residences.filter(
    (r) => r.approval_status === 'approved' && r.is_active
  );
  const sortedResidences = [...approvedResidences].sort(
    (a, b) => Number(b.is_featured) - Number(a.is_featured)
  );
  const availableRooms = snapshot.rooms.filter(
    (rm) =>
      rm.status === 'disponible' &&
      approvedResidences.some((r) => r.id === rm.residence_id)
  );
  const activeRental = snapshot.rentals.find(
    (rt) => rt.student_id === currentUser.id && rt.status === 'activo'
  );
  const activeAnnouncements = snapshot.announcements.filter(
    (a) => a.is_active && (a.target_role === 'all' || a.target_role === 'student')
  );
  const myFavorites = new Set(
    snapshot.favorites.filter((f) => f.student_id === currentUser.id).map((f) => f.residence_id)
  );

  const studentUni =
    snapshot.universities.find((u) => u.id === activeUniId) || snapshot.universities[0];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/buscar?q=${encodeURIComponent(query)}&uni=${encodeURIComponent(activeUniId)}`);
  };

  const handleToggleFav = async (resId: string) => {
    try {
      const added = await dataService.toggleFavorite(currentUser.id, resId);
      await refresh();
      notify(added ? 'Residencia guardada en favoritos.' : 'Residencia removida de favoritos.', 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error actualizando favoritos.', 'error');
    }
  };

  const categories = [
    { label: 'Individual', query: 'tipo=individual', desc: 'Privacidad', icon: BedDouble, bg: 'bg-[#EAF2F8] text-[#2875B9]' },
    { label: 'Compartida', query: 'tipo=compartida', desc: 'Económica', icon: Users, bg: 'bg-emerald-50 text-emerald-600' },
    { label: 'Femenina', query: 'politica=femenina', desc: 'Exclusiva', icon: ShieldCheck, bg: 'bg-sky-50 text-sky-600' },
    { label: 'Masculina', query: 'politica=masculina', desc: 'Exclusiva', icon: ShieldCheck, bg: 'bg-indigo-50 text-indigo-600' },
    { label: 'Mixta', query: 'politica=mixta', desc: 'Comunidad', icon: Sparkles, bg: 'bg-amber-50 text-amber-600' },
    { label: 'Estudio', query: 'tipo=estudio', desc: 'Independiente', icon: Building2, bg: 'bg-slate-100 text-[#123C68]' },
  ];

  return (
    <div className="space-y-6">
      {/* Cabecera limpia estilo Super-App Yummy */}
      <section className="yummy-card rounded-[2rem] bg-[radial-gradient(ellipse_at_top_right,_#EAF2F8_0%,_#FFFFFF_70%)] p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#123C68] shadow-sm ring-1 ring-slate-200/80">
              <MapPin className="h-3.5 w-3.5 text-[#2875B9]" />
              <span className="text-slate-400">Campus:</span>
              <select
                value={activeUniId}
                onChange={(e) => setActiveUniId(e.target.value)}
                className="bg-transparent font-extrabold text-[#123C68] outline-none"
              >
                {snapshot.universities.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.short_name} — {u.name}
                  </option>
                ))}
              </select>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold text-[#123C68] sm:text-3xl">
              ¡Hola, {currentUser.full_name.split(' ')[0]}! 👋
            </h1>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Explora alojamientos verificados cerca de tu campus o revisa tu residencia actual.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              to={`/buscar?vista=mapa&uni=${encodeURIComponent(activeUniId)}`}
              className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-[#123C68] shadow-sm transition hover:bg-[#EAF2F8]"
            >
              <MapPin className="h-4 w-4 text-[#2875B9]" /> Mapa en vivo
            </Link>
            {activeRental && (
              <Link
                to="/mi-residencia"
                className="inline-flex items-center gap-2 rounded-full bg-[#123C68] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#2875B9]"
              >
                <Building2 className="h-4 w-4" /> Mi Residencia
              </Link>
            )}
          </div>
        </div>

        {/* Buscador flotante en píldora */}
        <form
          onSubmit={handleSearch}
          className="mt-5 flex flex-col gap-2 rounded-3xl border border-slate-200/80 bg-white p-1.5 shadow-sm sm:flex-row sm:items-center sm:rounded-full"
        >
          <div className="flex flex-1 items-center gap-2.5 pl-3.5 pr-2">
            <Search className="h-5 w-5 text-[#2875B9]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="¿Qué residencia, barrio o servicio buscas?"
              className="w-full py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400"
            />
          </div>
          <button
            type="submit"
            className="rounded-2xl bg-[#2875B9] px-6 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#123C68] sm:rounded-full"
          >
            Buscar
          </button>
        </form>
      </section>

      {/* Banners promocionales estilo Super-App Yummy */}
      <section className="no-scrollbar flex gap-4 overflow-x-auto pb-1 lg:grid lg:grid-cols-3 lg:overflow-visible">
        <Link
          to="/buscar"
          className="btn-press flex min-w-[260px] shrink-0 items-center justify-between rounded-3xl bg-gradient-to-r from-[#123C68] to-[#2875B9] p-4 text-white shadow-card"
        >
          <div>
            <span className="rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950">
              Verificadas
            </span>
            <p className="mt-1.5 text-sm font-extrabold">Residencias Premium cerca de ti</p>
            <p className="text-[11px] text-[#EAF2F8]">Con servicios básicos monitoreados</p>
          </div>
          <Crown className="h-8 w-8 shrink-0 text-amber-300" />
        </Link>

        <Link
          to={`/buscar?vista=mapa&uni=${encodeURIComponent(activeUniId)}`}
          className="btn-press flex min-w-[260px] shrink-0 items-center justify-between rounded-3xl bg-gradient-to-r from-emerald-600 to-teal-500 p-4 text-white shadow-card"
        >
          <div>
            <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
              Distancia real
            </span>
            <p className="mt-1.5 text-sm font-extrabold">Explora en el mapa interactivo</p>
            <p className="text-[11px] text-emerald-50">Calcula metros hasta tu facultad</p>
          </div>
          <MapPin className="h-8 w-8 shrink-0 text-white/90" />
        </Link>

        <Link
          to={activeRental ? '/mi-residencia' : '/solicitudes'}
          className="yummy-card btn-press flex min-w-[260px] shrink-0 items-center justify-between rounded-3xl p-4"
        >
          <div>
            <span className="rounded-full bg-[#EAF2F8] px-2.5 py-0.5 text-[10px] font-extrabold text-[#2875B9]">
              {activeRental ? 'Alquiler activo' : 'Seguimiento'}
            </span>
            <p className="mt-1.5 text-sm font-extrabold text-[#123C68]">
              {activeRental ? 'Panel Mi Residencia' : 'Estado de tus solicitudes'}
            </p>
            <p className="text-[11px] text-slate-500">
              {activeRental ? 'Reportes, servicios y pagos' : 'Visitas y confirmaciones'}
            </p>
          </div>
          <Building2 className="h-8 w-8 shrink-0 text-[#2875B9]" />
        </Link>
      </section>

      {/* Anuncios del administrador */}
      {activeAnnouncements.length > 0 && (
        <section className="space-y-2">
          {activeAnnouncements.map((ann) => (
            <div
              key={ann.id}
              className="flex items-start gap-3 rounded-2xl border border-[#2875B9]/20 bg-[#EAF2F8]/80 px-4 py-3 text-[#123C68]"
            >
              <Megaphone className="mt-0.5 h-4 w-4 shrink-0 text-[#2875B9]" />
              <div className="text-xs sm:text-sm">
                <span className="font-bold">{ann.title}: </span>
                <span className="text-slate-700">{ann.content}</span>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Categorías Squircle */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#123C68]">Explora por categoría</h2>
          <Link to="/buscar" className="text-xs font-bold text-[#2875B9] hover:underline">
            Filtros avanzados
          </Link>
        </div>
        <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-3 sm:overflow-visible lg:grid-cols-6">
          {categories.map((cat) => (
            <Link
              key={cat.label}
              to={`/buscar?${cat.query}`}
              className="yummy-card flex min-w-[120px] shrink-0 flex-col items-center rounded-3xl p-4 text-center hover:-translate-y-0.5"
            >
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${cat.bg}`}>
                <cat.icon className="h-5 w-5" />
              </div>
              <p className="mt-2.5 text-xs font-extrabold text-[#123C68]">{cat.label}</p>
              <p className="text-[10px] font-medium text-slate-400">{cat.desc}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Residencias destacadas */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-extrabold text-[#123C68]">
            <Sparkles className="h-5 w-5 text-[#2875B9]" /> Residencias recomendadas
          </h2>
          <Link to="/buscar" className="inline-flex items-center gap-1 text-xs font-bold text-[#2875B9] hover:underline">
            Ver todas <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {sortedResidences.map((res) => {
            const avail = snapshot.rooms.filter(
              (rm) => rm.residence_id === res.id && rm.status === 'disponible'
            ).length;
            const dist = studentUni
              ? calculateDistanceKm(res.latitude, res.longitude, studentUni.latitude, studentUni.longitude)
              : null;
            const isFav = myFavorites.has(res.id);
            const reviews = snapshot.reviews.filter((rv) => rv.residence_id === res.id);
            const avgRating =
              reviews.length > 0
                ? (reviews.reduce((a, b) => a + b.rating, 0) / reviews.length).toFixed(1)
                : 'Nuevo';

            return (
              <div
                key={res.id}
                className="yummy-card group overflow-hidden rounded-[1.75rem] hover:-translate-y-1"
              >
                <div className="relative h-52">
                  <Link to={`/residencias/${res.id}`}>
                    <ImageWithFallback
                      src={res.photos[0]}
                      alt={res.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  </Link>
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                  <button
                    type="button"
                    onClick={() => handleToggleFav(res.id)}
                    aria-label="Guardar en favoritos"
                    className={`absolute right-3.5 top-3.5 rounded-full p-2 shadow transition ${
                      isFav ? 'bg-red-500 text-white' : 'bg-white/95 text-slate-600 hover:text-red-500'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                  <div className="absolute left-3.5 top-3.5 flex gap-1.5">
                    {res.is_featured && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-950 shadow">
                        <Crown className="h-3 w-3" /> Premium
                      </span>
                    )}
                    <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[10px] font-extrabold capitalize text-[#123C68]">
                      {res.gender_policy}
                    </span>
                  </div>
                  <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-extrabold text-[#123C68] shadow">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {avgRating}
                    </span>
                    <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold text-[#123C68] shadow">
                      {formatCurrency(res.base_price, snapshot.app_settings)}/mes
                    </span>
                  </div>
                </div>

                <div className="p-4">
                  <Link to={`/residencias/${res.id}`} className="text-base font-extrabold text-[#123C68] hover:text-[#2875B9]">
                    {res.name}
                  </Link>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="h-3.5 w-3.5 text-[#2875B9]" /> {res.address}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-bold">
                    {dist !== null && studentUni && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700">
                        📍 {formatDistance(dist)} de {studentUni.short_name}
                      </span>
                    )}
                    {res.services.internet && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F7FA] px-2 py-0.5 text-slate-600">
                        <Wifi className="h-3 w-3 text-[#2875B9]" /> Wi-Fi
                      </span>
                    )}
                    {res.services.agua && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F7FA] px-2 py-0.5 text-slate-600">
                        <Droplets className="h-3 w-3 text-[#2875B9]" /> Agua
                      </span>
                    )}
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
                    <Badge tone={avail > 0 ? 'green' : 'orange'}>
                      <CheckCircle2 className="h-3 w-3" /> {avail} disponibles
                    </Badge>
                    <Link
                      to={`/residencias/${res.id}`}
                      className="rounded-full bg-[#EAF2F8] px-3.5 py-1.5 text-xs font-extrabold text-[#123C68] transition hover:bg-[#2875B9] hover:text-white"
                    >
                      Ver →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Habitaciones disponibles */}
      <section>
        <h2 className="mb-3 flex items-center gap-2 text-lg font-extrabold text-[#123C68]">
          <BedDouble className="h-5 w-5 text-[#2875B9]" /> Habitaciones disponibles ahora
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {availableRooms.slice(0, 4).map((room) => {
            const res = approvedResidences.find((r) => r.id === room.residence_id);
            if (!res) return null;
            return (
              <Link
                key={room.id}
                to={`/residencias/${res.id}`}
                className="yummy-card flex flex-col justify-between rounded-3xl p-4 hover:-translate-y-0.5"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <Badge tone="green">Disponible</Badge>
                    <span className="text-xs font-semibold capitalize text-slate-500">{room.room_type}</span>
                  </div>
                  <h3 className="mt-2.5 text-sm font-extrabold text-[#123C68]">{room.name}</h3>
                  <p className="text-xs text-slate-500">{res.name}</p>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                  <span className="text-sm font-extrabold text-[#2875B9]">
                    {formatCurrency(room.price, snapshot.app_settings)}/mes
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">Cap. {room.capacity}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
};

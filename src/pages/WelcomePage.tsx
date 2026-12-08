import React, { useState } from 'react';
import {
  ArrowRight,
  BedDouble,
  Building2,
  Check,
  CheckCircle2,
  Crown,
  Droplets,
  GraduationCap,
  MapPin,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
  UtensilsCrossed,
  Wifi,
  Wrench,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Logo } from '../components/ui/Logo';
import { ImageWithFallback } from '../components/ui/ImageWithFallback';
import { calculateDistanceKm, formatCurrency, formatDistance } from '../utils/formatters';

export const WelcomePage: React.FC = () => {
  const { snapshot, mode, currentUser } = useApp();
  const navigate = useNavigate();
  const [searchText, setSearchText] = useState('');
  const [selectedUni, setSelectedUni] = useState('');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');

  const approvedResidences = (snapshot?.residences || []).filter(
    (r) => r.approval_status === 'approved' && r.is_active
  );
  const plans = snapshot?.subscription_plans || [];
  const defaultUni =
    snapshot?.universities.find((u) => u.id === selectedUni) || snapshot?.universities[0];
  const heroRes = approvedResidences.find((r) => r.is_featured) || approvedResidences[0];

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/buscar?q=${encodeURIComponent(searchText)}&uni=${encodeURIComponent(selectedUni)}`);
  };

  const quickCategories = [
    { label: 'Individual', sub: 'Tu espacio', query: 'tipo=individual', icon: BedDouble, bg: 'bg-[#EAF2F8] text-[#2875B9]' },
    { label: 'Compartida', sub: 'Ahorra más', query: 'tipo=compartida', icon: Users, bg: 'bg-emerald-50 text-emerald-600' },
    { label: 'Femenina', sub: 'Exclusiva', query: 'politica=femenina', icon: ShieldCheck, bg: 'bg-sky-50 text-sky-600' },
    { label: 'Masculina', sub: 'Exclusiva', query: 'politica=masculina', icon: ShieldCheck, bg: 'bg-indigo-50 text-indigo-600' },
    { label: 'Mixta', sub: 'Comunidad', query: 'politica=mixta', icon: Sparkles, bg: 'bg-amber-50 text-amber-600' },
    { label: 'Estudio', sub: 'Independiente', query: 'tipo=estudio', icon: Building2, bg: 'bg-slate-100 text-[#123C68]' },
    { label: 'Mapa vivo', sub: 'Cerca de ti', query: 'vista=mapa', icon: MapPin, bg: 'bg-[#123C68] text-white' },
  ];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {mode === 'demo' && (
        <div className="bg-[#123C68] px-4 py-1.5 text-center text-[11px] font-medium text-[#EAF2F8]">
          <span className="mr-2 rounded-full bg-[#2875B9] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
            Demo Local
          </span>
          Datos de prueba interactivos • Conecta Supabase en <code>.env</code> para producción.
        </div>
      )}

      {/* Navbar flotante glass */}
      <header className="sticky top-0 z-40 border-b border-slate-100/80 bg-white/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Logo />
            <div className="hidden items-center gap-2 rounded-full bg-[#F4F7FA] px-3 py-1.5 text-xs font-bold text-[#123C68] ring-1 ring-slate-200/70 md:inline-flex">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span>{snapshot?.app_settings.city_name || 'Ciudad Universitaria'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <a
              href="#explorar"
              className="hidden rounded-full px-3.5 py-2 text-xs font-bold text-slate-600 transition hover:bg-[#F4F7FA] hover:text-[#123C68] md:inline-block"
            >
              Residencias
            </a>
            <a
              href="#ecosistema"
              className="hidden rounded-full px-3.5 py-2 text-xs font-bold text-slate-600 transition hover:bg-[#F4F7FA] hover:text-[#123C68] md:inline-block"
            >
              Cómo funciona
            </a>
            <a
              href="#planes"
              className="hidden rounded-full px-3.5 py-2 text-xs font-bold text-slate-600 transition hover:bg-[#F4F7FA] hover:text-[#123C68] sm:inline-block"
            >
              Planes
            </a>
            {currentUser ? (
              <Link
                to={
                  currentUser.role === 'owner'
                    ? '/propietario'
                    : currentUser.role === 'admin'
                    ? '/admin'
                    : '/estudiante'
                }
                className="btn-press inline-flex items-center gap-1.5 rounded-full bg-[#123C68] px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#2875B9]"
              >
                Mi panel <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <>
                <Link
                  to="/auth?tab=login"
                  className="btn-press rounded-full px-4 py-2 text-xs font-bold text-[#123C68] transition hover:bg-[#EAF2F8]"
                >
                  Iniciar sesión
                </Link>
                <Link
                  to="/auth?tab=register"
                  className="btn-press rounded-full bg-gradient-to-r from-[#2875B9] to-[#123C68] px-4 py-2 text-xs font-bold text-white shadow-md transition hover:opacity-95"
                >
                  Registrarse
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero ultra-moderno con widgets flotantes */}
      <section className="relative overflow-hidden bg-[radial-gradient(ellipse_at_top_right,_#EAF2F8_0%,_#FFFFFF_55%)] pb-14 pt-10 sm:pt-16">
        <div className="pointer-events-none absolute -left-24 top-20 h-72 w-72 rounded-full bg-[#2875B9]/10 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 top-0 h-80 w-80 rounded-full bg-[#123C68]/10 blur-3xl" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-4 lg:grid-cols-12">
          <div className="animate-fade-up lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#2875B9]/20 bg-white/90 px-3.5 py-1.5 text-xs font-bold text-[#123C68] shadow-sm">
              <Sparkles className="h-3.5 w-3.5 text-[#2875B9]" />
              <span>Tu espacio cerca de la universidad</span>
            </div>

            <h1 className="mt-4 text-4xl font-extrabold leading-[1.05] tracking-tight text-[#123C68] sm:text-5xl lg:text-[3.6rem]">
              Alojamiento universitario{' '}
              <span className="bg-gradient-to-r from-[#2875B9] via-[#1B538C] to-[#123C68] bg-clip-text text-transparent">
                inteligente y verificado.
              </span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              Encuentra tu habitación ideal en minutos, consulta el estado en vivo de los servicios básicos y administra residencias, inventario y pagos desde una plataforma de última generación.
            </p>

            {/* Buscador multiparte en píldora */}
            <form
              onSubmit={handleQuickSearch}
              className="mt-7 flex flex-col gap-2 rounded-3xl border border-slate-200/90 bg-white p-2 shadow-[0_20px_50px_-14px_rgba(18,60,104,0.2)] sm:flex-row sm:items-center sm:rounded-full"
            >
              <div className="flex items-center gap-2 border-b border-slate-100 px-3.5 py-2 sm:border-b-0 sm:border-r">
                <GraduationCap className="h-4 w-4 shrink-0 text-[#2875B9]" />
                <select
                  value={selectedUni}
                  onChange={(e) => setSelectedUni(e.target.value)}
                  className="bg-transparent text-xs font-bold text-[#123C68] outline-none"
                >
                  <option value="">Todas las universidades</option>
                  {(snapshot?.universities || []).map((u) => (
                    <option key={u.id} value={u.id}>
                      Cerca de {u.short_name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-1 items-center gap-2 px-3">
                <Search className="h-4 w-4 shrink-0 text-slate-400" />
                <input
                  type="text"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  placeholder="Barrio, residencia o habitación..."
                  className="w-full py-2 text-sm text-slate-800 outline-none placeholder:text-slate-400"
                />
              </div>
              <button
                type="submit"
                className="btn-press rounded-2xl bg-gradient-to-r from-[#123C68] to-[#2875B9] px-7 py-3 text-xs font-extrabold text-white shadow-md transition hover:opacity-95 sm:rounded-full"
              >
                Explorar ahora
              </button>
            </form>

            {/* Accesos duales */}
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Link
                to="/auth?tab=login&role=student"
                className="yummy-card btn-press group flex items-center justify-between rounded-2xl p-4 hover:border-[#2875B9]/40"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EAF2F8] text-[#2875B9]">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#123C68]">Acceso Estudiantes</p>
                    <p className="text-[11px] text-slate-500">100% gratuito • Mapa y solicitudes</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-[#2875B9]" />
              </Link>

              <Link
                to="/auth?tab=login&role=owner"
                className="yummy-card btn-press group flex items-center justify-between rounded-2xl p-4 hover:border-[#2875B9]/40"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                    <Crown className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-extrabold text-[#123C68]">Acceso Propietarios</p>
                    <p className="text-[11px] text-slate-500">Planes Básico y Premium</p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-[#2875B9]" />
              </Link>
            </div>
          </div>

          {/* Composición flotante estilo App 2026 */}
          <div className="relative lg:col-span-5">
            {heroRes && (
              <div className="relative mx-auto max-w-md pt-4 sm:pt-0">
                {/* Floating top badge */}
                <div className="animate-float-slow glass-surface absolute -left-3 -top-3 z-20 hidden items-center gap-2 rounded-2xl px-3.5 py-2 shadow-lg sm:flex">
                  <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-emerald-500 text-white">
                    <ShieldCheck className="h-4 w-4" />
                  </span>
                  <div className="text-[11px]">
                    <p className="font-extrabold text-[#123C68]">Residencia Verificada</p>
                    <p className="text-slate-500">Aprobada por Admin</p>
                  </div>
                </div>

                {/* Main showcase card */}
                <div className="relative overflow-hidden rounded-[2.25rem] border border-slate-200/80 bg-white p-3 shadow-[0_30px_70px_-15px_rgba(18,60,104,0.24)]">
                  <div className="relative h-72 overflow-hidden rounded-[1.75rem]">
                    <ImageWithFallback
                      src={heroRes.photos[0]}
                      alt={heroRes.name}
                      className="h-full w-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/10 to-transparent" />
                    <div className="absolute right-3.5 top-3.5 flex gap-1.5">
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-[11px] font-extrabold text-slate-950 shadow">
                        <Crown className="h-3 w-3" /> Premium
                      </span>
                    </div>
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                      <div>
                        <span className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold capitalize backdrop-blur">
                          Residencia {heroRes.gender_policy}
                        </span>
                        <p className="mt-1 text-xl font-extrabold leading-tight">{heroRes.name}</p>
                        <p className="text-xs text-white/85">{heroRes.neighborhood}</p>
                      </div>
                      <span className="rounded-2xl bg-white px-3.5 py-2 text-xs font-extrabold text-[#123C68] shadow-lg">
                        {formatCurrency(heroRes.base_price, snapshot?.app_settings)}/mes
                      </span>
                    </div>
                  </div>

                  {/* Live status bar */}
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <div className="rounded-2xl bg-[#F4F7FA] p-2.5 text-center">
                      <Droplets className="mx-auto h-4 w-4 text-emerald-600" />
                      <p className="mt-1 text-[10px] font-bold text-[#123C68]">Agua 100%</p>
                    </div>
                    <div className="rounded-2xl bg-[#F4F7FA] p-2.5 text-center">
                      <Wifi className="mx-auto h-4 w-4 text-[#2875B9]" />
                      <p className="mt-1 text-[10px] font-bold text-[#123C68]">Fibra 300M</p>
                    </div>
                    <div className="rounded-2xl bg-[#F4F7FA] p-2.5 text-center">
                      <MapPin className="mx-auto h-4 w-4 text-amber-600" />
                      <p className="mt-1 text-[10px] font-bold text-[#123C68]">
                        {defaultUni
                          ? formatDistance(
                              calculateDistanceKm(
                                heroRes.latitude,
                                heroRes.longitude,
                                defaultUni.latitude,
                                defaultUni.longitude
                              )
                            )
                          : 'Cerca U'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Floating bottom right chip */}
                <div className="glass-surface absolute -bottom-4 -right-3 z-20 hidden items-center gap-2.5 rounded-2xl px-4 py-2.5 shadow-xl sm:flex">
                  <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#123C68] text-amber-300">
                    <Star className="h-4 w-4 fill-current" />
                  </div>
                  <div className="text-[11px]">
                    <p className="font-extrabold text-[#123C68]">Calificación 5.0</p>
                    <p className="text-slate-500">Chat directo y seguro</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Categorías tipo Squircle Dock */}
        <div className="mx-auto mt-14 max-w-7xl px-4">
          <div className="no-scrollbar flex gap-3 overflow-x-auto pb-2 lg:grid lg:grid-cols-7">
            {quickCategories.map((cat) => (
              <Link
                key={cat.label}
                to={`/buscar?${cat.query}`}
                className="yummy-card btn-press flex min-w-[116px] shrink-0 flex-col items-center rounded-3xl p-3.5 text-center hover:-translate-y-1"
              >
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${cat.bg}`}>
                  <cat.icon className="h-5 w-5" />
                </div>
                <p className="mt-2.5 text-xs font-extrabold text-[#123C68]">{cat.label}</p>
                <p className="text-[10px] font-medium text-slate-400">{cat.sub}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Catálogo fotográfico */}
      <section id="explorar" className="bg-[#F4F7FA] py-16">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#2875B9]">
                Catálogo verificado
              </span>
              <h2 className="mt-1 text-2xl font-extrabold text-[#123C68] sm:text-3xl">
                Espacios listos para mudarte
              </h2>
            </div>
            <Link
              to="/buscar"
              className="btn-press inline-flex items-center gap-1.5 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-[#123C68] shadow-sm ring-1 ring-slate-200 transition hover:bg-[#EAF2F8]"
            >
              Explorar todas ({approvedResidences.length}) <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {approvedResidences.slice(0, 3).map((res) => {
              const avail = (snapshot?.rooms || []).filter(
                (rm) => rm.residence_id === res.id && rm.status === 'disponible'
              ).length;
              const distKm = defaultUni
                ? calculateDistanceKm(res.latitude, res.longitude, defaultUni.latitude, defaultUni.longitude)
                : null;
              const reviews = (snapshot?.reviews || []).filter((rv) => rv.residence_id === res.id);
              const avgRating =
                reviews.length > 0
                  ? (reviews.reduce((a, b) => a + b.rating, 0) / reviews.length).toFixed(1)
                  : 'Nuevo';

              return (
                <Link
                  key={res.id}
                  to={`/residencias/${res.id}`}
                  className="yummy-card group overflow-hidden rounded-[2rem] hover:-translate-y-1.5"
                >
                  <div className="relative h-56 overflow-hidden">
                    <ImageWithFallback
                      src={res.photos[0]}
                      alt={res.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                    <div className="absolute left-3.5 top-3.5 flex gap-1.5">
                      {res.is_featured && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-1 text-[10px] font-extrabold text-slate-950 shadow">
                          <Crown className="h-3 w-3" /> Premium
                        </span>
                      )}
                      <span className="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold capitalize text-[#123C68]">
                        {res.gender_policy}
                      </span>
                    </div>
                    <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-extrabold text-[#123C68] shadow">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" /> {avgRating}
                    </span>
                    <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between">
                      {distKm !== null && defaultUni && (
                        <span className="rounded-full bg-slate-900/75 px-3 py-1 text-[11px] font-bold text-white backdrop-blur">
                          📍 {formatDistance(distKm)} de {defaultUni.short_name}
                        </span>
                      )}
                      <span className="rounded-full bg-white px-3.5 py-1 text-xs font-extrabold text-[#123C68] shadow">
                        {formatCurrency(res.base_price, snapshot?.app_settings)}/mes
                      </span>
                    </div>
                  </div>
                  <div className="p-5">
                    <h3 className="text-base font-extrabold text-[#123C68]">{res.name}</h3>
                    <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-[#2875B9]" /> {res.address}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {res.services.internet && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F7FA] px-2.5 py-1 text-[10px] font-bold text-slate-600">
                          <Wifi className="h-3 w-3 text-[#2875B9]" /> Internet
                        </span>
                      )}
                      {res.services.agua && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F7FA] px-2.5 py-1 text-[10px] font-bold text-slate-600">
                          <Droplets className="h-3 w-3 text-[#2875B9]" /> Agua
                        </span>
                      )}
                      {res.services.cocina && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F4F7FA] px-2.5 py-1 text-[10px] font-bold text-slate-600">
                          <UtensilsCrossed className="h-3 w-3 text-[#2875B9]" /> Cocina
                        </span>
                      )}
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {avail} hab. disponibles
                      </span>
                      <span className="font-extrabold text-[#2875B9]">Explorar →</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bento Grid: Ecosistema conectado */}
      <section id="ecosistema" className="bg-white py-16">
        <div className="mx-auto max-w-7xl px-4">
          <div className="text-center">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#2875B9]">
              Tecnología universitaria
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-[#123C68] sm:text-3xl">
              Mucho más que un buscador de habitaciones
            </h2>
          </div>

          <div className="mt-10 grid gap-5 lg:grid-cols-12">
            <div className="yummy-card rounded-[2rem] bg-gradient-to-br from-[#EAF2F8] to-white p-6 lg:col-span-5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#123C68] text-white">
                <MapPin className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-xl font-extrabold text-[#123C68]">Mapa interactivo y distancias reales</h3>
              <p className="mt-2 text-sm text-slate-600">
                Visualiza residencias y campus universitarios en OpenStreetMap con distancias calculadas al metro y filtros en tiempo real.
              </p>
            </div>

            <div className="yummy-card rounded-[2rem] p-6 lg:col-span-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-3xl bg-[#F4F7FA] p-5">
                  <Wrench className="h-6 w-6 text-[#2875B9]" />
                  <h4 className="mt-3 text-base font-extrabold text-[#123C68]">Servicios básicos e inventario</h4>
                  <p className="mt-1 text-xs text-slate-600">
                    Monitoreo de agua, gas, electricidad e internet con alertas automáticas e historial de movimientos.
                  </p>
                </div>
                <div className="rounded-3xl bg-[#F4F7FA] p-5">
                  <MessageSquare className="h-6 w-6 text-emerald-600" />
                  <h4 className="mt-3 text-base font-extrabold text-[#123C68]">Chat privado y reportes</h4>
                  <p className="mt-1 text-xs text-slate-600">
                    Solicita visitas, chatea sin exponer tus datos y da seguimiento transparente a incidencias y pagos.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sección Planes Básico y Premium */}
      <section id="planes" className="border-t border-slate-100 bg-[#F4F7FA] py-16">
        <div className="mx-auto max-w-5xl px-4">
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-[#2875B9] shadow-sm">
              <Crown className="h-3.5 w-3.5 text-amber-500" /> Planes para Propietarios
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-[#123C68] sm:text-3xl">
              Escala tu residencia con Plan Básico o Premium
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-slate-500">
              Para estudiantes la plataforma es gratuita. Los propietarios eligen el plan ideal para su operación.
            </p>

            <div className="mt-6 inline-flex items-center gap-1 rounded-full bg-white p-1.5 shadow-sm ring-1 ring-slate-200/80">
              <button
                type="button"
                onClick={() => setBillingCycle('monthly')}
                className={`rounded-full px-5 py-2 text-xs font-extrabold transition ${
                  billingCycle === 'monthly' ? 'bg-[#123C68] text-white shadow' : 'text-slate-600'
                }`}
              >
                Mensual
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle('annual')}
                className={`inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-extrabold transition ${
                  billingCycle === 'annual' ? 'bg-[#123C68] text-white shadow' : 'text-slate-600'
                }`}
              >
                Anual
                <span className="rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
                  -17%
                </span>
              </button>
            </div>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-2">
            {plans.map((plan) => {
              const price = billingCycle === 'annual' ? plan.annual_price : plan.monthly_price;
              const isPremium = plan.code === 'premium';
              return (
                <div
                  key={plan.id}
                  className={`relative flex flex-col justify-between rounded-[2.25rem] p-7 sm:p-8 transition ${
                    isPremium
                      ? 'bg-gradient-to-br from-[#123C68] via-[#194B80] to-[#2875B9] text-white shadow-[0_24px_60px_-15px_rgba(18,60,104,0.48)] ring-2 ring-[#2875B9]/40'
                      : 'yummy-card text-slate-800'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <h3 className="text-xl font-extrabold">{plan.name}</h3>
                      {plan.is_popular && (
                        <span className="rounded-full bg-amber-400 px-3 py-1 text-[11px] font-extrabold text-slate-950 shadow">
                          Más popular
                        </span>
                      )}
                    </div>
                    <p className={`mt-1.5 text-xs ${isPremium ? 'text-[#EAF2F8]' : 'text-slate-500'}`}>
                      {plan.tagline}
                    </p>

                    <div className="mt-6 flex items-baseline gap-2">
                      <span className="text-4xl font-extrabold">
                        {price === 0 ? 'Gratis' : formatCurrency(price, snapshot?.app_settings)}
                      </span>
                      {price > 0 && (
                        <span className={`text-xs ${isPremium ? 'text-[#EAF2F8]' : 'text-slate-500'}`}>
                          / {billingCycle === 'annual' ? 'año' : 'mes'}
                        </span>
                      )}
                    </div>

                    <ul className="mt-6 space-y-3 text-sm">
                      {plan.features.map((feat, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <Check
                            className={`mt-0.5 h-4 w-4 shrink-0 ${
                              isPremium ? 'text-emerald-300' : 'text-[#2875B9]'
                            }`}
                          />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <Link
                    to={currentUser?.role === 'owner' ? '/propietario/planes' : '/auth?tab=register&role=owner'}
                    className={`btn-press mt-8 block w-full rounded-2xl py-3.5 text-center text-sm font-extrabold transition ${
                      isPremium
                        ? 'bg-white text-[#123C68] shadow-md hover:bg-[#EAF2F8]'
                        : 'bg-[#123C68] text-white hover:bg-[#2875B9]'
                    }`}
                  >
                    {isPremium ? 'Activar Plan Premium' : 'Empezar con Plan Básico'}
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer moderno */}
      <footer className="border-t border-slate-200/80 bg-white py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 sm:flex-row">
          <Logo />
          <p className="text-xs text-slate-500">
            Cerca de la U • Tu espacio cerca de la universidad.
          </p>
          <div className="flex gap-4 text-xs font-bold text-[#123C68]">
            <Link to="/buscar" className="hover:text-[#2875B9]">Buscador</Link>
            <Link to="/auth?tab=login" className="hover:text-[#2875B9]">Iniciar sesión</Link>
            <Link to="/auth?tab=register" className="hover:text-[#2875B9]">Registrarse</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

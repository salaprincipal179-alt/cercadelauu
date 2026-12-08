import React, { useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  ClipboardList,
  FileWarning,
  Heart,
  Home,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Package,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  User,
  Users,
  Wallet,
  Wrench,
  X,
  Megaphone,
  BarChart3,
  BedDouble,
  Crown,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { dataService } from '../../services/dataService';
import { formatDateTime } from '../../utils/formatters';
import { Logo } from '../ui/Logo';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, snapshot, mode, refresh, notify } = useApp();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  if (!currentUser || !snapshot) return <>{children}</>;

  const unreadNotifications = snapshot.notifications.filter(
    (n) => n.user_id === currentUser.id && !n.is_read
  );
  const myNotifications = snapshot.notifications.filter((n) => n.user_id === currentUser.id).slice(0, 12);

  const unreadMessagesCount = snapshot.messages.filter(
    (m) =>
      !m.is_read &&
      m.sender_id !== currentUser.id &&
      snapshot.conversations.some(
        (c) =>
          c.id === m.conversation_id &&
          (c.student_id === currentUser.id || c.owner_id === currentUser.id)
      )
  ).length;

  const ownerPendingRequests =
    currentUser.role === 'owner'
      ? snapshot.rental_requests.filter(
          (rq) =>
            rq.status === 'pendiente' &&
            snapshot.residences.some((r) => r.id === rq.residence_id && r.owner_id === currentUser.id)
        ).length
      : 0;

  const ownerOpenIncidents =
    currentUser.role === 'owner'
      ? snapshot.incidents.filter(
          (i) => i.owner_id === currentUser.id && ['pendiente', 'en_revision', 'en_proceso'].includes(i.status)
        ).length
      : 0;

  const adminPendingResidences =
    currentUser.role === 'admin'
      ? snapshot.residences.filter((r) => r.approval_status === 'pending').length
      : 0;

  const adminPendingReports =
    currentUser.role === 'admin'
      ? snapshot.platform_reports.filter((r) => r.status === 'pendiente').length
      : 0;

  const adminPendingSubPayments =
    currentUser.role === 'admin'
      ? snapshot.subscription_payments.filter((p) => p.status === 'en_verificacion').length
      : 0;

  const ownerSubscription =
    currentUser.role === 'owner'
      ? snapshot.subscriptions.find((s) => s.user_id === currentUser.id)
      : null;
  const ownerPlanCode = ownerSubscription?.plan_code || 'basic';

  const studentNav: NavItem[] = [
    { to: '/estudiante', label: 'Inicio', icon: Home },
    { to: '/buscar', label: 'Buscar', icon: Search },
    { to: '/mi-residencia', label: 'Mi Residencia', icon: Building2 },
    { to: '/solicitudes', label: 'Solicitudes', icon: ClipboardList },
    { to: '/favoritos', label: 'Favoritos', icon: Heart },
    { to: '/mensajes', label: 'Mensajes', icon: MessageSquare, badge: unreadMessagesCount },
    { to: '/perfil', label: 'Perfil', icon: User },
  ];

  const ownerNav: NavItem[] = [
    { to: '/propietario', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/propietario/residencias', label: 'Residencias', icon: Building2 },
    { to: '/propietario/habitaciones', label: 'Habitaciones', icon: BedDouble },
    { to: '/propietario/solicitudes', label: 'Solicitudes', icon: ClipboardList, badge: ownerPendingRequests },
    { to: '/propietario/residentes', label: 'Residentes', icon: Users },
    { to: '/propietario/inventario', label: 'Inventario', icon: Package },
    { to: '/propietario/servicios', label: 'Servicios Básicos', icon: Wrench },
    { to: '/propietario/incidencias', label: 'Incidencias y Quejas', icon: AlertTriangle, badge: ownerOpenIncidents },
    { to: '/propietario/pagos', label: 'Pagos', icon: Wallet },
    { to: '/propietario/planes', label: 'Planes y Suscripción', icon: Crown },
    { to: '/mensajes', label: 'Mensajes', icon: MessageSquare, badge: unreadMessagesCount },
    { to: '/perfil', label: 'Mi Perfil', icon: User },
  ];

  const adminNav: NavItem[] = [
    { to: '/admin', label: 'Dashboard General', icon: LayoutDashboard },
    { to: '/admin/usuarios', label: 'Usuarios y Cuentas', icon: Users },
    { to: '/admin/residencias', label: 'Residencias', icon: Building2, badge: adminPendingResidences },
    { to: '/admin/habitaciones', label: 'Habitaciones', icon: BedDouble },
    { to: '/admin/solicitudes', label: 'Solicitudes', icon: ClipboardList },
    { to: '/admin/incidencias', label: 'Incidencias', icon: AlertTriangle },
    { to: '/admin/denuncias', label: 'Denuncias', icon: FileWarning, badge: adminPendingReports },
    { to: '/admin/planes', label: 'Planes y Cobros', icon: Crown, badge: adminPendingSubPayments },
    { to: '/admin/estadisticas', label: 'Estadísticas', icon: BarChart3 },
    { to: '/admin/anuncios', label: 'Anuncios y U.', icon: Megaphone },
    { to: '/admin/configuracion', label: 'Configuración', icon: Settings },
  ];

  const navItems =
    currentUser.role === 'owner' ? ownerNav : currentUser.role === 'admin' ? adminNav : studentNav;

  const isSidebarLayout = currentUser.role === 'owner' || currentUser.role === 'admin';

  const handleLogout = async () => {
    await dataService.logout();
    await refresh();
    notify('Sesión cerrada correctamente.', 'info');
    navigate('/');
  };

  const handleMarkNotifications = async () => {
    await dataService.markNotificationsRead(currentUser.id);
    await refresh();
  };

  const handleResetDemo = async () => {
    dataService.resetDemo();
    await refresh();
    notify('Datos de demostración restablecidos.', 'info');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#F4F7FA]">
      {/* Banner explícito de Modo Demo */}
      {mode === 'demo' && (
        <div className="flex flex-wrap items-center justify-between gap-2 bg-[#123C68] px-4 py-1.5 text-xs text-[#EAF2F8]">
          <div className="flex items-center gap-2">
            <span className="inline-flex rounded-full bg-[#2875B9] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Modo Demostración Local
            </span>
            <span>
              Datos de prueba guardados localmente en tu navegador. Configura <code>.env</code> para conectar Supabase en producción.
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetDemo}
            className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-white/20"
          >
            <RefreshCw className="h-3 w-3" /> Reiniciar demo
          </button>
        </div>
      )}

      {/* Topbar */}
      <header className="sticky top-0 z-40 border-b border-slate-100 bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            {isSidebarLayout && (
              <button
                type="button"
                onClick={() => setSidebarOpen((v) => !v)}
                className="rounded-2xl p-2 text-[#123C68] hover:bg-[#EAF2F8] lg:hidden"
                aria-label="Abrir menú lateral"
              >
                {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            )}
            <Link to={currentUser.role === 'owner' ? '/propietario' : currentUser.role === 'admin' ? '/admin' : '/estudiante'}>
              <Logo />
            </Link>
          </div>

          {/* Desktop top navigation for Student */}
          {!isSidebarLayout && (
            <nav className="hidden items-center gap-1 rounded-full bg-[#F4F7FA] p-1 md:flex">
              {studentNav.slice(0, 6).map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/estudiante'}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                      isActive
                        ? 'bg-white text-[#123C68] shadow-sm'
                        : 'text-slate-600 hover:text-[#123C68]'
                    }`
                  }
                >
                  <item.icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  {!!item.badge && item.badge > 0 && (
                    <span className="rounded-full bg-[#2875B9] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              ))}
            </nav>
          )}

          {/* Right actions */}
          <div className="flex items-center gap-2">
            {currentUser.role === 'student' && (
              <Link
                to="/buscar?vista=mapa"
                className="hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#123C68] hover:bg-[#EAF2F8] sm:inline-flex"
              >
                <MapPin className="h-3.5 w-3.5 text-[#2875B9]" /> Mapa
              </Link>
            )}

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-700 transition hover:bg-[#EAF2F8] hover:text-[#123C68]"
                aria-label="Notificaciones"
              >
                <Bell className="h-5 w-5" />
                {unreadNotifications.length > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
                    {unreadNotifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-elevated sm:w-96">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <h4 className="text-sm font-bold text-[#123C68]">Notificaciones</h4>
                    {unreadNotifications.length > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkNotifications}
                        className="text-xs font-semibold text-[#2875B9] hover:underline"
                      >
                        Marcar todas leídas
                      </button>
                    )}
                  </div>
                  <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                    {myNotifications.length === 0 ? (
                      <p className="p-4 text-center text-xs text-slate-500">No tienes notificaciones recientes.</p>
                    ) : (
                      myNotifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate(n.link || '/');
                          }}
                          className={`block w-full px-4 py-3 text-left transition hover:bg-[#F4F7FA] ${
                            !n.is_read ? 'bg-[#EAF2F8]/60' : ''
                          }`}
                        >
                          <p className="text-xs font-bold text-[#123C68]">{n.title}</p>
                          <p className="mt-0.5 text-xs text-slate-600">{n.body}</p>
                          <p className="mt-1 text-[10px] text-slate-400">{formatDateTime(n.created_at)}</p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <Link
              to="/perfil"
              className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 hover:bg-[#EAF2F8] sm:flex"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#123C68] text-xs font-bold text-white">
                {currentUser.full_name.slice(0, 2).toUpperCase()}
              </div>
              <div className="text-left leading-tight">
                <p className="max-w-[120px] truncate text-xs font-bold text-[#123C68]">
                  {currentUser.full_name}
                </p>
                <p className="text-[10px] font-medium capitalize text-slate-500">
                  {currentUser.role === 'student'
                    ? 'Estudiante'
                    : currentUser.role === 'owner'
                    ? 'Propietario'
                    : 'Administrador'}
                </p>
              </div>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main container */}
      <div className="mx-auto flex max-w-7xl">
        {/* Sidebar for Owner & Admin */}
        {isSidebarLayout && (
          <>
            {sidebarOpen && (
              <div
                className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
                onClick={() => setSidebarOpen(false)}
              />
            )}
            <aside
              className={`fixed inset-y-0 left-0 z-30 mt-16 w-64 shrink-0 transform border-r border-slate-100 bg-white transition-transform duration-200 lg:static lg:mt-0 lg:min-h-[calc(100vh-4rem)] lg:translate-x-0 ${
                sidebarOpen ? 'translate-x-0' : '-translate-x-full'
              }`}
            >
              <div className="flex h-full flex-col justify-between p-3.5">
                <div className="space-y-1">
                  <div className="mb-4 rounded-2xl bg-gradient-to-br from-[#EAF2F8] to-[#F4F7FA] p-3.5 ring-1 ring-[#2875B9]/15">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#2875B9]">
                      {currentUser.role === 'admin' ? 'Panel Administrador' : 'Panel de Propietario'}
                    </p>
                    <p className="truncate text-sm font-bold text-[#123C68]">{currentUser.full_name}</p>
                    {currentUser.role === 'owner' && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600">
                          <ShieldCheck className="h-3.5 w-3.5 text-[#2875B9]" />
                          {currentUser.is_verified ? 'Verificado' : 'Pendiente'}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                            ownerPlanCode === 'premium'
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-white text-[#123C68]'
                          }`}
                        >
                          <Crown className="h-3 w-3" />
                          {ownerPlanCode === 'premium' ? 'Premium' : 'Básico'}
                        </span>
                      </div>
                    )}
                  </div>

                  {navItems.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/propietario' || item.to === '/admin'}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-[13px] font-bold transition ${
                          isActive
                            ? 'bg-gradient-to-r from-[#123C68] to-[#2875B9] text-white shadow-md'
                            : 'text-slate-600 hover:bg-[#EAF2F8] hover:text-[#123C68]'
                        }`
                      }
                    >
                      <span className="flex items-center gap-2.5">
                        <item.icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </span>
                      {!!item.badge && item.badge > 0 && (
                        <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  ))}
                </div>

                <div className="space-y-2.5 border-t border-slate-100 pt-3">
                  {currentUser.role === 'owner' && ownerPlanCode === 'basic' && (
                    <Link
                      to="/propietario/planes"
                      onClick={() => setSidebarOpen(false)}
                      className="block rounded-2xl bg-gradient-to-br from-[#123C68] to-[#2875B9] p-3.5 text-white shadow-sm transition hover:opacity-95"
                    >
                      <p className="flex items-center gap-1.5 text-xs font-extrabold">
                        <Crown className="h-3.5 w-3.5 text-amber-300" /> Sube a Plan Premium
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#EAF2F8]">
                        Residencias ilimitadas y visibilidad destacada.
                      </p>
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs font-bold text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" /> Cerrar sesión
                  </button>
                </div>
              </div>
            </aside>
          </>
        )}

        <main className={`min-w-0 flex-1 px-4 py-6 ${!isSidebarLayout ? 'pb-24 md:pb-8' : ''}`}>
          {children}
        </main>
      </div>

      {/* Bottom mobile navigation for Students (Floating Glass Pill Dock) */}
      {!isSidebarLayout && (
        <nav
          aria-label="Navegación móvil"
          className="pb-safe fixed inset-x-3 bottom-3 z-40 grid grid-cols-5 rounded-full bg-[#123C68]/95 px-2 py-1.5 shadow-[0_14px_34px_-6px_rgba(18,60,104,0.45)] ring-1 ring-white/15 backdrop-blur-xl md:hidden"
        >
          {[
            { to: '/estudiante', label: 'Inicio', icon: Home },
            { to: '/buscar', label: 'Buscar', icon: Search },
            { to: '/mi-residencia', label: 'Residencia', icon: Building2 },
            { to: '/mensajes', label: 'Chat', icon: MessageSquare, badge: unreadMessagesCount },
            { to: '/perfil', label: 'Perfil', icon: User },
          ].map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/estudiante'}
              className={({ isActive }) =>
                `relative flex flex-col items-center justify-center rounded-full py-1.5 text-[10px] font-bold transition ${
                  isActive ? 'bg-[#2875B9] text-white shadow-sm' : 'text-white/70 hover:text-white'
                }`
              }
            >
              <item.icon className="h-4 w-4" />
              <span className="mt-0.5">{item.label}</span>
              {!!item.badge && item.badge > 0 && (
                <span className="absolute right-2.5 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-400 px-1 text-[9px] font-extrabold text-slate-950">
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>
      )}
    </div>
  );
};

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import { AppLayout } from './components/layout/AppLayout';
import type { UserRole } from './types/domain';

import { WelcomePage } from './pages/WelcomePage';
import { AuthPage } from './pages/AuthPage';
import { StudentHomePage } from './pages/student/StudentHomePage';
import { SearchResidencesPage } from './pages/student/SearchResidencesPage';
import { ResidenceDetailPage } from './pages/student/ResidenceDetailPage';
import { StudentRequestsPage } from './pages/student/StudentRequestsPage';
import { FavoritesPage } from './pages/student/FavoritesPage';
import { MyResidencePage } from './pages/student/MyResidencePage';

import { OwnerDashboardPage } from './pages/owner/OwnerDashboardPage';
import { OwnerResidencesPage } from './pages/owner/OwnerResidencesPage';
import { OwnerRoomsPage } from './pages/owner/OwnerRoomsPage';
import { OwnerRequestsPage } from './pages/owner/OwnerRequestsPage';
import { OwnerResidentsPage } from './pages/owner/OwnerResidentsPage';
import { OwnerInventoryPage } from './pages/owner/OwnerInventoryPage';
import { OwnerServicesPage } from './pages/owner/OwnerServicesPage';
import { OwnerIncidentsPage } from './pages/owner/OwnerIncidentsPage';
import { OwnerPaymentsPage } from './pages/owner/OwnerPaymentsPage';
import { OwnerPlansPage } from './pages/owner/OwnerPlansPage';

import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminPlansPage } from './pages/admin/AdminPlansPage';
import {
  AdminAnnouncementsPage,
  AdminIncidentsPage,
  AdminReportsPage,
  AdminRequestsPage,
  AdminResidencesPage,
  AdminRoomsPage,
  AdminSettingsPage,
  AdminStatsPage,
  AdminUsersPage,
} from './pages/admin/AdminSections';

import { MessagesPage } from './pages/shared/MessagesPage';
import { ProfilePage } from './pages/shared/ProfilePage';

function ProtectedRoute({
  allowedRoles,
  children,
}: {
  allowedRoles: UserRole[];
  children: React.ReactNode;
}) {
  const { currentUser, loading } = useApp();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7FA]">
        <div className="rounded-2xl bg-white px-6 py-4 text-sm font-bold text-[#123C68] shadow-card">
          Cargando Cerca de la U...
        </div>
      </div>
    );
  }
  if (!currentUser) {
    return <Navigate to="/auth?tab=login" replace />;
  }
  if (!allowedRoles.includes(currentUser.role)) {
    const home =
      currentUser.role === 'owner'
        ? '/propietario'
        : currentUser.role === 'admin'
        ? '/admin'
        : '/estudiante';
    return <Navigate to={home} replace />;
  }
  return <AppLayout>{children}</AppLayout>;
}

function PublicOrLayout({ children }: { children: React.ReactNode }) {
  const { currentUser } = useApp();
  if (currentUser) {
    return <AppLayout>{children}</AppLayout>;
  }
  return <div className="min-h-screen bg-[#F4F7FA] py-4">{children}</div>;
}

function AppRoutes() {
  const { loading, error, refresh } = useApp();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7FA]">
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-4 text-sm font-bold text-[#123C68] shadow-card">
          Cargando plataforma Cerca de la U...
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7FA] p-4">
        <div className="max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-card">
          <h1 className="text-lg font-bold text-red-700">Error de conexión</h1>
          <p className="mt-2 text-xs text-slate-600">{error}</p>
          <button
            type="button"
            onClick={() => void refresh()}
            className="mt-4 rounded-xl bg-[#123C68] px-4 py-2 text-xs font-bold text-white"
          >
            Reintentar
          </button>
        </div>
      </div>
    );
  }

  return (
    <Routes>
      {/* Rutas públicas */}
      <Route path="/" element={<WelcomePage />} />
      <Route path="/auth" element={<AuthPage />} />
      <Route
        path="/buscar"
        element={
          <PublicOrLayout>
            <SearchResidencesPage />
          </PublicOrLayout>
        }
      />
      <Route
        path="/residencias/:id"
        element={
          <PublicOrLayout>
            <ResidenceDetailPage />
          </PublicOrLayout>
        }
      />

      {/* Rutas Estudiante */}
      <Route
        path="/estudiante"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentHomePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/solicitudes"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <StudentRequestsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/favoritos"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <FavoritesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/mi-residencia"
        element={
          <ProtectedRoute allowedRoles={['student']}>
            <MyResidencePage />
          </ProtectedRoute>
        }
      />

      {/* Rutas Propietario */}
      <Route
        path="/propietario"
        element={
          <ProtectedRoute allowedRoles={['owner']}>
            <OwnerDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/propietario/residencias"
        element={
          <ProtectedRoute allowedRoles={['owner']}>
            <OwnerResidencesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/propietario/habitaciones"
        element={
          <ProtectedRoute allowedRoles={['owner']}>
            <OwnerRoomsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/propietario/solicitudes"
        element={
          <ProtectedRoute allowedRoles={['owner']}>
            <OwnerRequestsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/propietario/residentes"
        element={
          <ProtectedRoute allowedRoles={['owner']}>
            <OwnerResidentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/propietario/inventario"
        element={
          <ProtectedRoute allowedRoles={['owner']}>
            <OwnerInventoryPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/propietario/servicios"
        element={
          <ProtectedRoute allowedRoles={['owner']}>
            <OwnerServicesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/propietario/incidencias"
        element={
          <ProtectedRoute allowedRoles={['owner']}>
            <OwnerIncidentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/propietario/pagos"
        element={
          <ProtectedRoute allowedRoles={['owner']}>
            <OwnerPaymentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/propietario/planes"
        element={
          <ProtectedRoute allowedRoles={['owner']}>
            <OwnerPlansPage />
          </ProtectedRoute>
        }
      />

      {/* Rutas Administrador General */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/usuarios"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminUsersPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/residencias"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminResidencesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/habitaciones"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminRoomsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/solicitudes"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminRequestsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/incidencias"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminIncidentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/denuncias"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminReportsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/planes"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminPlansPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/estadisticas"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminStatsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/anuncios"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminAnnouncementsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/configuracion"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AdminSettingsPage />
          </ProtectedRoute>
        }
      />

      {/* Rutas compartidas */}
      <Route
        path="/mensajes"
        element={
          <ProtectedRoute allowedRoles={['student', 'owner', 'admin']}>
            <MessagesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/perfil"
        element={
          <ProtectedRoute allowedRoles={['student', 'owner', 'admin']}>
            <ProfilePage />
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}

export default App;

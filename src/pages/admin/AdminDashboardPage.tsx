import React from 'react';
import {
  AlertTriangle,
  BedDouble,
  Building2,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileWarning,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApp } from '../../context/AppContext';
import { StatCard } from '../../components/ui/StatCard';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { formatDateTime } from '../../utils/formatters';

export const AdminDashboardPage: React.FC = () => {
  const { snapshot } = useApp();
  if (!snapshot) return null;

  const totalUsers = snapshot.profiles.length;
  const totalStudents = snapshot.profiles.filter((p) => p.role === 'student').length;
  const totalOwners = snapshot.profiles.filter((p) => p.role === 'owner').length;
  const activeResidences = snapshot.residences.filter(
    (r) => r.approval_status === 'approved' && r.is_active
  ).length;
  const pendingResidences = snapshot.residences.filter((r) => r.approval_status === 'pending');
  const availableRooms = snapshot.rooms.filter((rm) => rm.status === 'disponible').length;
  const totalRequests = snapshot.rental_requests.length;
  const totalIncidents = snapshot.incidents.length;
  const openIncidents = snapshot.incidents.filter((i) =>
    ['pendiente', 'en_revision', 'en_proceso'].includes(i.status)
  ).length;
  const resolvedIncidents = snapshot.incidents.filter((i) =>
    ['resuelto', 'cerrado'].includes(i.status)
  ).length;

  const summaryChart = [
    { name: 'Estudiantes', Total: totalStudents },
    { name: 'Propietarios', Total: totalOwners },
    { name: 'Res. Activas', Total: activeResidences },
    { name: 'Hab. Disp.', Total: availableRooms },
    { name: 'Solicitudes', Total: totalRequests },
    { name: 'Incidencias', Total: totalIncidents },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#123C68]">Panel del Administrador General</h1>
          <p className="text-xs text-slate-500">
            Supervisión global de usuarios, verificación de propietarios, aprobación de residencias, denuncias y moneda local
          </p>
        </div>
        <Link
          to="/admin/configuracion"
          className="rounded-xl bg-[#123C68] px-4 py-2 text-xs font-bold text-white hover:bg-[#2875B9]"
        >
          Moneda: {snapshot.app_settings.currency_symbol} {snapshot.app_settings.currency_code}
        </Link>
      </div>

      {/* 10 Estadísticas generales */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard title="Total usuarios" value={totalUsers} icon={Users} tone="dark" />
        <StatCard title="Estudiantes" value={totalStudents} icon={Users} tone="blue" />
        <StatCard title="Propietarios" value={totalOwners} icon={UserCheck} tone="blue" />
        <StatCard title="Residencias activas" value={activeResidences} icon={Building2} tone="green" />
        <StatCard
          title="Pendientes aprobación"
          value={pendingResidences.length}
          icon={Clock}
          tone={pendingResidences.length > 0 ? 'orange' : 'green'}
        />

        <StatCard title="Hab. disponibles" value={availableRooms} icon={BedDouble} tone="green" />
        <StatCard title="Solicitudes" value={totalRequests} icon={ClipboardList} tone="blue" />
        <StatCard title="Incidencias totales" value={totalIncidents} icon={AlertTriangle} tone="orange" />
        <StatCard title="Sin resolver" value={openIncidents} icon={FileWarning} tone={openIncidents > 0 ? 'red' : 'green'} />
        <StatCard title="Solucionadas" value={resolvedIncidents} icon={CheckCircle2} tone="green" />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="yummy-card rounded-3xl p-5 lg:col-span-7">
          <h2 className="text-base font-extrabold text-[#123C68]">Resumen operativo de la plataforma</h2>
          <div className="mt-4 h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summaryChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="Total" fill="#2875B9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-4 lg:col-span-5">
          <div className="yummy-card rounded-3xl p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#123C68]">
                <ShieldCheck className="h-4 w-4 text-[#2875B9]" /> Residencias por verificar ({pendingResidences.length})
              </h2>
              <Link to="/admin/residencias" className="text-xs font-bold text-[#2875B9] hover:underline">
                Revisar
              </Link>
            </div>
            <div className="space-y-2">
              {pendingResidences.map((r) => (
                <div key={r.id} className="flex items-center justify-between rounded-xl bg-[#F4F7FA] p-2.5 text-xs">
                  <span className="font-bold text-[#123C68]">{r.name}</span>
                  <Badge tone="orange">Pendiente</Badge>
                </div>
              ))}
              {pendingResidences.length === 0 && (
                <p className="text-xs text-slate-500">Todas las residencias han sido revisadas.</p>
              )}
            </div>
          </div>

          <div className="yummy-card rounded-3xl p-5">
            <h2 className="mb-3 text-sm font-extrabold text-[#123C68]">Auditoría reciente</h2>
            <div className="space-y-2">
              {snapshot.audit_logs.slice(0, 4).map((a) => (
                <div key={a.id} className="rounded-xl bg-[#F4F7FA] p-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <Badge tone={toneFromStatus('approved')}>{a.action}</Badge>
                    <span className="text-[10px] text-slate-400">{formatDateTime(a.created_at)}</span>
                  </div>
                  <p className="mt-1 text-slate-600">
                    Entidad: {a.entity_type} ({a.entity_id})
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

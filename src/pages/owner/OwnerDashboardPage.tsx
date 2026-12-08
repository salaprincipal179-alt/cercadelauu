import React from 'react';
import {
  AlertTriangle,
  BedDouble,
  Building2,
  CheckCircle2,
  Clock,
  DoorOpen,
  Package,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { StatCard } from '../../components/ui/StatCard';
import { Badge, toneFromStatus } from '../../components/ui/Badge';
import { formatCurrency, formatDateTime, INCIDENT_STATUS_LABELS, REQUEST_STATUS_LABELS } from '../../utils/formatters';

export const OwnerDashboardPage: React.FC = () => {
  const { snapshot, currentUser } = useApp();
  if (!snapshot || !currentUser) return null;

  const myResidences = snapshot.residences.filter((r) => r.owner_id === currentUser.id);
  const myResIds = new Set(myResidences.map((r) => r.id));

  const myRooms = snapshot.rooms.filter((rm) => myResIds.has(rm.residence_id));
  const occupiedRooms = myRooms.filter((rm) => rm.status === 'ocupada').length;
  const availableRooms = myRooms.filter((rm) => rm.status === 'disponible').length;

  const myResidents = snapshot.residents.filter(
    (res) => res.owner_id === currentUser.id && res.rental_status === 'activo'
  );
  const myIncidents = snapshot.incidents.filter((i) => i.owner_id === currentUser.id);
  const pendingIncidents = myIncidents.filter((i) => i.status === 'pendiente' || i.status === 'en_revision').length;
  const inProgressIncidents = myIncidents.filter((i) => i.status === 'en_proceso').length;
  const resolvedIncidents = myIncidents.filter((i) => i.status === 'resuelto' || i.status === 'cerrado').length;

  const myServices = snapshot.residence_services.filter((s) => myResIds.has(s.residence_id));
  const serviceAlerts = myServices.filter((s) => s.status !== 'Disponible');

  const lowInventory = snapshot.inventory_items.filter(
    (item) => myResIds.has(item.residence_id) && (item.quantity <= item.min_quantity || item.status === 'danado' || item.status === 'agotado')
  );

  const myPayments = snapshot.payments.filter((p) => p.owner_id === currentUser.id);
  const pendingPayments = myPayments.filter((p) => p.status === 'pendiente' || p.status === 'vencido' || p.status === 'en_verificacion');

  const myRequests = snapshot.rental_requests.filter((rq) => myResIds.has(rq.residence_id));

  const occupancyChartData = myResidences.map((res) => {
    const rooms = myRooms.filter((rm) => rm.residence_id === res.id);
    return {
      name: res.name.length > 16 ? `${res.name.slice(0, 15)}…` : res.name,
      Ocupadas: rooms.filter((rm) => rm.status === 'ocupada').length,
      Disponibles: rooms.filter((rm) => rm.status === 'disponible').length,
    };
  });

  const incidentPieData = [
    { name: 'Pendientes', value: pendingIncidents, color: '#EA580C' },
    { name: 'En proceso', value: inProgressIncidents, color: '#2875B9' },
    { name: 'Resueltos', value: resolvedIncidents, color: '#16A34A' },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#123C68]">Dashboard del Propietario</h1>
          <p className="text-xs text-slate-500">
            Control integral de tus residencias, habitaciones, inventario, servicios, incidencias y pagos
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/propietario/residencias"
            className="rounded-xl bg-[#123C68] px-4 py-2 text-xs font-bold text-white hover:bg-[#2875B9]"
          >
            + Gestionar residencias
          </Link>
          <Link
            to="/propietario/servicios"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-[#123C68] hover:bg-[#EAF2F8]"
          >
            Actualizar servicios
          </Link>
        </div>
      </div>

      {/* Alertas críticas */}
      {(serviceAlerts.length > 0 || lowInventory.length > 0) && (
        <div className="grid gap-3 md:grid-cols-2">
          {serviceAlerts.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-amber-900">
                  <Wrench className="h-4 w-4" /> Alertas de servicios básicos ({serviceAlerts.length})
                </h2>
                <Link to="/propietario/servicios" className="text-xs font-bold text-amber-800 underline">
                  Atender
                </Link>
              </div>
              <ul className="mt-2 space-y-1 text-xs text-amber-900">
                {serviceAlerts.map((sa) => {
                  const res = myResidences.find((r) => r.id === sa.residence_id);
                  return (
                    <li key={sa.id}>
                      • <strong>{res?.name}</strong> — {sa.label}: <strong>{sa.status}</strong>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {lowInventory.length > 0 && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-sm font-extrabold text-red-900">
                  <Package className="h-4 w-4" /> Alertas de inventario ({lowInventory.length})
                </h2>
                <Link to="/propietario/inventario" className="text-xs font-bold text-red-800 underline">
                  Revisar
                </Link>
              </div>
              <ul className="mt-2 space-y-1 text-xs text-red-900">
                {lowInventory.slice(0, 4).map((it) => (
                  <li key={it.id}>
                    • <strong>{it.name}</strong> ({it.quantity} disp. / mín. {it.min_quantity})
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* 10 KPIs solicitados */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard title="Residencias" value={myResidences.length} icon={Building2} tone="dark" />
        <StatCard title="Total habitaciones" value={myRooms.length} icon={BedDouble} tone="blue" />
        <StatCard title="Ocupadas" value={occupiedRooms} icon={Users} tone="green" />
        <StatCard title="Disponibles" value={availableRooms} icon={DoorOpen} tone="blue" />
        <StatCard title="Residentes activos" value={myResidents.length} icon={Users} tone="green" />

        <StatCard title="Reportes pendientes" value={pendingIncidents} icon={AlertTriangle} tone="red" />
        <StatCard title="Reportes en proceso" value={inProgressIncidents} icon={Clock} tone="orange" />
        <StatCard title="Reportes resueltos" value={resolvedIncidents} icon={CheckCircle2} tone="green" />
        <StatCard title="Alertas servicios" value={serviceAlerts.length} icon={Wrench} tone={serviceAlerts.length > 0 ? 'orange' : 'green'} />
        <StatCard
          title="Pagos pendientes"
          value={pendingPayments.length}
          subtitle={formatCurrency(
            pendingPayments.reduce((acc, p) => acc + p.amount, 0),
            snapshot.app_settings
          )}
          icon={Wallet}
          tone={pendingPayments.length > 0 ? 'orange' : 'green'}
        />
      </div>

      {/* Gráficos */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="yummy-card rounded-3xl p-5 lg:col-span-7">
          <h2 className="text-base font-extrabold text-[#123C68]">Ocupación por residencia</h2>
          <div className="mt-4 h-64 w-full">
            {occupancyChartData.length === 0 ? (
              <p className="pt-20 text-center text-xs text-slate-400">Registra residencias y habitaciones para visualizar ocupación.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={occupancyChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="Ocupadas" fill="#123C68" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="Disponibles" fill="#2875B9" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="yummy-card rounded-3xl p-5 lg:col-span-5">
          <h2 className="text-base font-extrabold text-[#123C68]">Distribución de incidencias</h2>
          <div className="mt-4 h-64 w-full">
            {incidentPieData.length === 0 ? (
              <p className="pt-20 text-center text-xs text-slate-400">Sin incidencias registradas.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={incidentPieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                    {incidentPieData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Actividad reciente */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="yummy-card rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#123C68]">Solicitudes recientes</h2>
            <Link to="/propietario/solicitudes" className="text-xs font-bold text-[#2875B9] hover:underline">
              Ver todas
            </Link>
          </div>
          <div className="space-y-2.5">
            {myRequests.slice(0, 4).map((rq) => {
              const st = snapshot.profiles.find((p) => p.id === rq.student_id);
              const res = myResidences.find((r) => r.id === rq.residence_id);
              return (
                <div key={rq.id} className="flex items-center justify-between rounded-xl bg-[#F4F7FA] p-3 text-xs">
                  <div>
                    <p className="font-bold text-[#123C68]">{st?.full_name || 'Estudiante'}</p>
                    <p className="text-slate-500">{res?.name} • {formatDateTime(rq.created_at)}</p>
                  </div>
                  <Badge tone={toneFromStatus(rq.status)}>{REQUEST_STATUS_LABELS[rq.status]}</Badge>
                </div>
              );
            })}
            {myRequests.length === 0 && <p className="text-xs text-slate-500">Sin solicitudes recientes.</p>}
          </div>
        </div>

        <div className="yummy-card rounded-3xl p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#123C68]">Incidencias recientes</h2>
            <Link to="/propietario/incidencias" className="text-xs font-bold text-[#2875B9] hover:underline">
              Gestionar
            </Link>
          </div>
          <div className="space-y-2.5">
            {myIncidents.slice(0, 4).map((inc) => (
              <div key={inc.id} className="flex items-center justify-between rounded-xl bg-[#F4F7FA] p-3 text-xs">
                <div className="min-w-0 pr-2">
                  <p className="font-bold text-[#123C68]">
                    {inc.code} — {inc.description.slice(0, 55)}
                  </p>
                  <p className="text-slate-500">{formatDateTime(inc.created_at)}</p>
                </div>
                <Badge tone={toneFromStatus(inc.status)}>{INCIDENT_STATUS_LABELS[inc.status]}</Badge>
              </div>
            ))}
            {myIncidents.length === 0 && <p className="text-xs text-slate-500">Sin incidencias recientes.</p>}
          </div>
        </div>
      </div>
    </div>
  );
};

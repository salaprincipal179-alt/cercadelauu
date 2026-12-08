import type {
  AppSettings,
  BasicServiceType,
  IncidentCategory,
  IncidentPriority,
  IncidentStatus,
  InventoryCategory,
  InventoryStatus,
  PaymentStatus,
  RequestStatus,
  RoomStatus,
} from '../types/domain';

export function formatCurrency(amount: number, settings?: Pick<AppSettings, 'currency_symbol' | 'currency_code'>): string {
  const symbol = settings?.currency_symbol || '$';
  const code = settings?.currency_code || 'USD';
  const formatted = new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
  return `${symbol}${formatted} ${code}`;
}

export function formatDate(isoOrDate: string | null | undefined): string {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return isoOrDate;
  return new Intl.DateTimeFormat('es-ES', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(d);
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('es-ES', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

/**
 * Calcula la distancia real en kilómetros entre dos coordenadas geográficas
 * usando la fórmula de Haversine.
 */
export function calculateDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(2)} km`;
}

export function maskDocumentId(doc: string): string {
  if (!doc) return 'No registrado';
  const clean = doc.trim();
  if (clean.length <= 4) return '••••';
  return `${'•'.repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`;
}

export const SERVICE_SUGGESTED_STATUSES: Record<BasicServiceType, string[]> = {
  agua: ['Disponible', 'Nivel bajo', 'Sin suministro', 'En revisión'],
  gas: ['Disponible', 'Por reponer', 'Agotado'],
  electricidad: ['Disponible', 'Interrupción', 'Falla reportada'],
  internet: ['Disponible', 'Lento', 'Sin conexión', 'En reparación'],
  otros: ['Disponible', 'Nivel bajo', 'En revisión', 'No disponible'],
};

export const SERVICE_LABELS: Record<BasicServiceType, string> = {
  agua: 'Agua potable',
  gas: 'Gas doméstico',
  electricidad: 'Electricidad',
  internet: 'Internet / Wi-Fi',
  otros: 'Otros servicios',
};

export const INCIDENT_CATEGORY_LABELS: Record<IncidentCategory, string> = {
  falta_agua: 'Falta de agua',
  falta_gas: 'Falta de gas',
  fallas_electricas: 'Fallas eléctricas',
  problemas_internet: 'Problemas de internet',
  filtraciones: 'Filtraciones',
  danos_banos: 'Daños en baños',
  problemas_cocina: 'Problemas de cocina',
  danos_mobiliario: 'Daños de mobiliario',
  problemas_convivencia: 'Problemas de convivencia',
  otras_incidencias: 'Otras incidencias',
};

export const INCIDENT_PRIORITY_LABELS: Record<IncidentPriority, string> = {
  baja: 'Baja',
  media: 'Media',
  alta: 'Alta',
  urgente: 'Urgente',
};

export const INCIDENT_STATUS_LABELS: Record<IncidentStatus, string> = {
  pendiente: 'Pendiente',
  en_revision: 'En revisión',
  en_proceso: 'En proceso',
  resuelto: 'Resuelto',
  cerrado: 'Cerrado',
};

export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  pendiente: 'Pendiente',
  aprobada: 'Aprobada',
  rechazada: 'Rechazada',
  visita_programada: 'Visita programada',
  alquiler_confirmado: 'Alquiler confirmado',
  cancelada: 'Cancelada',
};

export const ROOM_STATUS_LABELS: Record<RoomStatus, string> = {
  disponible: 'Disponible',
  ocupada: 'Ocupada',
  reservada: 'Reservada',
  mantenimiento: 'En mantenimiento',
};

export const INVENTORY_CATEGORY_LABELS: Record<InventoryCategory, string> = {
  gas: 'Gas',
  agua: 'Agua',
  electrodomesticos: 'Electrodomésticos',
  mobiliario: 'Mobiliario',
  equipos_electricos: 'Equipos eléctricos',
  equipos_internet: 'Equipos de internet',
  utensilios: 'Utensilios',
  limpieza: 'Limpieza',
  otros: 'Otros',
};

export const INVENTORY_STATUS_LABELS: Record<InventoryStatus, string> = {
  disponible: 'Disponible',
  en_uso: 'En uso',
  bajo_inventario: 'Bajo inventario',
  agotado: 'Agotado',
  danado: 'Dañado',
  en_reparacion: 'En reparación',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pendiente: 'Pendiente',
  pagado: 'Pagado',
  vencido: 'Vencido',
  en_verificacion: 'En verificación',
};

export function createId(prefix = ''): string {
  const uuid = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return prefix ? `${prefix}-${uuid}` : uuid;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'));
    reader.readAsDataURL(file);
  });
}

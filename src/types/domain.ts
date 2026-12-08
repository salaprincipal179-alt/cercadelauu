export type UserRole = 'student' | 'owner' | 'admin';

export type GenderPolicy = 'masculina' | 'femenina' | 'mixta';
export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export type RoomType = 'individual' | 'compartida' | 'estudio';
export type RoomStatus = 'disponible' | 'ocupada' | 'reservada' | 'mantenimiento';

export type RequestStatus =
  | 'pendiente'
  | 'aprobada'
  | 'rechazada'
  | 'visita_programada'
  | 'alquiler_confirmado'
  | 'cancelada';

export type RentalStatus = 'activo' | 'finalizado' | 'cancelado';
export type ResidentRentalStatus = 'activo' | 'finalizado' | 'suspendido';

export type InventoryCategory =
  | 'gas'
  | 'agua'
  | 'electrodomesticos'
  | 'mobiliario'
  | 'equipos_electricos'
  | 'equipos_internet'
  | 'utensilios'
  | 'limpieza'
  | 'otros';

export type InventoryStatus =
  | 'disponible'
  | 'en_uso'
  | 'bajo_inventario'
  | 'agotado'
  | 'danado'
  | 'en_reparacion';

export type InventoryMovementType =
  | 'entrada'
  | 'salida'
  | 'consumo'
  | 'reposicion'
  | 'dano'
  | 'ajuste';

export type BasicServiceType = 'agua' | 'gas' | 'electricidad' | 'internet' | 'otros';

export type IncidentKind = 'incidencia' | 'queja';
export type IncidentCategory =
  | 'falta_agua'
  | 'falta_gas'
  | 'fallas_electricas'
  | 'problemas_internet'
  | 'filtraciones'
  | 'danos_banos'
  | 'problemas_cocina'
  | 'danos_mobiliario'
  | 'problemas_convivencia'
  | 'otras_incidencias';

export type IncidentPriority = 'baja' | 'media' | 'alta' | 'urgente';
export type IncidentStatus = 'pendiente' | 'en_revision' | 'en_proceso' | 'resuelto' | 'cerrado';

export type PaymentStatus = 'pendiente' | 'pagado' | 'vencido' | 'en_verificacion';
export type ReportStatus = 'pendiente' | 'en_revision' | 'resuelta' | 'desestimada';
export type PlanCode = 'basic' | 'premium';
export type BillingCycle = 'monthly' | 'annual';
export type SubscriptionStatus = 'active' | 'pending_verification' | 'expired' | 'cancelled';
export type SubscriptionPaymentStatus = 'pendiente' | 'en_verificacion' | 'pagado' | 'rechazado';

export interface Profile {
  id: string;
  role: UserRole;
  full_name: string;
  email: string;
  phone: string;
  avatar_url: string;
  document_id: string;
  university_id: string | null;
  career: string;
  is_verified: boolean;
  is_suspended: boolean;
  suspension_reason: string;
  created_at: string;
  updated_at: string;
}

export interface University {
  id: string;
  name: string;
  short_name: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  is_active: boolean;
  created_at: string;
}

export interface ResidenceServicesFlags {
  agua: boolean;
  gas: boolean;
  electricidad: boolean;
  internet: boolean;
  mobiliario: boolean;
  lavadora: boolean;
  cocina: boolean;
}

export interface Residence {
  id: string;
  owner_id: string;
  name: string;
  description: string;
  address: string;
  neighborhood: string;
  city: string;
  latitude: number;
  longitude: number;
  gender_policy: GenderPolicy;
  base_price: number;
  photos: string[];
  services: ResidenceServicesFlags;
  amenities: string[];
  rules: string[];
  nearest_university_id: string | null;
  is_active: boolean;
  approval_status: ApprovalStatus;
  rejection_reason: string;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface Room {
  id: string;
  residence_id: string;
  code: string;
  name: string;
  room_type: RoomType;
  capacity: number;
  price: number;
  description: string;
  photos: string[];
  status: RoomStatus;
  amenities: string[];
  created_at: string;
  updated_at: string;
}

export interface RentalRequest {
  id: string;
  student_id: string;
  residence_id: string;
  room_id: string;
  status: RequestStatus;
  desired_move_in_date: string;
  visit_date: string | null;
  student_message: string;
  owner_response: string;
  created_at: string;
  updated_at: string;
}

export interface Rental {
  id: string;
  residence_id: string;
  room_id: string;
  student_id: string;
  owner_id: string;
  request_id: string | null;
  monthly_rent: number;
  start_date: string;
  end_date: string | null;
  conditions: string;
  status: RentalStatus;
  created_at: string;
  updated_at: string;
}

export interface Resident {
  id: string;
  rental_id: string | null;
  residence_id: string;
  room_id: string;
  student_id: string | null;
  owner_id: string;
  full_name: string;
  photo_url: string;
  document_id_protected: string;
  phone: string;
  email: string;
  move_in_date: string;
  move_out_date: string | null;
  rental_status: ResidentRentalStatus;
  internal_observations: string;
  created_at: string;
  updated_at: string;
}

export interface InventoryItem {
  id: string;
  residence_id: string;
  room_id: string | null;
  name: string;
  category: InventoryCategory;
  quantity: number;
  min_quantity: number;
  location: string;
  status: InventoryStatus;
  registered_at: string;
  last_reviewed_at: string;
  observations: string;
  photo_url: string;
  created_at: string;
  updated_at: string;
}

export interface InventoryMovement {
  id: string;
  item_id: string;
  residence_id: string;
  movement_type: InventoryMovementType;
  quantity_delta: number;
  previous_quantity: number;
  new_quantity: number;
  reason: string;
  performed_by: string | null;
  created_at: string;
}

export interface ResidenceService {
  id: string;
  residence_id: string;
  service_type: BasicServiceType;
  label: string;
  status: string;
  updated_at: string;
  updated_by: string | null;
  observations: string;
}

export interface ResidenceServiceLog {
  id: string;
  service_id: string;
  residence_id: string;
  previous_status: string;
  new_status: string;
  observations: string;
  changed_by: string | null;
  created_at: string;
}

export interface Incident {
  id: string;
  code: string;
  student_id: string;
  residence_id: string;
  room_id: string | null;
  owner_id: string;
  report_kind: IncidentKind;
  category: IncidentCategory;
  description: string;
  evidences: string[];
  priority: IncidentPriority;
  status: IncidentStatus;
  assigned_to: string;
  owner_response: string;
  resolution_applied: string;
  is_confidential: boolean;
  archived_at: string | null;
  closed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface IncidentUpdate {
  id: string;
  incident_id: string;
  author_id: string;
  author_role: UserRole;
  update_type: 'estado' | 'respuesta' | 'aclaracion' | 'solucion' | 'auditoria';
  previous_status: IncidentStatus | null;
  new_status: IncidentStatus | null;
  message: string;
  created_at: string;
}

export interface Payment {
  id: string;
  rental_id: string | null;
  residence_id: string;
  room_id: string | null;
  student_id: string;
  owner_id: string;
  concept: string;
  period_month: string;
  due_date: string;
  amount: number;
  paid_at: string | null;
  payment_method: string;
  receipt_url: string;
  status: PaymentStatus;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  body: string;
  category: string;
  link: string;
  is_read: boolean;
  created_at: string;
}

export interface Conversation {
  id: string;
  residence_id: string;
  request_id: string | null;
  student_id: string;
  owner_id: string;
  last_message_at: string;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface Favorite {
  id: string;
  student_id: string;
  residence_id: string;
  created_at: string;
}

export interface Review {
  id: string;
  residence_id: string;
  student_id: string;
  rating: number;
  comment: string;
  created_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  target_role: 'all' | 'student' | 'owner';
  is_active: boolean;
  created_by: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  details: Record<string, unknown>;
  created_at: string;
}

export interface PlatformReport {
  id: string;
  reporter_id: string;
  target_type: 'residence' | 'user' | 'incident';
  target_id: string;
  reason: string;
  description: string;
  status: ReportStatus;
  admin_notes: string;
  created_at: string;
  updated_at: string;
}

export interface AppSettings {
  id: string;
  platform_name: string;
  city_name: string;
  currency_code: string;
  currency_symbol: string;
  accommodation_categories: string[];
  updated_by: string | null;
  updated_at: string;
}

export interface SubscriptionPlan {
  id: string;
  code: PlanCode;
  name: string;
  tagline: string;
  monthly_price: number;
  annual_price: number;
  max_residences: number;
  max_rooms: number;
  priority_listing: boolean;
  advanced_inventory: boolean;
  features: string[];
  is_popular: boolean;
  is_active: boolean;
  updated_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  plan_code: PlanCode;
  billing_cycle: BillingCycle;
  status: SubscriptionStatus;
  started_at: string;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SubscriptionPayment {
  id: string;
  subscription_id: string | null;
  user_id: string;
  plan_code: PlanCode;
  billing_cycle: BillingCycle;
  amount: number;
  payment_method: string;
  receipt_url: string;
  status: SubscriptionPaymentStatus;
  notes: string;
  reviewed_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface SearchFilters {
  query: string;
  universityId: string;
  location: string;
  minPrice: string;
  maxPrice: string;
  roomType: '' | RoomType;
  genderPolicy: '' | GenderPolicy;
  onlyAvailable: boolean;
  services: Array<keyof ResidenceServicesFlags>;
}

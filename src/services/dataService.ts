import { createInitialDemoDatabase, DEMO_PASSWORDS, type DemoDatabase } from '../data/demoSeed';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  Announcement,
  AppSettings,
  ApprovalStatus,
  AuditLog,
  BasicServiceType,
  BillingCycle,
  Conversation,
  Favorite,
  Incident,
  IncidentCategory,
  IncidentKind,
  IncidentPriority,
  IncidentStatus,
  IncidentUpdate,
  InventoryCategory,
  InventoryItem,
  InventoryMovement,
  InventoryMovementType,
  InventoryStatus,
  Message,
  Notification,
  Payment,
  PaymentStatus,
  PlanCode,
  PlatformReport,
  Profile,
  Rental,
  RentalRequest,
  ReportStatus,
  RequestStatus,
  Residence,
  ResidenceService,
  ResidenceServiceLog,
  Resident,
  Review,
  Room,
  Subscription,
  SubscriptionPayment,
  SubscriptionPlan,
  University,
  UserRole,
} from '../types/domain';
import { createId, fileToDataUrl } from '../utils/formatters';

const DEMO_DB_KEY = 'cerca_de_la_u_demo_db_v1';
const DEMO_SESSION_KEY = 'cerca_de_la_u_demo_session_v1';
const DEMO_PASSWORDS_KEY = 'cerca_de_la_u_demo_passwords_v1';

export type AppSnapshot = DemoDatabase & {
  currentUser: Profile | null;
  mode: 'supabase' | 'demo';
};

function loadDemoDb(): DemoDatabase {
  const raw = localStorage.getItem(DEMO_DB_KEY);
  if (!raw) {
    const initial = createInitialDemoDatabase();
    localStorage.setItem(DEMO_DB_KEY, JSON.stringify(initial));
    return initial;
  }
  try {
    return JSON.parse(raw) as DemoDatabase;
  } catch {
    const initial = createInitialDemoDatabase();
    localStorage.setItem(DEMO_DB_KEY, JSON.stringify(initial));
    return initial;
  }
}

function saveDemoDb(db: DemoDatabase): void {
  localStorage.setItem(DEMO_DB_KEY, JSON.stringify(db));
}

function loadDemoPasswords(): Record<string, string> {
  const raw = localStorage.getItem(DEMO_PASSWORDS_KEY);
  if (!raw) {
    localStorage.setItem(DEMO_PASSWORDS_KEY, JSON.stringify(DEMO_PASSWORDS));
    return { ...DEMO_PASSWORDS };
  }
  try {
    return { ...DEMO_PASSWORDS, ...(JSON.parse(raw) as Record<string, string>) };
  } catch {
    return { ...DEMO_PASSWORDS };
  }
}

function saveDemoPasswords(map: Record<string, string>): void {
  localStorage.setItem(DEMO_PASSWORDS_KEY, JSON.stringify(map));
}

function addDemoNotification(
  db: DemoDatabase,
  userId: string,
  title: string,
  body: string,
  category: string,
  link: string
): void {
  db.notifications.unshift({
    id: createId('notif'),
    user_id: userId,
    title,
    body,
    category,
    link,
    is_read: false,
    created_at: new Date().toISOString(),
  });
}

function addDemoAudit(
  db: DemoDatabase,
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  details: Record<string, unknown> = {}
): void {
  db.audit_logs.unshift({
    id: createId('aud'),
    actor_id: actorId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
    created_at: new Date().toISOString(),
  });
}

async function sbSafe<T>(promise: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await promise;
  if (error) {
    throw new Error(error.message);
  }
  if (data === null) {
    throw new Error('No se recibieron datos desde el servidor.');
  }
  return data;
}

export const dataService = {
  getMode(): 'supabase' | 'demo' {
    return isSupabaseConfigured ? 'supabase' : 'demo';
  },

  resetDemo(): AppSnapshot {
    const initial = createInitialDemoDatabase();
    saveDemoDb(initial);
    saveDemoPasswords({ ...DEMO_PASSWORDS });
    localStorage.removeItem(DEMO_SESSION_KEY);
    return { ...initial, currentUser: null, mode: 'demo' };
  },

  async loadSnapshot(): Promise<AppSnapshot> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const sessionId = localStorage.getItem(DEMO_SESSION_KEY);
      const currentUser = sessionId ? db.profiles.find((p) => p.id === sessionId) ?? null : null;
      if (currentUser?.is_suspended) {
        localStorage.removeItem(DEMO_SESSION_KEY);
        return { ...db, currentUser: null, mode: 'demo' };
      }
      return { ...db, currentUser, mode: 'demo' };
    }

    const { data: sessionData } = await supabase.auth.getSession();
    const authUser = sessionData.session?.user ?? null;

    let currentUser: Profile | null = null;
    if (authUser) {
      const { data: prof } = await supabase.from('profiles').select('*').eq('id', authUser.id).maybeSingle();
      if (prof && !prof.is_suspended) {
        currentUser = prof as Profile;
      } else if (prof?.is_suspended) {
        await supabase.auth.signOut();
      }
    }

    const [
      universitiesRes,
      residencesRes,
      roomsRes,
      settingsRes,
      announcementsRes,
      reviewsRes,
      servicesRes,
      plansRes,
    ] = await Promise.all([
      supabase.from('universities').select('*').order('name'),
      supabase.from('residences').select('*').order('created_at', { ascending: false }),
      supabase.from('rooms').select('*').order('code'),
      supabase.from('app_settings').select('*').eq('id', 'default').maybeSingle(),
      supabase.from('announcements').select('*').order('created_at', { ascending: false }),
      supabase.from('reviews').select('*').order('created_at', { ascending: false }),
      supabase.from('residence_services').select('*'),
      supabase.from('subscription_plans').select('*').order('monthly_price'),
    ]);

    const demoDefaults = createInitialDemoDatabase();
    const emptyBase: Omit<AppSnapshot, 'currentUser' | 'mode'> = {
      profiles: [],
      universities: (universitiesRes.data as University[]) || [],
      residences: (residencesRes.data as Residence[]) || [],
      rooms: (roomsRes.data as Room[]) || [],
      rental_requests: [],
      rentals: [],
      residents: [],
      inventory_items: [],
      inventory_movements: [],
      residence_services: (servicesRes.data as ResidenceService[]) || [],
      residence_service_logs: [],
      incidents: [],
      incident_updates: [],
      payments: [],
      notifications: [],
      conversations: [],
      messages: [],
      favorites: [],
      reviews: (reviewsRes.data as Review[]) || [],
      announcements: (announcementsRes.data as Announcement[]) || [],
      audit_logs: [],
      platform_reports: [],
      app_settings: (settingsRes.data as AppSettings) || demoDefaults.app_settings,
      subscription_plans: (plansRes.data as SubscriptionPlan[])?.length
        ? (plansRes.data as SubscriptionPlan[])
        : demoDefaults.subscription_plans,
      subscriptions: [],
      subscription_payments: [],
    };

    if (!currentUser) {
      // Cargar perfiles públicos básicos de propietarios para mostrar nombre de propietario en detalle de residencia
      const { data: ownerProfiles } = await supabase.from('profiles').select('*').eq('role', 'owner');
      emptyBase.profiles = (ownerProfiles as Profile[]) || [];
      return { ...emptyBase, currentUser: null, mode: 'supabase' };
    }

    const [
      profilesRes,
      requestsRes,
      rentalsRes,
      residentsRes,
      invRes,
      invMovRes,
      srvLogsRes,
      incidentsRes,
      incUpdatesRes,
      paymentsRes,
      notifRes,
      convRes,
      msgRes,
      favRes,
      auditRes,
      reportsRes,
      subsRes,
      subPaymentsRes,
    ] = await Promise.all([
      supabase.from('profiles').select('*'),
      supabase.from('rental_requests').select('*').order('created_at', { ascending: false }),
      supabase.from('rentals').select('*').order('created_at', { ascending: false }),
      currentUser.role === 'student'
        ? Promise.resolve({ data: [] })
        : supabase.from('residents').select('*').order('created_at', { ascending: false }),
      currentUser.role === 'student'
        ? Promise.resolve({ data: [] })
        : supabase.from('inventory_items').select('*').order('name'),
      currentUser.role === 'student'
        ? Promise.resolve({ data: [] })
        : supabase.from('inventory_movements').select('*').order('created_at', { ascending: false }),
      supabase.from('residence_service_logs').select('*').order('created_at', { ascending: false }),
      supabase.from('incidents').select('*').order('created_at', { ascending: false }),
      supabase.from('incident_updates').select('*').order('created_at', { ascending: true }),
      supabase.from('payments').select('*').order('due_date', { ascending: false }),
      supabase.from('notifications').select('*').eq('user_id', currentUser.id).order('created_at', { ascending: false }),
      supabase.from('conversations').select('*').order('last_message_at', { ascending: false }),
      supabase.from('messages').select('*').order('created_at', { ascending: true }),
      supabase.from('favorites').select('*').eq('student_id', currentUser.id),
      currentUser.role === 'admin'
        ? supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(200)
        : Promise.resolve({ data: [] }),
      supabase.from('platform_reports').select('*').order('created_at', { ascending: false }),
      supabase.from('subscriptions').select('*'),
      supabase.from('subscription_payments').select('*').order('created_at', { ascending: false }),
    ]);

    return {
      ...emptyBase,
      profiles: (profilesRes.data as Profile[]) || [],
      rental_requests: (requestsRes.data as RentalRequest[]) || [],
      rentals: (rentalsRes.data as Rental[]) || [],
      residents: (residentsRes.data as Resident[]) || [],
      inventory_items: (invRes.data as InventoryItem[]) || [],
      inventory_movements: (invMovRes.data as InventoryMovement[]) || [],
      residence_service_logs: (srvLogsRes.data as ResidenceServiceLog[]) || [],
      incidents: (incidentsRes.data as Incident[]) || [],
      incident_updates: (incUpdatesRes.data as IncidentUpdate[]) || [],
      payments: (paymentsRes.data as Payment[]) || [],
      notifications: (notifRes.data as Notification[]) || [],
      conversations: (convRes.data as Conversation[]) || [],
      messages: (msgRes.data as Message[]) || [],
      favorites: (favRes.data as Favorite[]) || [],
      audit_logs: (auditRes.data as AuditLog[]) || [],
      platform_reports: (reportsRes.data as PlatformReport[]) || [],
      subscriptions: (subsRes.data as Subscription[]) || [],
      subscription_payments: (subPaymentsRes.data as SubscriptionPayment[]) || [],
      currentUser,
      mode: 'supabase',
    };
  },

  async login(email: string, password: string): Promise<Profile> {
    const cleanEmail = email.trim().toLowerCase();
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const passwords = loadDemoPasswords();
      const user = db.profiles.find((p) => p.email.toLowerCase() === cleanEmail);
      if (!user || passwords[cleanEmail] !== password) {
        throw new Error('Correo o contraseña incorrectos.');
      }
      if (user.is_suspended) {
        throw new Error(`Cuenta suspendida: ${user.suspension_reason || 'Contacta al administrador.'}`);
      }
      localStorage.setItem(DEMO_SESSION_KEY, user.id);
      return user;
    }

    const { data, error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
    if (error || !data.user) {
      throw new Error(error?.message || 'No se pudo iniciar sesión.');
    }
    const profile = await sbSafe<Profile>(
      supabase.from('profiles').select('*').eq('id', data.user.id).single()
    );
    if (profile.is_suspended) {
      await supabase.auth.signOut();
      throw new Error(`Cuenta suspendida: ${profile.suspension_reason || 'Contacta al administrador.'}`);
    }
    return profile;
  },

  async loginDemoQuick(profileId: string): Promise<Profile> {
    if (isSupabaseConfigured) {
      throw new Error('El acceso rápido de demostración solo está disponible en Modo Demo local.');
    }
    const db = loadDemoDb();
    const user = db.profiles.find((p) => p.id === profileId);
    if (!user) throw new Error('Usuario de prueba no encontrado.');
    if (user.is_suspended) {
      throw new Error(`Esta cuenta de prueba fue suspendida: ${user.suspension_reason || 'Sin motivo'}`);
    }
    localStorage.setItem(DEMO_SESSION_KEY, user.id);
    return user;
  },

  async register(input: {
    fullName: string;
    email: string;
    password: string;
    phone: string;
    role: 'student' | 'owner';
    universityId?: string | null;
    career?: string;
    documentId?: string;
  }): Promise<{ profile: Profile | null; requiresEmailConfirmation: boolean }> {
    const cleanEmail = input.email.trim().toLowerCase();
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      if (db.profiles.some((p) => p.email.toLowerCase() === cleanEmail)) {
        throw new Error('Ya existe una cuenta registrada con ese correo.');
      }
      const now = new Date().toISOString();
      const newProfile: Profile = {
        id: createId(input.role),
        role: input.role,
        full_name: input.fullName.trim(),
        email: cleanEmail,
        phone: input.phone.trim(),
        avatar_url: '',
        document_id: input.documentId?.trim() || '',
        university_id: input.universityId ?? null,
        career: input.career?.trim() || '',
        is_verified: input.role === 'student',
        is_suspended: false,
        suspension_reason: '',
        created_at: now,
        updated_at: now,
      };
      db.profiles.push(newProfile);
      addDemoAudit(db, newProfile.id, 'USER_REGISTER', 'profile', newProfile.id, { role: input.role });
      saveDemoDb(db);
      const pwMap = loadDemoPasswords();
      pwMap[cleanEmail] = input.password;
      saveDemoPasswords(pwMap);
      localStorage.setItem(DEMO_SESSION_KEY, newProfile.id);
      return { profile: newProfile, requiresEmailConfirmation: false };
    }

    const { data, error } = await supabase.auth.signUp({
      email: cleanEmail,
      password: input.password,
      options: {
        data: {
          full_name: input.fullName.trim(),
          role: input.role,
          phone: input.phone.trim(),
        },
      },
    });
    if (error) throw new Error(error.message);
    if (!data.session) {
      return { profile: null, requiresEmailConfirmation: true };
    }
    const { data: prof } = await supabase
      .from('profiles')
      .update({
        phone: input.phone.trim(),
        university_id: input.universityId ?? null,
        career: input.career?.trim() || '',
        document_id: input.documentId?.trim() || '',
      })
      .eq('id', data.user!.id)
      .select('*')
      .single();
    return { profile: prof as Profile, requiresEmailConfirmation: false };
  },

  async logout(): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      localStorage.removeItem(DEMO_SESSION_KEY);
      return;
    }
    await supabase.auth.signOut();
  },

  async updateProfile(userId: string, patch: Partial<Profile>): Promise<Profile> {
    const safePatch: Partial<Profile> = {
      full_name: patch.full_name,
      phone: patch.phone,
      document_id: patch.document_id,
      university_id: patch.university_id,
      career: patch.career,
      avatar_url: patch.avatar_url,
    };
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const idx = db.profiles.findIndex((p) => p.id === userId);
      if (idx === -1) throw new Error('Perfil no encontrado.');
      db.profiles[idx] = { ...db.profiles[idx], ...safePatch, updated_at: new Date().toISOString() };
      saveDemoDb(db);
      return db.profiles[idx];
    }
    return sbSafe<Profile>(
      supabase.from('profiles').update(safePatch).eq('id', userId).select('*').single()
    );
  },

  async uploadFile(
    bucket: 'residence-photos' | 'room-photos' | 'incident-evidences' | 'payment-receipts' | 'avatars',
    userId: string,
    file: File
  ): Promise<string> {
    if (!isSupabaseConfigured || !supabase) {
      return fileToDataUrl(file);
    }
    const ext = file.name.split('.').pop() || 'bin';
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: false });
    if (error) throw new Error(`Error subiendo archivo: ${error.message}`);
    if (bucket === 'incident-evidences' || bucket === 'payment-receipts') {
      const { data: signed, error: signErr } = await supabase.storage.from(bucket).createSignedUrl(path, 60 * 60 * 24 * 7);
      if (signErr || !signed) throw new Error(signErr?.message || 'No se pudo generar URL firmada.');
      return signed.signedUrl;
    }
    const { data: pub } = supabase.storage.from(bucket).getPublicUrl(path);
    return pub.publicUrl;
  },

  async toggleFavorite(studentId: string, residenceId: string): Promise<boolean> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const existing = db.favorites.find((f) => f.student_id === studentId && f.residence_id === residenceId);
      if (existing) {
        db.favorites = db.favorites.filter((f) => f.id !== existing.id);
        saveDemoDb(db);
        return false;
      }
      db.favorites.push({
        id: createId('fav'),
        student_id: studentId,
        residence_id: residenceId,
        created_at: new Date().toISOString(),
      });
      saveDemoDb(db);
      return true;
    }
    const { data: existing } = await supabase
      .from('favorites')
      .select('id')
      .eq('student_id', studentId)
      .eq('residence_id', residenceId)
      .maybeSingle();
    if (existing) {
      await sbSafe(supabase.from('favorites').delete().eq('id', existing.id).select('id'));
      return false;
    }
    await sbSafe(supabase.from('favorites').insert({ student_id: studentId, residence_id: residenceId }).select('*').single());
    return true;
  },

  async createRentalRequest(input: {
    studentId: string;
    residenceId: string;
    roomId: string;
    desiredMoveInDate: string;
    studentMessage: string;
  }): Promise<RentalRequest> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const res = db.residences.find((r) => r.id === input.residenceId);
      const room = db.rooms.find((r) => r.id === input.roomId);
      const student = db.profiles.find((p) => p.id === input.studentId);
      if (!res || !room) throw new Error('Residencia o habitación no encontrada.');
      const duplicate = db.rental_requests.find(
        (rq) =>
          rq.student_id === input.studentId &&
          rq.room_id === input.roomId &&
          ['pendiente', 'aprobada', 'visita_programada'].includes(rq.status)
      );
      if (duplicate) {
        throw new Error('Ya tienes una solicitud activa para esta habitación.');
      }
      const now = new Date().toISOString();
      const req: RentalRequest = {
        id: createId('req'),
        student_id: input.studentId,
        residence_id: input.residenceId,
        room_id: input.roomId,
        status: 'pendiente',
        desired_move_in_date: input.desiredMoveInDate,
        visit_date: null,
        student_message: input.studentMessage.trim(),
        owner_response: '',
        created_at: now,
        updated_at: now,
      };
      db.rental_requests.unshift(req);
      addDemoNotification(
        db,
        res.owner_id,
        'Nueva solicitud de alojamiento',
        `${student?.full_name || 'Un estudiante'} solicitó ${room.name} en ${res.name}.`,
        'solicitud',
        '/propietario/solicitudes'
      );
      saveDemoDb(db);
      return req;
    }

    const created = await sbSafe<RentalRequest>(
      supabase
        .from('rental_requests')
        .insert({
          student_id: input.studentId,
          residence_id: input.residenceId,
          room_id: input.roomId,
          desired_move_in_date: input.desiredMoveInDate,
          student_message: input.studentMessage.trim(),
        })
        .select('*')
        .single()
    );
    const { data: res } = await supabase.from('residences').select('owner_id, name').eq('id', input.residenceId).single();
    if (res) {
      await supabase.from('notifications').insert({
        user_id: res.owner_id,
        title: 'Nueva solicitud de alojamiento',
        body: `Recibiste una nueva solicitud para ${res.name}.`,
        category: 'solicitud',
        link: '/propietario/solicitudes',
      });
    }
    return created;
  },

  async updateRentalRequestStatus(input: {
    requestId: string;
    actorId: string;
    status: RequestStatus;
    ownerResponse?: string;
    visitDate?: string | null;
    conditions?: string;
  }): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const idx = db.rental_requests.findIndex((r) => r.id === input.requestId);
      if (idx === -1) throw new Error('Solicitud no encontrada.');
      const req = db.rental_requests[idx];
      const res = db.residences.find((r) => r.id === req.residence_id);
      const room = db.rooms.find((r) => r.id === req.room_id);
      const student = db.profiles.find((p) => p.id === req.student_id);
      if (!res || !room) throw new Error('Residencia o habitación inválida.');

      const isOwner = res.owner_id === input.actorId;
      const isStudent = req.student_id === input.actorId;
      if (input.status === 'cancelada' && !isStudent && !isOwner) {
        throw new Error('No autorizado para cancelar esta solicitud.');
      }
      if (input.status !== 'cancelada' && !isOwner) {
        throw new Error('Solo el propietario de esta residencia puede gestionar esta solicitud.');
      }

      const now = new Date().toISOString();
      db.rental_requests[idx] = {
        ...req,
        status: input.status,
        owner_response: input.ownerResponse ?? req.owner_response,
        visit_date: input.visitDate !== undefined ? input.visitDate : req.visit_date,
        updated_at: now,
      };

      if (input.status === 'aprobada' || input.status === 'visita_programada') {
        if (room.status === 'disponible') {
          room.status = 'reservada';
          room.updated_at = now;
        }
      }

      if (input.status === 'alquiler_confirmado') {
        room.status = 'ocupada';
        room.updated_at = now;
        const rental: Rental = {
          id: createId('rental'),
          residence_id: res.id,
          room_id: room.id,
          student_id: req.student_id,
          owner_id: res.owner_id,
          request_id: req.id,
          monthly_rent: room.price,
          start_date: req.desired_move_in_date || now.slice(0, 10),
          end_date: null,
          conditions:
            input.conditions?.trim() ||
            `Alquiler confirmado en ${res.name} (${room.name}). Pago mensual de ${room.price}.`,
          status: 'activo',
          created_at: now,
          updated_at: now,
        };
        db.rentals.unshift(rental);

        const resident: Resident = {
          id: createId('resident'),
          rental_id: rental.id,
          residence_id: res.id,
          room_id: room.id,
          student_id: req.student_id,
          owner_id: res.owner_id,
          full_name: student?.full_name || 'Estudiante',
          photo_url: student?.avatar_url || '',
          document_id_protected: student?.document_id || 'Por registrar',
          phone: student?.phone || '',
          email: student?.email || '',
          move_in_date: rental.start_date,
          move_out_date: null,
          rental_status: 'activo',
          internal_observations: 'Ingreso confirmado desde solicitud aprobada.',
          created_at: now,
          updated_at: now,
        };
        db.residents.unshift(resident);

        // Generar primera mensualidad administrativa pendiente
        const monthKey = rental.start_date.slice(0, 7);
        db.payments.unshift({
          id: createId('pay'),
          rental_id: rental.id,
          residence_id: res.id,
          room_id: room.id,
          student_id: req.student_id,
          owner_id: res.owner_id,
          concept: `Mensualidad inicial (${monthKey})`,
          period_month: monthKey,
          due_date: rental.start_date,
          amount: room.price,
          paid_at: null,
          payment_method: 'Por confirmar',
          receipt_url: '',
          status: 'pendiente',
          notes: 'Generado automáticamente al confirmar el alquiler.',
          created_at: now,
          updated_at: now,
        });
      }

      if (input.status !== 'cancelada') {
        addDemoNotification(
          db,
          req.student_id,
          `Actualización de solicitud en ${res.name}`,
          `Tu solicitud para ${room.name} ahora está en estado: ${input.status.replace('_', ' ')}.`,
          'solicitud',
          input.status === 'alquiler_confirmado' ? '/mi-residencia' : '/solicitudes'
        );
      }
      saveDemoDb(db);
      return;
    }

    const req = await sbSafe<RentalRequest>(
      supabase
        .from('rental_requests')
        .update({
          status: input.status,
          owner_response: input.ownerResponse,
          visit_date: input.visitDate,
        })
        .eq('id', input.requestId)
        .select('*')
        .single()
    );

    if (input.status === 'alquiler_confirmado') {
      const room = await sbSafe<Room>(supabase.from('rooms').select('*').eq('id', req.room_id).single());
      const res = await sbSafe<Residence>(supabase.from('residences').select('*').eq('id', req.residence_id).single());
      const student = await sbSafe<Profile>(supabase.from('profiles').select('*').eq('id', req.student_id).single());

      await sbSafe(supabase.from('rooms').update({ status: 'ocupada' }).eq('id', room.id).select('id'));
      const rental = await sbSafe<Rental>(
        supabase
          .from('rentals')
          .insert({
            residence_id: res.id,
            room_id: room.id,
            student_id: req.student_id,
            owner_id: res.owner_id,
            request_id: req.id,
            monthly_rent: room.price,
            start_date: req.desired_move_in_date,
            conditions: input.conditions || `Alquiler confirmado en ${res.name}.`,
            status: 'activo',
          })
          .select('*')
          .single()
      );
      await sbSafe(
        supabase
          .from('residents')
          .insert({
            rental_id: rental.id,
            residence_id: res.id,
            room_id: room.id,
            student_id: req.student_id,
            owner_id: res.owner_id,
            full_name: student.full_name,
            photo_url: student.avatar_url,
            document_id_protected: student.document_id || 'Por registrar',
            phone: student.phone,
            email: student.email,
            move_in_date: rental.start_date,
            rental_status: 'activo',
            internal_observations: 'Ingreso confirmado desde solicitud.',
          })
          .select('id')
      );
    }

    await supabase.from('notifications').insert({
      user_id: req.student_id,
      title: 'Actualización de solicitud de alojamiento',
      body: `Tu solicitud cambió a estado: ${input.status.replace('_', ' ')}.`,
      category: 'solicitud',
      link: input.status === 'alquiler_confirmado' ? '/mi-residencia' : '/solicitudes',
    });
  },

  async saveResidence(
    ownerId: string,
    payload: Omit<Residence, 'id' | 'owner_id' | 'created_at' | 'updated_at' | 'approval_status' | 'rejection_reason' | 'is_featured'> & {
      id?: string;
    }
  ): Promise<Residence> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const now = new Date().toISOString();
      if (payload.id) {
        const idx = db.residences.findIndex((r) => r.id === payload.id && r.owner_id === ownerId);
        if (idx === -1) throw new Error('No tienes permiso para editar esta residencia.');
        db.residences[idx] = { ...db.residences[idx], ...payload, updated_at: now };
        saveDemoDb(db);
        return db.residences[idx];
      }

      // Validar límite de residencias del plan actual (Básico vs Premium)
      const sub = db.subscriptions.find((s) => s.user_id === ownerId && s.status === 'active');
      const planCode = sub?.plan_code || 'basic';
      const plan = db.subscription_plans.find((p) => p.code === planCode);
      const maxResidences = plan?.max_residences ?? 1;
      const currentResidences = db.residences.filter((r) => r.owner_id === ownerId).length;
      if (currentResidences >= maxResidences) {
        throw new Error(
          `Tu ${plan?.name || 'Plan Básico'} permite hasta ${maxResidences} residencia(s). Pásate al Plan Premium para publicar residencias ilimitadas.`
        );
      }

      const created: Residence = {
        ...payload,
        id: createId('res'),
        owner_id: ownerId,
        approval_status: 'pending',
        rejection_reason: '',
        is_featured: planCode === 'premium',
        created_at: now,
        updated_at: now,
      };
      db.residences.unshift(created);
      // Crear servicios básicos por defecto para la nueva residencia
      const defaultServices: Array<{ type: BasicServiceType; label: string }> = [
        { type: 'agua', label: 'Agua potable' },
        { type: 'gas', label: 'Gas doméstico' },
        { type: 'electricidad', label: 'Electricidad' },
        { type: 'internet', label: 'Internet / Wi-Fi' },
        { type: 'otros', label: 'Otros servicios' },
      ];
      defaultServices.forEach((s) => {
        db.residence_services.push({
          id: createId('srv'),
          residence_id: created.id,
          service_type: s.type,
          label: s.label,
          status: 'Disponible',
          updated_at: now,
          updated_by: ownerId,
          observations: 'Estado inicial registrado.',
        });
      });
      // Notificar administradores
      db.profiles
        .filter((p) => p.role === 'admin')
        .forEach((adm) => {
          addDemoNotification(
            db,
            adm.id,
            'Nueva residencia pendiente de aprobación',
            `${created.name} fue registrada y espera revisión administrativa.`,
            'aprobacion',
            '/admin/residencias'
          );
        });
      saveDemoDb(db);
      return created;
    }

    if (payload.id) {
      return sbSafe<Residence>(
        supabase
          .from('residences')
          .update({
            name: payload.name,
            description: payload.description,
            address: payload.address,
            neighborhood: payload.neighborhood,
            city: payload.city,
            latitude: payload.latitude,
            longitude: payload.longitude,
            gender_policy: payload.gender_policy,
            base_price: payload.base_price,
            photos: payload.photos,
            services: payload.services,
            amenities: payload.amenities,
            rules: payload.rules,
            nearest_university_id: payload.nearest_university_id,
            is_active: payload.is_active,
          })
          .eq('id', payload.id)
          .eq('owner_id', ownerId)
          .select('*')
          .single()
      );
    }

    const created = await sbSafe<Residence>(
      supabase
        .from('residences')
        .insert({
          ...payload,
          owner_id: ownerId,
          approval_status: 'pending',
        })
        .select('*')
        .single()
    );
    await supabase.from('residence_services').insert([
      { residence_id: created.id, service_type: 'agua', label: 'Agua potable', status: 'Disponible', updated_by: ownerId },
      { residence_id: created.id, service_type: 'gas', label: 'Gas doméstico', status: 'Disponible', updated_by: ownerId },
      { residence_id: created.id, service_type: 'electricidad', label: 'Electricidad', status: 'Disponible', updated_by: ownerId },
      { residence_id: created.id, service_type: 'internet', label: 'Internet / Wi-Fi', status: 'Disponible', updated_by: ownerId },
      { residence_id: created.id, service_type: 'otros', label: 'Otros servicios', status: 'Disponible', updated_by: ownerId },
    ]);
    return created;
  },

  async saveRoom(
    ownerId: string,
    payload: Omit<Room, 'id' | 'created_at' | 'updated_at'> & { id?: string }
  ): Promise<Room> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const owns = db.residences.some((r) => r.id === payload.residence_id && r.owner_id === ownerId);
      if (!owns) throw new Error('No tienes permiso para administrar habitaciones de esta residencia.');
      const now = new Date().toISOString();
      if (payload.id) {
        const idx = db.rooms.findIndex((rm) => rm.id === payload.id);
        if (idx === -1) throw new Error('Habitación no encontrada.');
        db.rooms[idx] = { ...db.rooms[idx], ...payload, updated_at: now };
        saveDemoDb(db);
        return db.rooms[idx];
      }

      const sub = db.subscriptions.find((s) => s.user_id === ownerId && s.status === 'active');
      const plan = db.subscription_plans.find((p) => p.code === (sub?.plan_code || 'basic'));
      const maxRooms = plan?.max_rooms ?? 5;
      const ownerResIds = new Set(db.residences.filter((r) => r.owner_id === ownerId).map((r) => r.id));
      const currentRooms = db.rooms.filter((rm) => ownerResIds.has(rm.residence_id)).length;
      if (currentRooms >= maxRooms) {
        throw new Error(
          `Tu ${plan?.name || 'Plan Básico'} permite hasta ${maxRooms} habitaciones. Mejora a Plan Premium para habitaciones ilimitadas.`
        );
      }

      const created: Room = { ...payload, id: createId('room'), created_at: now, updated_at: now };
      db.rooms.push(created);
      saveDemoDb(db);
      return created;
    }
    if (payload.id) {
      return sbSafe<Room>(
        supabase.from('rooms').update(payload).eq('id', payload.id).select('*').single()
      );
    }
    return sbSafe<Room>(supabase.from('rooms').insert(payload).select('*').single());
  },

  async registerManualResident(
    ownerId: string,
    input: {
      residenceId: string;
      roomId: string;
      fullName: string;
      documentId: string;
      phone: string;
      email: string;
      moveInDate: string;
      monthlyRent: number;
      internalObservations: string;
      photoUrl?: string;
    }
  ): Promise<Resident> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const res = db.residences.find((r) => r.id === input.residenceId && r.owner_id === ownerId);
      const room = db.rooms.find((r) => r.id === input.roomId && r.residence_id === input.residenceId);
      if (!res || !room) throw new Error('Residencia o habitación no válida para este propietario.');

      const matchedStudent = db.profiles.find(
        (p) => p.email.toLowerCase() === input.email.trim().toLowerCase() && p.role === 'student'
      );
      const now = new Date().toISOString();
      let rentalId: string | null = null;
      if (matchedStudent) {
        const rental: Rental = {
          id: createId('rental'),
          residence_id: res.id,
          room_id: room.id,
          student_id: matchedStudent.id,
          owner_id: ownerId,
          request_id: null,
          monthly_rent: input.monthlyRent,
          start_date: input.moveInDate,
          end_date: null,
          conditions: `Registro administrativo en ${res.name} - ${room.name}.`,
          status: 'activo',
          created_at: now,
          updated_at: now,
        };
        db.rentals.unshift(rental);
        rentalId = rental.id;
      }

      room.status = 'ocupada';
      room.updated_at = now;

      const resident: Resident = {
        id: createId('resident'),
        rental_id: rentalId,
        residence_id: res.id,
        room_id: room.id,
        student_id: matchedStudent?.id ?? null,
        owner_id: ownerId,
        full_name: input.fullName.trim(),
        photo_url: input.photoUrl || '',
        document_id_protected: input.documentId.trim(),
        phone: input.phone.trim(),
        email: input.email.trim(),
        move_in_date: input.moveInDate,
        move_out_date: null,
        rental_status: 'activo',
        internal_observations: input.internalObservations.trim(),
        created_at: now,
        updated_at: now,
      };
      db.residents.unshift(resident);
      saveDemoDb(db);
      return resident;
    }

    await sbSafe(supabase.from('rooms').update({ status: 'ocupada' }).eq('id', input.roomId).select('id'));
    return sbSafe<Resident>(
      supabase
        .from('residents')
        .insert({
          residence_id: input.residenceId,
          room_id: input.roomId,
          owner_id: ownerId,
          full_name: input.fullName.trim(),
          photo_url: input.photoUrl || '',
          document_id_protected: input.documentId.trim(),
          phone: input.phone.trim(),
          email: input.email.trim(),
          move_in_date: input.moveInDate,
          rental_status: 'activo',
          internal_observations: input.internalObservations.trim(),
        })
        .select('*')
        .single()
    );
  },

  async updateResident(
    ownerId: string,
    residentId: string,
    patch: Partial<Pick<Resident, 'rental_status' | 'move_out_date' | 'internal_observations' | 'phone'>>
  ): Promise<Resident> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const idx = db.residents.findIndex((r) => r.id === residentId && r.owner_id === ownerId);
      if (idx === -1) throw new Error('Residente no encontrado o sin permisos.');
      const now = new Date().toISOString();
      db.residents[idx] = { ...db.residents[idx], ...patch, updated_at: now };
      if (patch.rental_status === 'finalizado') {
        const room = db.rooms.find((rm) => rm.id === db.residents[idx].room_id);
        if (room) room.status = 'disponible';
        if (db.residents[idx].rental_id) {
          const rental = db.rentals.find((rt) => rt.id === db.residents[idx].rental_id);
          if (rental) rental.status = 'finalizado';
        }
      }
      saveDemoDb(db);
      return db.residents[idx];
    }
    return sbSafe<Resident>(
      supabase.from('residents').update(patch).eq('id', residentId).eq('owner_id', ownerId).select('*').single()
    );
  },

  async createInventoryItem(
    ownerId: string,
    input: {
      residenceId: string;
      roomId: string | null;
      name: string;
      category: InventoryCategory;
      quantity: number;
      minQuantity: number;
      location: string;
      status: InventoryStatus;
      observations: string;
      photoUrl?: string;
    }
  ): Promise<InventoryItem> {
    const computedStatus: InventoryStatus =
      input.quantity === 0
        ? 'agotado'
        : input.quantity <= input.minQuantity && input.status === 'disponible'
        ? 'bajo_inventario'
        : input.status;

    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const owns = db.residences.some((r) => r.id === input.residenceId && r.owner_id === ownerId);
      if (!owns) throw new Error('No tienes permiso para agregar inventario a esta residencia.');
      const now = new Date().toISOString();
      const today = now.slice(0, 10);
      const item: InventoryItem = {
        id: createId('inv'),
        residence_id: input.residenceId,
        room_id: input.roomId,
        name: input.name.trim(),
        category: input.category,
        quantity: input.quantity,
        min_quantity: input.minQuantity,
        location: input.location.trim(),
        status: computedStatus,
        registered_at: today,
        last_reviewed_at: today,
        observations: input.observations.trim(),
        photo_url: input.photoUrl || '',
        created_at: now,
        updated_at: now,
      };
      db.inventory_items.unshift(item);
      db.inventory_movements.unshift({
        id: createId('mov'),
        item_id: item.id,
        residence_id: item.residence_id,
        movement_type: 'entrada',
        quantity_delta: item.quantity,
        previous_quantity: 0,
        new_quantity: item.quantity,
        reason: 'Registro inicial de artículo en inventario.',
        performed_by: ownerId,
        created_at: now,
      });
      saveDemoDb(db);
      return item;
    }

    const item = await sbSafe<InventoryItem>(
      supabase
        .from('inventory_items')
        .insert({
          residence_id: input.residenceId,
          room_id: input.roomId,
          name: input.name.trim(),
          category: input.category,
          quantity: input.quantity,
          min_quantity: input.minQuantity,
          location: input.location.trim(),
          status: computedStatus,
          observations: input.observations.trim(),
          photo_url: input.photoUrl || '',
        })
        .select('*')
        .single()
    );
    await sbSafe(
      supabase
        .from('inventory_movements')
        .insert({
          item_id: item.id,
          residence_id: item.residence_id,
          movement_type: 'entrada',
          quantity_delta: item.quantity,
          previous_quantity: 0,
          new_quantity: item.quantity,
          reason: 'Registro inicial de artículo.',
          performed_by: ownerId,
        })
        .select('id')
    );
    return item;
  },

  async recordInventoryMovement(
    ownerId: string,
    input: {
      itemId: string;
      movementType: InventoryMovementType;
      amount: number;
      reason: string;
      newStatus?: InventoryStatus;
    }
  ): Promise<InventoryItem> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const idx = db.inventory_items.findIndex((i) => i.id === input.itemId);
      if (idx === -1) throw new Error('Artículo no encontrado.');
      const item = db.inventory_items[idx];
      const owns = db.residences.some((r) => r.id === item.residence_id && r.owner_id === ownerId);
      if (!owns) throw new Error('Sin permisos sobre este inventario.');

      const prevQty = item.quantity;
      let delta = Math.abs(input.amount);
      if (input.movementType === 'salida' || input.movementType === 'consumo' || input.movementType === 'dano') {
        delta = -delta;
      }
      const newQty = input.movementType === 'ajuste' ? Math.max(0, input.amount) : Math.max(0, prevQty + delta);
      const actualDelta = newQty - prevQty;

      let nextStatus: InventoryStatus = input.newStatus || item.status;
      if (input.movementType === 'dano') nextStatus = 'danado';
      else if (newQty === 0) nextStatus = 'agotado';
      else if (newQty <= item.min_quantity) nextStatus = 'bajo_inventario';
      else if (nextStatus === 'agotado' || nextStatus === 'bajo_inventario') nextStatus = 'disponible';

      const now = new Date().toISOString();
      db.inventory_items[idx] = {
        ...item,
        quantity: newQty,
        status: nextStatus,
        last_reviewed_at: now.slice(0, 10),
        updated_at: now,
      };
      db.inventory_movements.unshift({
        id: createId('mov'),
        item_id: item.id,
        residence_id: item.residence_id,
        movement_type: input.movementType,
        quantity_delta: actualDelta,
        previous_quantity: prevQty,
        new_quantity: newQty,
        reason: input.reason.trim() || `Movimiento tipo ${input.movementType}`,
        performed_by: ownerId,
        created_at: now,
      });
      saveDemoDb(db);
      return db.inventory_items[idx];
    }

    const item = await sbSafe<InventoryItem>(
      supabase.from('inventory_items').select('*').eq('id', input.itemId).single()
    );
    const prevQty = item.quantity;
    let delta = Math.abs(input.amount);
    if (input.movementType === 'salida' || input.movementType === 'consumo' || input.movementType === 'dano') {
      delta = -delta;
    }
    const newQty = input.movementType === 'ajuste' ? Math.max(0, input.amount) : Math.max(0, prevQty + delta);
    let nextStatus: InventoryStatus = input.newStatus || item.status;
    if (input.movementType === 'dano') nextStatus = 'danado';
    else if (newQty === 0) nextStatus = 'agotado';
    else if (newQty <= item.min_quantity) nextStatus = 'bajo_inventario';
    else if (nextStatus === 'agotado' || nextStatus === 'bajo_inventario') nextStatus = 'disponible';

    const updated = await sbSafe<InventoryItem>(
      supabase
        .from('inventory_items')
        .update({
          quantity: newQty,
          status: nextStatus,
          last_reviewed_at: new Date().toISOString().slice(0, 10),
        })
        .eq('id', item.id)
        .select('*')
        .single()
    );
    await sbSafe(
      supabase
        .from('inventory_movements')
        .insert({
          item_id: item.id,
          residence_id: item.residence_id,
          movement_type: input.movementType,
          quantity_delta: newQty - prevQty,
          previous_quantity: prevQty,
          new_quantity: newQty,
          reason: input.reason.trim(),
          performed_by: ownerId,
        })
        .select('id')
    );
    return updated;
  },

  async updateResidenceService(
    ownerId: string,
    input: {
      residenceId: string;
      serviceType: BasicServiceType;
      status: string;
      observations: string;
    }
  ): Promise<ResidenceService> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const res = db.residences.find((r) => r.id === input.residenceId && r.owner_id === ownerId);
      if (!res) throw new Error('Sin permiso para actualizar servicios de esta residencia.');
      const now = new Date().toISOString();
      let srv = db.residence_services.find(
        (s) => s.residence_id === input.residenceId && s.service_type === input.serviceType
      );
      const prevStatus = srv?.status || 'Disponible';
      if (!srv) {
        srv = {
          id: createId('srv'),
          residence_id: input.residenceId,
          service_type: input.serviceType,
          label: input.serviceType,
          status: input.status,
          updated_at: now,
          updated_by: ownerId,
          observations: input.observations.trim(),
        };
        db.residence_services.push(srv);
      } else {
        srv.status = input.status;
        srv.observations = input.observations.trim();
        srv.updated_at = now;
        srv.updated_by = ownerId;
      }
      db.residence_service_logs.unshift({
        id: createId('slog'),
        service_id: srv.id,
        residence_id: res.id,
        previous_status: prevStatus,
        new_status: input.status,
        observations: input.observations.trim(),
        changed_by: ownerId,
        created_at: now,
      });

      // Notificar residentes activos de esta residencia si hay cambio o alerta
      const activeRentals = db.rentals.filter((rt) => rt.residence_id === res.id && rt.status === 'activo');
      activeRentals.forEach((rt) => {
        addDemoNotification(
          db,
          rt.student_id,
          `Aviso de servicio (${srv!.label}) — ${res.name}`,
          `Estado actualizado a "${input.status}". ${input.observations.trim()}`,
          'servicio',
          '/mi-residencia'
        );
      });
      saveDemoDb(db);
      return srv;
    }

    const { data: existing } = await supabase
      .from('residence_services')
      .select('*')
      .eq('residence_id', input.residenceId)
      .eq('service_type', input.serviceType)
      .maybeSingle();
    const prevStatus = existing?.status || 'Disponible';
    const updated = await sbSafe<ResidenceService>(
      supabase
        .from('residence_services')
        .upsert(
          {
            id: existing?.id,
            residence_id: input.residenceId,
            service_type: input.serviceType,
            label: existing?.label || input.serviceType,
            status: input.status,
            observations: input.observations.trim(),
            updated_by: ownerId,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'residence_id,service_type' }
        )
        .select('*')
        .single()
    );
    await supabase.from('residence_service_logs').insert({
      service_id: updated.id,
      residence_id: input.residenceId,
      previous_status: prevStatus,
      new_status: input.status,
      observations: input.observations.trim(),
      changed_by: ownerId,
    });
    return updated;
  },

  async createIncident(input: {
    studentId: string;
    residenceId: string;
    roomId: string | null;
    reportKind: IncidentKind;
    category: IncidentCategory;
    description: string;
    evidences: string[];
    priority: IncidentPriority;
    isConfidential: boolean;
  }): Promise<Incident> {
    const code = `INC-${Math.floor(1000 + Math.random() * 9000)}`;
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const res = db.residences.find((r) => r.id === input.residenceId);
      if (!res) throw new Error('Residencia no encontrada.');
      const now = new Date().toISOString();
      const inc: Incident = {
        id: createId('inc'),
        code,
        student_id: input.studentId,
        residence_id: input.residenceId,
        room_id: input.roomId,
        owner_id: res.owner_id,
        report_kind: input.reportKind,
        category: input.category,
        description: input.description.trim(),
        evidences: input.evidences,
        priority: input.priority,
        status: 'pendiente',
        assigned_to: '',
        owner_response: '',
        resolution_applied: '',
        is_confidential: input.isConfidential,
        archived_at: null,
        closed_at: null,
        created_at: now,
        updated_at: now,
      };
      db.incidents.unshift(inc);
      db.incident_updates.push({
        id: createId('incu'),
        incident_id: inc.id,
        author_id: input.studentId,
        author_role: 'student',
        update_type: 'estado',
        previous_status: null,
        new_status: 'pendiente',
        message: `${input.reportKind === 'queja' ? 'Queja formal' : 'Incidencia'} registrada por el residente.`,
        created_at: now,
      });
      addDemoNotification(
        db,
        res.owner_id,
        `Nueva ${input.reportKind} (${inc.code}) — Prioridad ${input.priority.toUpperCase()}`,
        `${res.name}: ${input.description.slice(0, 90)}`,
        'incidencia',
        '/propietario/incidencias'
      );
      saveDemoDb(db);
      return inc;
    }

    const res = await sbSafe<Residence>(supabase.from('residences').select('owner_id, name').eq('id', input.residenceId).single());
    const inc = await sbSafe<Incident>(
      supabase
        .from('incidents')
        .insert({
          code,
          student_id: input.studentId,
          residence_id: input.residenceId,
          room_id: input.roomId,
          owner_id: res.owner_id,
          report_kind: input.reportKind,
          category: input.category,
          description: input.description.trim(),
          evidences: input.evidences,
          priority: input.priority,
          is_confidential: input.isConfidential,
        })
        .select('*')
        .single()
    );
    await supabase.from('incident_updates').insert({
      incident_id: inc.id,
      author_id: input.studentId,
      author_role: 'student',
      update_type: 'estado',
      previous_status: null,
      new_status: 'pendiente',
      message: 'Reporte registrado por el residente.',
    });
    await supabase.from('notifications').insert({
      user_id: res.owner_id,
      title: `Nueva ${input.reportKind} (${inc.code})`,
      body: `${res.name}: ${input.description.slice(0, 90)}`,
      category: 'incidencia',
      link: '/propietario/incidencias',
    });
    return inc;
  },

  async updateIncident(input: {
    incidentId: string;
    actorId: string;
    actorRole: UserRole;
    status?: IncidentStatus;
    assignedTo?: string;
    ownerResponse?: string;
    resolutionApplied?: string;
    clarificationMessage?: string;
  }): Promise<Incident> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const idx = db.incidents.findIndex((i) => i.id === input.incidentId);
      if (idx === -1) throw new Error('Incidencia no encontrada.');
      const inc = db.incidents[idx];
      if (input.actorRole === 'owner' && inc.owner_id !== input.actorId) {
        throw new Error('No autorizado para gestionar esta incidencia.');
      }
      if (input.actorRole === 'student' && inc.student_id !== input.actorId) {
        throw new Error('No autorizado.');
      }

      const now = new Date().toISOString();
      const prevStatus = inc.status;
      const nextStatus = input.status ?? prevStatus;
      db.incidents[idx] = {
        ...inc,
        status: nextStatus,
        assigned_to: input.assignedTo !== undefined ? input.assignedTo : inc.assigned_to,
        owner_response: input.ownerResponse !== undefined ? input.ownerResponse : inc.owner_response,
        resolution_applied:
          input.resolutionApplied !== undefined ? input.resolutionApplied : inc.resolution_applied,
        closed_at: nextStatus === 'cerrado' ? now : inc.closed_at,
        updated_at: now,
      };

      const msg =
        input.clarificationMessage?.trim() ||
        input.resolutionApplied?.trim() ||
        input.ownerResponse?.trim() ||
        `Estado actualizado de ${prevStatus} a ${nextStatus}.`;

      db.incident_updates.push({
        id: createId('incu'),
        incident_id: inc.id,
        author_id: input.actorId,
        author_role: input.actorRole,
        update_type: input.clarificationMessage
          ? 'aclaracion'
          : input.resolutionApplied
          ? 'solucion'
          : input.ownerResponse
          ? 'respuesta'
          : 'estado',
        previous_status: prevStatus,
        new_status: nextStatus,
        message: msg,
        created_at: now,
      });

      if (input.actorRole === 'owner') {
        addDemoNotification(
          db,
          inc.student_id,
          `Novedad en reporte ${inc.code}`,
          `Estado: ${nextStatus.replace('_', ' ')}. ${msg.slice(0, 90)}`,
          'incidencia',
          '/mi-residencia'
        );
      } else if (input.actorRole === 'student') {
        addDemoNotification(
          db,
          inc.owner_id,
          `Aclaración del residente en ${inc.code}`,
          msg.slice(0, 100),
          'incidencia',
          '/propietario/incidencias'
        );
      }

      addDemoAudit(db, input.actorId, 'INCIDENT_UPDATED', 'incident', inc.id, {
        code: inc.code,
        prevStatus,
        nextStatus,
      });
      saveDemoDb(db);
      return db.incidents[idx];
    }

    const current = await sbSafe<Incident>(supabase.from('incidents').select('*').eq('id', input.incidentId).single());
    const nextStatus = input.status ?? current.status;
    const updated = await sbSafe<Incident>(
      supabase
        .from('incidents')
        .update({
          status: nextStatus,
          assigned_to: input.assignedTo ?? current.assigned_to,
          owner_response: input.ownerResponse ?? current.owner_response,
          resolution_applied: input.resolutionApplied ?? current.resolution_applied,
          closed_at: nextStatus === 'cerrado' ? new Date().toISOString() : current.closed_at,
        })
        .eq('id', input.incidentId)
        .select('*')
        .single()
    );
    const msg =
      input.clarificationMessage?.trim() ||
      input.resolutionApplied?.trim() ||
      input.ownerResponse?.trim() ||
      `Estado actualizado a ${nextStatus}.`;
    await supabase.from('incident_updates').insert({
      incident_id: current.id,
      author_id: input.actorId,
      author_role: input.actorRole,
      update_type: input.clarificationMessage ? 'aclaracion' : input.resolutionApplied ? 'solucion' : 'respuesta',
      previous_status: current.status,
      new_status: nextStatus,
      message: msg,
    });
    return updated;
  },

  async archiveIncidentWithAudit(incidentId: string, actorId: string, reason: string): Promise<void> {
    if (!reason.trim()) throw new Error('Debe registrar un motivo de auditoría.');
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const idx = db.incidents.findIndex((i) => i.id === incidentId);
      if (idx === -1) throw new Error('Incidencia no encontrada.');
      const now = new Date().toISOString();
      db.incidents[idx].archived_at = now;
      db.incidents[idx].status = 'cerrado';
      db.incidents[idx].closed_at = now;
      db.incident_updates.push({
        id: createId('incu'),
        incident_id: incidentId,
        author_id: actorId,
        author_role: 'owner',
        update_type: 'auditoria',
        previous_status: db.incidents[idx].status,
        new_status: 'cerrado',
        message: `Cierre auditado: ${reason.trim()}`,
        created_at: now,
      });
      addDemoAudit(db, actorId, 'INCIDENT_ARCHIVED', 'incident', incidentId, { reason: reason.trim() });
      saveDemoDb(db);
      return;
    }
    const now = new Date().toISOString();
    await sbSafe(
      supabase
        .from('incidents')
        .update({ archived_at: now, status: 'cerrado', closed_at: now })
        .eq('id', incidentId)
        .select('id')
    );
    await supabase.from('audit_logs').insert({
      actor_id: actorId,
      action: 'INCIDENT_ARCHIVED',
      entity_type: 'incident',
      entity_id: incidentId,
      details: { reason: reason.trim() },
    });
  },

  async savePayment(
    ownerId: string,
    input: {
      id?: string;
      rentalId: string | null;
      residenceId: string;
      roomId: string | null;
      studentId: string;
      concept: string;
      periodMonth: string;
      dueDate: string;
      amount: number;
      paidAt: string | null;
      paymentMethod: string;
      receiptUrl: string;
      status: PaymentStatus;
      notes: string;
    }
  ): Promise<Payment> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const owns = db.residences.some((r) => r.id === input.residenceId && r.owner_id === ownerId);
      if (!owns) throw new Error('Sin permiso para registrar pagos en esta residencia.');
      const now = new Date().toISOString();
      if (input.id) {
        const idx = db.payments.findIndex((p) => p.id === input.id && p.owner_id === ownerId);
        if (idx === -1) throw new Error('Pago no encontrado.');
        db.payments[idx] = {
          ...db.payments[idx],
          concept: input.concept,
          period_month: input.periodMonth,
          due_date: input.dueDate,
          amount: input.amount,
          paid_at: input.paidAt,
          payment_method: input.paymentMethod,
          receipt_url: input.receiptUrl,
          status: input.status,
          notes: input.notes,
          updated_at: now,
        };
        addDemoNotification(
          db,
          input.studentId,
          'Actualización de pago',
          `${input.concept} ahora aparece como "${input.status.replace('_', ' ')}".`,
          'pago',
          '/mi-residencia'
        );
        saveDemoDb(db);
        return db.payments[idx];
      }

      const payment: Payment = {
        id: createId('pay'),
        rental_id: input.rentalId,
        residence_id: input.residenceId,
        room_id: input.roomId,
        student_id: input.studentId,
        owner_id: ownerId,
        concept: input.concept,
        period_month: input.periodMonth,
        due_date: input.dueDate,
        amount: input.amount,
        paid_at: input.paidAt,
        payment_method: input.paymentMethod,
        receipt_url: input.receiptUrl,
        status: input.status,
        notes: input.notes,
        created_at: now,
        updated_at: now,
      };
      db.payments.unshift(payment);
      addDemoNotification(
        db,
        input.studentId,
        'Nuevo registro de mensualidad',
        `${input.concept} (vence ${input.dueDate}) registrado en estado "${input.status}".`,
        'pago',
        '/mi-residencia'
      );
      saveDemoDb(db);
      return payment;
    }

    if (input.id) {
      return sbSafe<Payment>(
        supabase
          .from('payments')
          .update({
            concept: input.concept,
            period_month: input.periodMonth,
            due_date: input.dueDate,
            amount: input.amount,
            paid_at: input.paidAt,
            payment_method: input.paymentMethod,
            receipt_url: input.receiptUrl,
            status: input.status,
            notes: input.notes,
          })
          .eq('id', input.id)
          .eq('owner_id', ownerId)
          .select('*')
          .single()
      );
    }

    return sbSafe<Payment>(
      supabase
        .from('payments')
        .insert({
          rental_id: input.rentalId,
          residence_id: input.residenceId,
          room_id: input.roomId,
          student_id: input.studentId,
          owner_id: ownerId,
          concept: input.concept,
          period_month: input.periodMonth,
          due_date: input.dueDate,
          amount: input.amount,
          paid_at: input.paidAt,
          payment_method: input.paymentMethod,
          receipt_url: input.receiptUrl,
          status: input.status,
          notes: input.notes,
        })
        .select('*')
        .single()
    );
  },

  async submitStudentPaymentProof(
    studentId: string,
    paymentId: string,
    paymentMethod: string,
    receiptUrl: string,
    notes: string
  ): Promise<Payment> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const idx = db.payments.findIndex((p) => p.id === paymentId && p.student_id === studentId);
      if (idx === -1) throw new Error('Registro de pago no encontrado.');
      const now = new Date().toISOString();
      db.payments[idx] = {
        ...db.payments[idx],
        payment_method: paymentMethod,
        receipt_url: receiptUrl || db.payments[idx].receipt_url,
        paid_at: now.slice(0, 10),
        status: 'en_verificacion',
        notes: notes.trim() || db.payments[idx].notes,
        updated_at: now,
      };
      addDemoNotification(
        db,
        db.payments[idx].owner_id,
        'Comprobante de pago enviado para verificación',
        `${db.payments[idx].concept} fue reportado como pagado por el residente.`,
        'pago',
        '/propietario/pagos'
      );
      saveDemoDb(db);
      return db.payments[idx];
    }
    return sbSafe<Payment>(
      supabase
        .from('payments')
        .update({
          payment_method: paymentMethod,
          receipt_url: receiptUrl,
          paid_at: new Date().toISOString().slice(0, 10),
          status: 'en_verificacion',
          notes: notes.trim(),
        })
        .eq('id', paymentId)
        .eq('student_id', studentId)
        .select('*')
        .single()
    );
  },

  async ensureConversationAndSendMessage(input: {
    residenceId: string;
    studentId: string;
    ownerId: string;
    senderId: string;
    content: string;
    requestId?: string | null;
  }): Promise<{ conversation: Conversation; message: Message }> {
    if (!input.content.trim()) throw new Error('Escribe un mensaje antes de enviar.');
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const now = new Date().toISOString();
      let conv = db.conversations.find(
        (c) =>
          c.residence_id === input.residenceId &&
          c.student_id === input.studentId &&
          c.owner_id === input.ownerId
      );
      if (!conv) {
        conv = {
          id: createId('conv'),
          residence_id: input.residenceId,
          request_id: input.requestId ?? null,
          student_id: input.studentId,
          owner_id: input.ownerId,
          last_message_at: now,
          created_at: now,
        };
        db.conversations.unshift(conv);
      } else {
        conv.last_message_at = now;
      }
      const message: Message = {
        id: createId('msg'),
        conversation_id: conv.id,
        sender_id: input.senderId,
        content: input.content.trim(),
        is_read: false,
        created_at: now,
      };
      db.messages.push(message);
      const recipientId = input.senderId === input.studentId ? input.ownerId : input.studentId;
      addDemoNotification(
        db,
        recipientId,
        'Nuevo mensaje en chat interno',
        input.content.trim().slice(0, 90),
        'mensaje',
        '/mensajes'
      );
      saveDemoDb(db);
      return { conversation: conv, message };
    }

    let { data: conv } = await supabase
      .from('conversations')
      .select('*')
      .eq('residence_id', input.residenceId)
      .eq('student_id', input.studentId)
      .eq('owner_id', input.ownerId)
      .maybeSingle();

    if (!conv) {
      conv = await sbSafe<Conversation>(
        supabase
          .from('conversations')
          .insert({
            residence_id: input.residenceId,
            request_id: input.requestId ?? null,
            student_id: input.studentId,
            owner_id: input.ownerId,
          })
          .select('*')
          .single()
      );
    }
    const msg = await sbSafe<Message>(
      supabase
        .from('messages')
        .insert({
          conversation_id: conv.id,
          sender_id: input.senderId,
          content: input.content.trim(),
        })
        .select('*')
        .single()
    );
    await supabase.from('conversations').update({ last_message_at: new Date().toISOString() }).eq('id', conv.id);
    return { conversation: conv as Conversation, message: msg };
  },

  async markNotificationsRead(userId: string): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      db.notifications.forEach((n) => {
        if (n.user_id === userId) n.is_read = true;
      });
      saveDemoDb(db);
      return;
    }
    await supabase.from('notifications').update({ is_read: true }).eq('user_id', userId);
  },

  async addReview(studentId: string, residenceId: string, rating: number, comment: string): Promise<Review> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const now = new Date().toISOString();
      const existingIdx = db.reviews.findIndex((r) => r.student_id === studentId && r.residence_id === residenceId);
      if (existingIdx !== -1) {
        db.reviews[existingIdx] = { ...db.reviews[existingIdx], rating, comment: comment.trim() };
        saveDemoDb(db);
        return db.reviews[existingIdx];
      }
      const rev: Review = {
        id: createId('rev'),
        residence_id: residenceId,
        student_id: studentId,
        rating,
        comment: comment.trim(),
        created_at: now,
      };
      db.reviews.unshift(rev);
      saveDemoDb(db);
      return rev;
    }
    return sbSafe<Review>(
      supabase
        .from('reviews')
        .upsert({ student_id: studentId, residence_id: residenceId, rating, comment: comment.trim() }, { onConflict: 'residence_id,student_id' })
        .select('*')
        .single()
    );
  },

  async submitPlatformReport(input: {
    reporterId: string;
    targetType: 'residence' | 'user' | 'incident';
    targetId: string;
    reason: string;
    description: string;
  }): Promise<PlatformReport> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const now = new Date().toISOString();
      const report: PlatformReport = {
        id: createId('prep'),
        reporter_id: input.reporterId,
        target_type: input.targetType,
        target_id: input.targetId,
        reason: input.reason.trim(),
        description: input.description.trim(),
        status: 'pendiente',
        admin_notes: '',
        created_at: now,
        updated_at: now,
      };
      db.platform_reports.unshift(report);
      db.profiles
        .filter((p) => p.role === 'admin')
        .forEach((adm) => {
          addDemoNotification(
            db,
            adm.id,
            'Nueva denuncia recibida',
            `${input.reason}: ${input.description.slice(0, 80)}`,
            'denuncia',
            '/admin/denuncias'
          );
        });
      saveDemoDb(db);
      return report;
    }
    return sbSafe<PlatformReport>(
      supabase
        .from('platform_reports')
        .insert({
          reporter_id: input.reporterId,
          target_type: input.targetType,
          target_id: input.targetId,
          reason: input.reason.trim(),
          description: input.description.trim(),
        })
        .select('*')
        .single()
    );
  },

  // ======================== FUNCIONES DE ADMINISTRADOR GENERAL ========================
  async adminReviewResidence(
    adminId: string,
    residenceId: string,
    decision: ApprovalStatus,
    rejectionReason = '',
    isFeatured?: boolean
  ): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const idx = db.residences.findIndex((r) => r.id === residenceId);
      if (idx === -1) throw new Error('Residencia no encontrada.');
      db.residences[idx].approval_status = decision;
      db.residences[idx].rejection_reason = decision === 'rejected' ? rejectionReason.trim() : '';
      if (typeof isFeatured === 'boolean') db.residences[idx].is_featured = isFeatured;
      db.residences[idx].updated_at = new Date().toISOString();

      addDemoNotification(
        db,
        db.residences[idx].owner_id,
        `Revisión de residencia: ${db.residences[idx].name}`,
        decision === 'approved'
          ? 'Tu residencia fue aprobada y ya es visible para estudiantes.'
          : `Estado actualizado a ${decision}. ${rejectionReason}`,
        'aprobacion',
        '/propietario/residencias'
      );
      addDemoAudit(db, adminId, 'ADMIN_REVIEW_RESIDENCE', 'residence', residenceId, {
        decision,
        rejectionReason,
      });
      saveDemoDb(db);
      return;
    }
    await sbSafe(
      supabase
        .from('residences')
        .update({
          approval_status: decision,
          rejection_reason: decision === 'rejected' ? rejectionReason.trim() : '',
          ...(typeof isFeatured === 'boolean' ? { is_featured: isFeatured } : {}),
        })
        .eq('id', residenceId)
        .select('id')
    );
    await supabase.from('audit_logs').insert({
      actor_id: adminId,
      action: 'ADMIN_REVIEW_RESIDENCE',
      entity_type: 'residence',
      entity_id: residenceId,
      details: { decision, rejectionReason },
    });
  },

  async adminToggleResidenceActive(adminId: string, residenceId: string, isActive: boolean): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const res = db.residences.find((r) => r.id === residenceId);
      if (!res) throw new Error('Residencia no encontrada.');
      res.is_active = isActive;
      addDemoAudit(db, adminId, 'ADMIN_TOGGLE_RESIDENCE', 'residence', residenceId, { isActive });
      saveDemoDb(db);
      return;
    }
    await sbSafe(supabase.from('residences').update({ is_active: isActive }).eq('id', residenceId).select('id'));
  },

  async adminVerifyOwner(adminId: string, ownerId: string, isVerified: boolean): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const user = db.profiles.find((p) => p.id === ownerId);
      if (!user) throw new Error('Propietario no encontrado.');
      user.is_verified = isVerified;
      addDemoNotification(
        db,
        ownerId,
        isVerified ? 'Cuenta de propietario verificada' : 'Verificación de cuenta revocada',
        isVerified
          ? 'El administrador verificó tu perfil de propietario.'
          : 'Tu verificación fue desactivada temporalmente.',
        'cuenta',
        '/propietario'
      );
      addDemoAudit(db, adminId, 'ADMIN_VERIFY_OWNER', 'profile', ownerId, { isVerified });
      saveDemoDb(db);
      return;
    }
    await sbSafe(supabase.from('profiles').update({ is_verified: isVerified }).eq('id', ownerId).select('id'));
  },

  async adminSuspendUser(
    adminId: string,
    targetUserId: string,
    suspend: boolean,
    reason: string
  ): Promise<void> {
    if (suspend && !reason.trim()) {
      throw new Error('Debes indicar una justificación obligatoria para suspender una cuenta.');
    }
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const user = db.profiles.find((p) => p.id === targetUserId);
      if (!user) throw new Error('Usuario no encontrado.');
      if (user.role === 'admin') throw new Error('No se puede suspender a un administrador general desde este panel.');
      user.is_suspended = suspend;
      user.suspension_reason = suspend ? reason.trim() : '';
      addDemoAudit(db, adminId, suspend ? 'ADMIN_SUSPEND_USER' : 'ADMIN_REACTIVATE_USER', 'profile', targetUserId, {
        reason: reason.trim(),
      });
      saveDemoDb(db);
      return;
    }
    await sbSafe(
      supabase
        .from('profiles')
        .update({ is_suspended: suspend, suspension_reason: suspend ? reason.trim() : '' })
        .eq('id', targetUserId)
        .select('id')
    );
    await supabase.from('audit_logs').insert({
      actor_id: adminId,
      action: suspend ? 'ADMIN_SUSPEND_USER' : 'ADMIN_REACTIVATE_USER',
      entity_type: 'profile',
      entity_id: targetUserId,
      details: { reason: reason.trim() },
    });
  },

  async adminResolveReport(
    adminId: string,
    reportId: string,
    status: ReportStatus,
    adminNotes: string
  ): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const rep = db.platform_reports.find((r) => r.id === reportId);
      if (!rep) throw new Error('Denuncia no encontrada.');
      rep.status = status;
      rep.admin_notes = adminNotes.trim();
      rep.updated_at = new Date().toISOString();
      addDemoAudit(db, adminId, 'ADMIN_RESOLVE_REPORT', 'platform_report', reportId, { status, adminNotes });
      saveDemoDb(db);
      return;
    }
    await sbSafe(
      supabase
        .from('platform_reports')
        .update({ status, admin_notes: adminNotes.trim() })
        .eq('id', reportId)
        .select('id')
    );
  },

  async adminSaveAnnouncement(
    adminId: string,
    input: { title: string; content: string; targetRole: 'all' | 'student' | 'owner' }
  ): Promise<Announcement> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const ann: Announcement = {
        id: createId('ann'),
        title: input.title.trim(),
        content: input.content.trim(),
        target_role: input.targetRole,
        is_active: true,
        created_by: adminId,
        created_at: new Date().toISOString(),
      };
      db.announcements.unshift(ann);
      saveDemoDb(db);
      return ann;
    }
    return sbSafe<Announcement>(
      supabase
        .from('announcements')
        .insert({
          title: input.title.trim(),
          content: input.content.trim(),
          target_role: input.targetRole,
          is_active: true,
          created_by: adminId,
        })
        .select('*')
        .single()
    );
  },

  async adminToggleAnnouncement(id: string, isActive: boolean): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const ann = db.announcements.find((a) => a.id === id);
      if (ann) ann.is_active = isActive;
      saveDemoDb(db);
      return;
    }
    await sbSafe(supabase.from('announcements').update({ is_active: isActive }).eq('id', id).select('id'));
  },

  async adminSaveUniversity(input: {
    name: string;
    shortName: string;
    city: string;
    address: string;
    latitude: number;
    longitude: number;
  }): Promise<University> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const uni: University = {
        id: createId('uni'),
        name: input.name.trim(),
        short_name: input.shortName.trim().toUpperCase(),
        city: input.city.trim(),
        address: input.address.trim(),
        latitude: input.latitude,
        longitude: input.longitude,
        is_active: true,
        created_at: new Date().toISOString(),
      };
      db.universities.push(uni);
      saveDemoDb(db);
      return uni;
    }
    return sbSafe<University>(
      supabase
        .from('universities')
        .insert({
          name: input.name.trim(),
          short_name: input.shortName.trim().toUpperCase(),
          city: input.city.trim(),
          address: input.address.trim(),
          latitude: input.latitude,
          longitude: input.longitude,
        })
        .select('*')
        .single()
    );
  },

  async adminUpdateSettings(adminId: string, patch: Partial<AppSettings>): Promise<AppSettings> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      db.app_settings = {
        ...db.app_settings,
        ...patch,
        updated_by: adminId,
        updated_at: new Date().toISOString(),
      };
      addDemoAudit(db, adminId, 'ADMIN_UPDATE_SETTINGS', 'app_settings', 'default', patch);
      saveDemoDb(db);
      return db.app_settings;
    }
    return sbSafe<AppSettings>(
      supabase
        .from('app_settings')
        .update({ ...patch, updated_by: adminId, updated_at: new Date().toISOString() })
        .eq('id', 'default')
        .select('*')
        .single()
    );
  },

  // ======================== PLANES BÁSICO Y PREMIUM ========================
  async requestSubscriptionUpgrade(
    userId: string,
    input: {
      planCode: PlanCode;
      billingCycle: BillingCycle;
      paymentMethod: string;
      receiptUrl: string;
      notes: string;
    }
  ): Promise<SubscriptionPayment> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const plan = db.subscription_plans.find((p) => p.code === input.planCode);
      if (!plan) throw new Error('Plan no encontrado.');
      const amount = input.billingCycle === 'annual' ? plan.annual_price : plan.monthly_price;
      const now = new Date().toISOString();

      let sub = db.subscriptions.find((s) => s.user_id === userId);
      if (!sub) {
        sub = {
          id: createId('sub'),
          user_id: userId,
          plan_code: amount === 0 ? input.planCode : 'basic',
          billing_cycle: input.billingCycle,
          status: amount === 0 ? 'active' : 'pending_verification',
          started_at: now,
          expires_at: null,
          created_at: now,
          updated_at: now,
        };
        db.subscriptions.push(sub);
      } else if (amount === 0) {
        sub.plan_code = input.planCode;
        sub.billing_cycle = input.billingCycle;
        sub.status = 'active';
        sub.updated_at = now;
      } else {
        sub.status = 'pending_verification';
        sub.updated_at = now;
      }

      const payment: SubscriptionPayment = {
        id: createId('subpay'),
        subscription_id: sub.id,
        user_id: userId,
        plan_code: input.planCode,
        billing_cycle: input.billingCycle,
        amount,
        payment_method: input.paymentMethod,
        receipt_url: input.receiptUrl,
        status: amount === 0 ? 'pagado' : 'en_verificacion',
        notes: input.notes.trim(),
        reviewed_by: null,
        created_at: now,
        updated_at: now,
      };
      db.subscription_payments.unshift(payment);

      if (amount > 0) {
        const user = db.profiles.find((p) => p.id === userId);
        db.profiles
          .filter((p) => p.role === 'admin')
          .forEach((adm) => {
            addDemoNotification(
              db,
              adm.id,
              'Nuevo pago de suscripción Premium',
              `${user?.full_name || 'Un propietario'} envió comprobante para ${plan.name} (${input.billingCycle}).`,
              'suscripcion',
              '/admin/planes'
            );
          });
      }
      saveDemoDb(db);
      return payment;
    }

    const plan = await sbSafe<SubscriptionPlan>(
      supabase.from('subscription_plans').select('*').eq('code', input.planCode).single()
    );
    const amount = input.billingCycle === 'annual' ? plan.annual_price : plan.monthly_price;
    const sub = await sbSafe<Subscription>(
      supabase
        .from('subscriptions')
        .upsert(
          {
            user_id: userId,
            plan_code: amount === 0 ? input.planCode : 'basic',
            billing_cycle: input.billingCycle,
            status: amount === 0 ? 'active' : 'pending_verification',
          },
          { onConflict: 'user_id' }
        )
        .select('*')
        .single()
    );
    return sbSafe<SubscriptionPayment>(
      supabase
        .from('subscription_payments')
        .insert({
          subscription_id: sub.id,
          user_id: userId,
          plan_code: input.planCode,
          billing_cycle: input.billingCycle,
          amount,
          payment_method: input.paymentMethod,
          receipt_url: input.receiptUrl,
          status: amount === 0 ? 'pagado' : 'en_verificacion',
          notes: input.notes.trim(),
        })
        .select('*')
        .single()
    );
  },

  async adminReviewSubscriptionPayment(
    adminId: string,
    paymentId: string,
    approve: boolean,
    notes: string
  ): Promise<void> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const pay = db.subscription_payments.find((p) => p.id === paymentId);
      if (!pay) throw new Error('Pago de suscripción no encontrado.');
      const now = new Date();
      const nowIso = now.toISOString();

      pay.status = approve ? 'pagado' : 'rechazado';
      pay.reviewed_by = adminId;
      if (notes.trim()) pay.notes = notes.trim();
      pay.updated_at = nowIso;

      let sub = db.subscriptions.find((s) => s.user_id === pay.user_id);
      if (approve) {
        const expires = new Date(now);
        expires.setDate(expires.getDate() + (pay.billing_cycle === 'annual' ? 365 : 30));
        if (!sub) {
          sub = {
            id: createId('sub'),
            user_id: pay.user_id,
            plan_code: pay.plan_code,
            billing_cycle: pay.billing_cycle,
            status: 'active',
            started_at: nowIso,
            expires_at: expires.toISOString(),
            created_at: nowIso,
            updated_at: nowIso,
          };
          db.subscriptions.push(sub);
        } else {
          sub.plan_code = pay.plan_code;
          sub.billing_cycle = pay.billing_cycle;
          sub.status = 'active';
          sub.started_at = nowIso;
          sub.expires_at = expires.toISOString();
          sub.updated_at = nowIso;
        }
        // Destacar automáticamente las residencias del propietario Premium
        if (pay.plan_code === 'premium') {
          db.residences.forEach((r) => {
            if (r.owner_id === pay.user_id) r.is_featured = true;
          });
        }
      } else if (sub && sub.status === 'pending_verification') {
        sub.status = 'active';
        sub.updated_at = nowIso;
      }

      addDemoNotification(
        db,
        pay.user_id,
        approve ? 'Plan Premium activado' : 'Pago de suscripción rechazado',
        approve
          ? 'Tu pago fue aprobado. Ya disfrutas de los beneficios del Plan Premium.'
          : `Tu comprobante no pudo validarse: ${notes || 'Revisa los detalles.'}`,
        'suscripcion',
        '/propietario/planes'
      );
      addDemoAudit(db, adminId, approve ? 'ADMIN_APPROVE_SUBSCRIPTION' : 'ADMIN_REJECT_SUBSCRIPTION', 'subscription_payment', paymentId, {
        plan: pay.plan_code,
        notes,
      });
      saveDemoDb(db);
      return;
    }

    const pay = await sbSafe<SubscriptionPayment>(
      supabase
        .from('subscription_payments')
        .update({ status: approve ? 'pagado' : 'rechazado', reviewed_by: adminId, notes: notes.trim() })
        .eq('id', paymentId)
        .select('*')
        .single()
    );
    if (approve) {
      const expires = new Date();
      expires.setDate(expires.getDate() + (pay.billing_cycle === 'annual' ? 365 : 30));
      await sbSafe(
        supabase
          .from('subscriptions')
          .upsert(
            {
              user_id: pay.user_id,
              plan_code: pay.plan_code,
              billing_cycle: pay.billing_cycle,
              status: 'active',
              started_at: new Date().toISOString(),
              expires_at: expires.toISOString(),
            },
            { onConflict: 'user_id' }
          )
          .select('id')
      );
    }
  },

  async adminUpdatePlan(
    adminId: string,
    planCode: PlanCode,
    patch: Partial<Pick<SubscriptionPlan, 'name' | 'tagline' | 'monthly_price' | 'annual_price' | 'max_residences' | 'max_rooms' | 'features'>>
  ): Promise<SubscriptionPlan> {
    if (!isSupabaseConfigured || !supabase) {
      const db = loadDemoDb();
      const idx = db.subscription_plans.findIndex((p) => p.code === planCode);
      if (idx === -1) throw new Error('Plan no encontrado.');
      db.subscription_plans[idx] = {
        ...db.subscription_plans[idx],
        ...patch,
        updated_at: new Date().toISOString(),
      };
      addDemoAudit(db, adminId, 'ADMIN_UPDATE_PLAN', 'subscription_plan', planCode, patch);
      saveDemoDb(db);
      return db.subscription_plans[idx];
    }
    return sbSafe<SubscriptionPlan>(
      supabase
        .from('subscription_plans')
        .update({ ...patch, updated_at: new Date().toISOString() })
        .eq('code', planCode)
        .select('*')
        .single()
    );
  },
};

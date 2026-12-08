-- ============================================================================
-- CERCA DE LA U - Migración 002: Políticas de Seguridad (Row Level Security)
-- La seguridad se aplica directamente en PostgreSQL / Supabase.
-- ============================================================================

-- Funciones auxiliares de autorización
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS TEXT AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND is_suspended = FALSE;
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_suspended = FALSE
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_residence_owner(p_residence_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.residences
    WHERE id = p_residence_id AND owner_id = auth.uid()
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.is_active_resident_of(p_residence_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.rentals
    WHERE residence_id = p_residence_id AND student_id = auth.uid() AND status = 'activo'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Habilitar RLS en todas las tablas
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.universities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.residences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rental_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rentals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.residents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.residence_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.residence_service_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.incident_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- PROFILES
-- Cada usuario ve su perfil; admins ven todos; usuarios autenticados ven nombre/avatar público de propietarios sin exponer datos sensibles
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin() OR role = 'owner');

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND role = (SELECT role FROM public.profiles WHERE id = auth.uid())
    AND is_suspended = (SELECT is_suspended FROM public.profiles WHERE id = auth.uid())
  );

CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL USING (public.is_admin());

-- UNIVERSITIES
CREATE POLICY "universities_public_read" ON public.universities
  FOR SELECT USING (TRUE);

CREATE POLICY "universities_admin_write" ON public.universities
  FOR ALL USING (public.is_admin());

-- RESIDENCES
CREATE POLICY "residences_public_approved_read" ON public.residences
  FOR SELECT USING (
    (approval_status = 'approved' AND is_active = TRUE)
    OR owner_id = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY "residences_owner_insert" ON public.residences
  FOR INSERT WITH CHECK (
    owner_id = auth.uid() AND public.get_my_role() IN ('owner', 'admin')
  );

CREATE POLICY "residences_owner_update" ON public.residences
  FOR UPDATE USING (owner_id = auth.uid() OR public.is_admin());

CREATE POLICY "residences_owner_delete" ON public.residences
  FOR DELETE USING (owner_id = auth.uid() OR public.is_admin());

-- ROOMS
CREATE POLICY "rooms_read" ON public.rooms
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.residences r
      WHERE r.id = residence_id
      AND ((r.approval_status = 'approved' AND r.is_active = TRUE) OR r.owner_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "rooms_owner_manage" ON public.rooms
  FOR ALL USING (public.is_residence_owner(residence_id) OR public.is_admin());

-- RENTAL_REQUESTS
CREATE POLICY "requests_select" ON public.rental_requests
  FOR SELECT USING (
    student_id = auth.uid()
    OR public.is_residence_owner(residence_id)
    OR public.is_admin()
  );

CREATE POLICY "requests_student_insert" ON public.rental_requests
  FOR INSERT WITH CHECK (
    student_id = auth.uid() AND public.get_my_role() = 'student'
  );

CREATE POLICY "requests_update" ON public.rental_requests
  FOR UPDATE USING (
    student_id = auth.uid()
    OR public.is_residence_owner(residence_id)
    OR public.is_admin()
  );

-- RENTALS
CREATE POLICY "rentals_select" ON public.rentals
  FOR SELECT USING (
    student_id = auth.uid()
    OR owner_id = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY "rentals_owner_manage" ON public.rentals
  FOR ALL USING (owner_id = auth.uid() OR public.is_admin());

-- RESIDENTS (Confidencial: solo propietario de la residencia o admin; estudiante no ve observaciones internas de otros)
CREATE POLICY "residents_owner_or_admin" ON public.residents
  FOR ALL USING (owner_id = auth.uid() OR public.is_admin());

-- INVENTORY_ITEMS & MOVEMENTS (Solo propietario de esa residencia o admin)
CREATE POLICY "inventory_items_owner" ON public.inventory_items
  FOR ALL USING (public.is_residence_owner(residence_id) OR public.is_admin());

CREATE POLICY "inventory_movements_owner" ON public.inventory_movements
  FOR ALL USING (public.is_residence_owner(residence_id) OR public.is_admin());

-- RESIDENCE_SERVICES & LOGS
CREATE POLICY "services_read" ON public.residence_services
  FOR SELECT USING (
    public.is_residence_owner(residence_id)
    OR public.is_active_resident_of(residence_id)
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.residences r WHERE r.id = residence_id AND r.approval_status = 'approved' AND r.is_active = TRUE)
  );

CREATE POLICY "services_owner_manage" ON public.residence_services
  FOR ALL USING (public.is_residence_owner(residence_id) OR public.is_admin());

CREATE POLICY "service_logs_read" ON public.residence_service_logs
  FOR SELECT USING (
    public.is_residence_owner(residence_id)
    OR public.is_active_resident_of(residence_id)
    OR public.is_admin()
  );

CREATE POLICY "service_logs_owner_insert" ON public.residence_service_logs
  FOR INSERT WITH CHECK (public.is_residence_owner(residence_id) OR public.is_admin());

-- INCIDENTS & UPDATES (Sin eliminación directa por integridad de auditoría; solo archivar/cerrar)
CREATE POLICY "incidents_select" ON public.incidents
  FOR SELECT USING (
    student_id = auth.uid()
    OR owner_id = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY "incidents_student_insert" ON public.incidents
  FOR INSERT WITH CHECK (
    student_id = auth.uid() AND public.is_active_resident_of(residence_id)
  );

CREATE POLICY "incidents_update" ON public.incidents
  FOR UPDATE USING (
    owner_id = auth.uid() OR student_id = auth.uid() OR public.is_admin()
  );

CREATE POLICY "incident_updates_select" ON public.incident_updates
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.incidents i
      WHERE i.id = incident_id
      AND (i.student_id = auth.uid() OR i.owner_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "incident_updates_insert" ON public.incident_updates
  FOR INSERT WITH CHECK (
    author_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.incidents i
      WHERE i.id = incident_id
      AND (i.student_id = auth.uid() OR i.owner_id = auth.uid() OR public.is_admin())
    )
  );

-- PAYMENTS
CREATE POLICY "payments_select" ON public.payments
  FOR SELECT USING (
    student_id = auth.uid()
    OR owner_id = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY "payments_owner_insert" ON public.payments
  FOR INSERT WITH CHECK (owner_id = auth.uid() OR public.is_admin());

CREATE POLICY "payments_update" ON public.payments
  FOR UPDATE USING (owner_id = auth.uid() OR student_id = auth.uid() OR public.is_admin());

-- NOTIFICATIONS
CREATE POLICY "notifications_own" ON public.notifications
  FOR ALL USING (user_id = auth.uid() OR public.is_admin());

-- CONVERSATIONS & MESSAGES
CREATE POLICY "conversations_participants" ON public.conversations
  FOR ALL USING (
    student_id = auth.uid() OR owner_id = auth.uid() OR public.is_admin()
  );

CREATE POLICY "messages_participants" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
      AND (c.student_id = auth.uid() OR c.owner_id = auth.uid() OR public.is_admin())
    )
  );

CREATE POLICY "messages_insert" ON public.messages
  FOR INSERT WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
      AND (c.student_id = auth.uid() OR c.owner_id = auth.uid())
    )
  );

-- FAVORITES
CREATE POLICY "favorites_own" ON public.favorites
  FOR ALL USING (student_id = auth.uid());

-- REVIEWS
CREATE POLICY "reviews_public_read" ON public.reviews
  FOR SELECT USING (TRUE);

CREATE POLICY "reviews_student_insert" ON public.reviews
  FOR INSERT WITH CHECK (student_id = auth.uid());

-- ANNOUNCEMENTS
CREATE POLICY "announcements_read" ON public.announcements
  FOR SELECT USING (is_active = TRUE OR public.is_admin());

CREATE POLICY "announcements_admin_write" ON public.announcements
  FOR ALL USING (public.is_admin());

-- AUDIT_LOGS
CREATE POLICY "audit_logs_admin_read" ON public.audit_logs
  FOR SELECT USING (public.is_admin());

CREATE POLICY "audit_logs_insert_authenticated" ON public.audit_logs
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);

-- PLATFORM_REPORTS
CREATE POLICY "platform_reports_select" ON public.platform_reports
  FOR SELECT USING (reporter_id = auth.uid() OR public.is_admin());

CREATE POLICY "platform_reports_insert" ON public.platform_reports
  FOR INSERT WITH CHECK (reporter_id = auth.uid());

CREATE POLICY "platform_reports_admin_update" ON public.platform_reports
  FOR UPDATE USING (public.is_admin());

-- APP_SETTINGS
CREATE POLICY "app_settings_public_read" ON public.app_settings
  FOR SELECT USING (TRUE);

CREATE POLICY "app_settings_admin_write" ON public.app_settings
  FOR ALL USING (public.is_admin());

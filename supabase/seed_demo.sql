-- ============================================================================
-- CERCA DE LA U - DATOS DE PRUEBA OPCIONALES (SOLO PARA DESARROLLO / DEMO)
-- Ejecutar después de crear usuarios de prueba en Supabase Auth si se desea.
-- ============================================================================

INSERT INTO public.universities (id, name, short_name, city, address, latitude, longitude) VALUES
  ('11111111-1111-1111-1111-111111111101', 'Universidad Nacional del Valle', 'UNV', 'Ciudad Universitaria', 'Av. Universidad 1200, Campus Norte', 4.638194, -74.084047),
  ('11111111-1111-1111-1111-111111111102', 'Instituto Politécnico Metropolitano', 'IPM', 'Ciudad Universitaria', 'Calle Tecnológica 450, Sector Sur', 4.629510, -74.065200),
  ('11111111-1111-1111-1111-111111111103', 'Universidad de Ciencias de la Salud', 'UCS', 'Ciudad Universitaria', 'Diagonal Médica 88, Zona Centro', 4.646200, -74.072800)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.announcements (title, content, target_role, is_active) VALUES
  ('Bienvenido a Cerca de la U (Datos de Prueba)', 'Recuerda verificar las normas de convivencia y utilizar el chat interno antes de concretar visitas.', 'all', TRUE),
  ('Recordatorio para Propietarios', 'Mantén actualizado el estado de los servicios básicos (agua, gas, electricidad e internet) para evitar incidencias.', 'owner', TRUE);

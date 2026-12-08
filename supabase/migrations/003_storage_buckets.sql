-- ============================================================================
-- CERCA DE LA U - Migración 003: Buckets de Supabase Storage y Políticas
-- ============================================================================

INSERT INTO storage.buckets (id, name, public) VALUES
  ('residence-photos', 'residence-photos', TRUE),
  ('room-photos', 'room-photos', TRUE),
  ('incident-evidences', 'incident-evidences', FALSE),
  ('payment-receipts', 'payment-receipts', FALSE),
  ('avatars', 'avatars', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Lectura pública para fotos de residencias, habitaciones y avatares
CREATE POLICY "Public read residence and room photos" ON storage.objects
  FOR SELECT USING (bucket_id IN ('residence-photos', 'room-photos', 'avatars'));

-- Subida autenticada en carpetas propias (<user_id>/...)
CREATE POLICY "Authenticated upload own folder" ON storage.objects
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Lectura privada para evidencias y comprobantes (participantes autenticados / admin)
CREATE POLICY "Private read evidences and receipts" ON storage.objects
  FOR SELECT USING (
    bucket_id IN ('incident-evidences', 'payment-receipts')
    AND auth.uid() IS NOT NULL
  );

CREATE POLICY "Owner delete own uploads" ON storage.objects
  FOR DELETE USING (
    auth.uid() IS NOT NULL
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

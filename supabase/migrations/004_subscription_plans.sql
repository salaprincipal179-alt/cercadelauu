-- ============================================================================
-- CERCA DE LA U - Migración 004: Planes Básico y Premium + Suscripciones
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.subscription_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT NOT NULL UNIQUE CHECK (code IN ('basic', 'premium')),
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  monthly_price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (monthly_price >= 0),
  annual_price NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (annual_price >= 0),
  max_residences INTEGER NOT NULL DEFAULT 1,
  max_rooms INTEGER NOT NULL DEFAULT 5,
  priority_listing BOOLEAN NOT NULL DEFAULT FALSE,
  advanced_inventory BOOLEAN NOT NULL DEFAULT FALSE,
  features TEXT[] NOT NULL DEFAULT '{}',
  is_popular BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_code TEXT NOT NULL CHECK (plan_code IN ('basic', 'premium')) DEFAULT 'basic',
  billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('monthly', 'annual')) DEFAULT 'monthly',
  status TEXT NOT NULL CHECK (status IN ('active', 'pending_verification', 'expired', 'cancelled')) DEFAULT 'active',
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id)
);

CREATE TABLE IF NOT EXISTS public.subscription_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID REFERENCES public.subscriptions(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  plan_code TEXT NOT NULL CHECK (plan_code IN ('basic', 'premium')),
  billing_cycle TEXT NOT NULL CHECK (billing_cycle IN ('monthly', 'annual')),
  amount NUMERIC(12, 2) NOT NULL CHECK (amount >= 0),
  payment_method TEXT NOT NULL DEFAULT 'Transferencia bancaria',
  receipt_url TEXT DEFAULT '',
  status TEXT NOT NULL CHECK (status IN ('pendiente', 'en_verificacion', 'pagado', 'rechazado')) DEFAULT 'en_verificacion',
  notes TEXT NOT NULL DEFAULT '',
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Semilla inicial de planes
INSERT INTO public.subscription_plans (
  code, name, tagline, monthly_price, annual_price, max_residences, max_rooms,
  priority_listing, advanced_inventory, features, is_popular
) VALUES
  (
    'basic',
    'Plan Básico',
    'Ideal para comenzar con tu primera residencia universitaria',
    0, 0, 1, 5, FALSE, FALSE,
    ARRAY[
      'Publica hasta 1 residencia verificada',
      'Administra hasta 5 habitaciones',
      'Recepción de solicitudes y chat privado',
      'Control básico de servicios e incidencias'
    ],
    FALSE
  ),
  (
    'premium',
    'Plan Premium',
    'Potencia tu ocupación con gestión ilimitada y visibilidad destacada',
    29, 290, 999, 9999, TRUE, TRUE,
    ARRAY[
      'Residencias y habitaciones ilimitadas',
      'Posicionamiento destacado e insignia Premium',
      'Inventario avanzado con alertas de stock mínimo',
      'Control completo de pagos, comprobantes y estadísticas'
    ],
    TRUE
  )
ON CONFLICT (code) DO NOTHING;

-- RLS
ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "plans_public_read" ON public.subscription_plans
  FOR SELECT USING (TRUE);

CREATE POLICY "plans_admin_write" ON public.subscription_plans
  FOR ALL USING (public.is_admin());

CREATE POLICY "subscriptions_own_or_admin" ON public.subscriptions
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "subscriptions_owner_upsert" ON public.subscriptions
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "subscriptions_owner_or_admin_update" ON public.subscriptions
  FOR UPDATE USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "sub_payments_select" ON public.subscription_payments
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "sub_payments_insert" ON public.subscription_payments
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY "sub_payments_admin_update" ON public.subscription_payments
  FOR UPDATE USING (public.is_admin());

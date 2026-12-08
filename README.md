# Cerca de la U

> **Tu espacio cerca de la universidad.**  
> Plataforma integral de alojamiento y gestión de residencias universitarias para estudiantes, propietarios y administradores.

---

## Arquitectura y Tecnologías

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS + Lucide Icons + Recharts
- **Mapas**: OpenStreetMap con **Leaflet** (cálculo real de distancia mediante fórmula Haversine y selector interactivo de coordenadas)
- **Backend y Base de Datos**: **Supabase** (PostgreSQL, Supabase Auth, Supabase Storage y Row Level Security / RLS)
- **Preparación móvil**: Diseño responsive con navegación inferior móvil para estudiantes y manifiesto PWA (`public/manifest.webmanifest`), listo para empaquetarse con Capacitor.

---

## Estructura de Carpetas

```text
cerca-delau/
├── public/
│   ├── favicon.svg
│   └── manifest.webmanifest
├── supabase/
│   ├── migrations/
│   │   ├── 001_initial_schema.sql      # 22 tablas relacionales + triggers
│   │   ├── 002_rls_policies.sql        # Seguridad Row Level Security en PostgreSQL
│   │   └── 003_storage_buckets.sql     # Buckets de fotografías, evidencias y comprobantes
│   └── seed_demo.sql                   # Datos de prueba opcionales (universidades y anuncios)
├── src/
│   ├── components/
│   │   ├── layout/AppLayout.tsx        # Menú lateral (Admin/Propietario) y barra inferior móvil (Estudiante)
│   │   ├── map/ResidenceMap.tsx        # Mapa Leaflet con residencias, universidades y selector
│   │   └── ui/                         # Logo, Badge, StatCard, Modal, ImageWithFallback
│   ├── context/AppContext.tsx          # Estado global, sesión y notificaciones toast
│   ├── data/demoSeed.ts                # Datos de demostración local (claramente etiquetados)
│   ├── lib/supabase.ts                 # Cliente oficial de Supabase
│   ├── pages/
│   │   ├── WelcomePage.tsx             # Pantalla de bienvenida
│   │   ├── AuthPage.tsx                # Inicio de sesión y registro
│   │   ├── student/                    # Inicio, Buscador, Detalle, Solicitudes, Favoritos, Mi Residencia
│   │   ├── owner/                      # Dashboard, Residencias, Habitaciones, Solicitudes, Residentes, Inventario, Servicios, Incidencias, Pagos
│   │   ├── admin/                      # Dashboard General, Usuarios, Residencias, Denuncias, Estadísticas, Anuncios, Moneda y Auditoría
│   │   └── shared/                     # Chat privado y Perfil
│   ├── services/dataService.ts         # Capa unificada Supabase / Modo Demo Local
│   ├── types/domain.ts                 # Tipos TypeScript del dominio
│   ├── utils/formatters.ts             # Moneda local, Haversine, enmascarado de documentos, etiquetas
│   └── __tests__/flows.test.ts         # Pruebas automatizadas de los 3 roles
├── .env.example
└── package.json
```

---

## Instalación y Ejecución Local

### 1. Instalar dependencias
```bash
npm install
```

### 2. Configurar variables de entorno (`.env`)
Copia `.env.example` a `.env`:
```bash
cp .env.example .env
```

Si deseas conectar tu proyecto real de **Supabase**, completa:
```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-clave-publica-anon
```
> **Importante de seguridad**: Nunca incluyas la clave `service_role` ni credenciales privadas en el frontend ni en el repositorio.

### 3. Configurar Supabase (Base de datos, RLS y Storage)
En el SQL Editor de tu proyecto Supabase, ejecuta en orden:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_policies.sql`
3. `supabase/migrations/003_storage_buckets.sql`
4. `supabase/migrations/004_subscription_plans.sql` (Planes Básico y Premium, suscripciones y cobros)
5. *(Opcional)* `supabase/seed_demo.sql` para cargar universidades iniciales de ejemplo.

Para crear el primer **Administrador General** en Supabase:
1. Registra un usuario normalmente desde Supabase Auth o desde `/auth`.
2. En el SQL Editor de Supabase promueve su rol:
```sql
UPDATE public.profiles SET role = 'admin', is_verified = TRUE WHERE email = 'tu-admin@dominio.com';
```

### 4. Ejecutar en desarrollo
```bash
npm run dev
```

### 5. Modo de Demostración Local (Sin configurar Supabase aún)
Si no has configurado `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`, la plataforma inicia automáticamente en **Modo Demostración Local**, claramente identificado con un banner superior y datos de prueba persistidos localmente en `localStorage`. En `/auth` encontrarás accesos de prueba para explorar los flujos de **Estudiante**, **Propietario** y **Administrador General**.

---

## Scripts Disponibles

- `npm run dev`: Servidor de desarrollo Vite (`http://localhost:5173`)
- `npm run typecheck`: Verificación estricta de TypeScript
- `npm test`: Ejecución de pruebas automatizadas (`vitest`)
- `npm run build`: Compilación de producción (`dist/`)

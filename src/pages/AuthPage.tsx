import React, { useState } from 'react';
import { AlertCircle, ArrowLeft, Crown, KeyRound, Shield, Sparkles, UserCheck } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Logo } from '../components/ui/Logo';
import { useApp } from '../context/AppContext';
import { dataService } from '../services/dataService';

export const AuthPage: React.FC = () => {
  const [params] = useSearchParams();
  const initialTab = params.get('tab') === 'register' ? 'register' : 'login';
  const presetRole = params.get('role') === 'owner' ? 'owner' : 'student';

  const { mode, snapshot, refresh, notify } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'login' | 'register'>(initialTab);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'student' | 'owner'>(presetRole);
  const [universityId, setUniversityId] = useState<string>('');
  const [career, setCareer] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const routeByRole = (r: string) => {
    if (r === 'owner') return '/propietario';
    if (r === 'admin') return '/admin';
    return '/estudiante';
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    setSubmitting(true);
    try {
      const profile = await dataService.login(email, password);
      await refresh();
      notify(`Bienvenido/a, ${profile.full_name}`, 'success');
      navigate(routeByRole(profile.role));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    if (password.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await dataService.register({
        fullName,
        email,
        password,
        phone,
        role,
        universityId: universityId || null,
        career,
        documentId,
      });
      if (res.requiresEmailConfirmation) {
        setInfoMsg('Cuenta creada. Revisa tu correo para confirmar tu cuenta antes de iniciar sesión.');
        setTab('login');
      } else if (res.profile) {
        await refresh();
        notify('Registro completado correctamente.', 'success');
        navigate(routeByRole(res.profile.role));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error al registrar la cuenta.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoQuickLogin = async (profileId: string) => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      const profile = await dataService.loginDemoQuick(profileId);
      await refresh();
      notify(`Sesión demo iniciada como ${profile.full_name}`, 'info');
      navigate(routeByRole(profile.role));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo acceder.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top_left,_#EAF2F8_0%,_#F4F7FA_55%)] px-4 py-8">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#123C68] shadow-sm ring-1 ring-slate-200/80 transition hover:bg-[#EAF2F8]"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Volver
          </Link>
          <Logo />
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Main Auth Card */}
          <div className="yummy-card rounded-[2rem] p-6 sm:p-8 lg:col-span-7">
            <div className="mb-5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF2F8] px-3 py-1 text-[11px] font-extrabold text-[#2875B9]">
                <Sparkles className="h-3 w-3" /> Acceso a la plataforma
              </span>
              <h1 className="mt-2 text-2xl font-extrabold text-[#123C68]">
                {tab === 'login' ? 'Inicia sesión en tu cuenta' : 'Crea tu cuenta en segundos'}
              </h1>
            </div>

            <div className="flex gap-1.5 rounded-full bg-[#F4F7FA] p-1">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setErrorMsg('');
                }}
                className={`flex-1 rounded-full py-2 text-xs font-extrabold transition ${
                  tab === 'login' ? 'bg-[#123C68] text-white shadow-sm' : 'text-slate-500'
                }`}
              >
                Iniciar sesión
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setErrorMsg('');
                }}
                className={`flex-1 rounded-full py-2 text-xs font-extrabold transition ${
                  tab === 'register' ? 'bg-[#123C68] text-white shadow-sm' : 'text-slate-500'
                }`}
              >
                Registrarse
              </button>
            </div>

            {errorMsg && (
              <div className="mt-4 flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">
                {infoMsg}
              </div>
            )}

            {tab === 'login' ? (
              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600">Correo electrónico</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ejemplo@universidad.edu"
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F4F7FA]/60 px-4 py-3 text-sm outline-none transition focus:border-[#2875B9] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600">Contraseña</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-[#F4F7FA]/60 px-4 py-3 text-sm outline-none transition focus:border-[#2875B9] focus:bg-white"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-2xl bg-gradient-to-r from-[#123C68] to-[#2875B9] py-3.5 text-sm font-extrabold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
                >
                  {submitting ? 'Verificando...' : 'Ingresar a Cerca de la U'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegister} className="mt-6 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('student')}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      role === 'student'
                        ? 'border-[#2875B9] bg-[#EAF2F8] text-[#123C68]'
                        : 'border-slate-200 bg-[#F4F7FA]/50 text-slate-600'
                    }`}
                  >
                    <p className="text-xs font-extrabold">🎓 Estudiante</p>
                    <p className="mt-0.5 text-[11px]">Acceso gratuito</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('owner')}
                    className={`rounded-2xl border p-3.5 text-left transition ${
                      role === 'owner'
                        ? 'border-[#2875B9] bg-[#EAF2F8] text-[#123C68]'
                        : 'border-slate-200 bg-[#F4F7FA]/50 text-slate-600'
                    }`}
                  >
                    <p className="flex items-center gap-1 text-xs font-extrabold">
                      <Crown className="h-3.5 w-3.5 text-amber-500" /> Propietario
                    </p>
                    <p className="mt-0.5 text-[11px]">Plan Básico / Premium</p>
                  </button>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-600">Nombre completo</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="mt-1 w-full rounded-2xl border border-slate-200 bg-[#F4F7FA]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#2875B9] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600">Teléfono</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1 w-full rounded-2xl border border-slate-200 bg-[#F4F7FA]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#2875B9] focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-bold text-slate-600">Correo electrónico</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1 w-full rounded-2xl border border-slate-200 bg-[#F4F7FA]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#2875B9] focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600">Documento de identidad</label>
                    <input
                      type="text"
                      required
                      value={documentId}
                      onChange={(e) => setDocumentId(e.target.value)}
                      className="mt-1 w-full rounded-2xl border border-slate-200 bg-[#F4F7FA]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#2875B9] focus:bg-white"
                    />
                  </div>
                </div>

                {role === 'student' && (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-bold text-slate-600">Universidad</label>
                      <select
                        value={universityId}
                        onChange={(e) => setUniversityId(e.target.value)}
                        className="mt-1 w-full rounded-2xl border border-slate-200 bg-[#F4F7FA]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#2875B9] focus:bg-white"
                      >
                        <option value="">Seleccionar universidad</option>
                        {(snapshot?.universities || []).map((u) => (
                          <option key={u.id} value={u.id}>
                            {u.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-slate-600">Carrera</label>
                      <input
                        type="text"
                        value={career}
                        onChange={(e) => setCareer(e.target.value)}
                        className="mt-1 w-full rounded-2xl border border-slate-200 bg-[#F4F7FA]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#2875B9] focus:bg-white"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-600">Contraseña</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="mt-1 w-full rounded-2xl border border-slate-200 bg-[#F4F7FA]/60 px-3.5 py-2.5 text-sm outline-none focus:border-[#2875B9] focus:bg-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-2xl bg-[#2875B9] py-3.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#123C68] disabled:opacity-60"
                >
                  {submitting ? 'Creando cuenta...' : 'Crear mi cuenta'}
                </button>
              </form>
            )}
          </div>

          {/* Right info / Demo accounts */}
          <div className="space-y-4 lg:col-span-5">
            {mode === 'demo' ? (
              <div className="yummy-card rounded-[2rem] p-6">
                <div className="flex items-center gap-2 text-[#123C68]">
                  <KeyRound className="h-5 w-5 text-[#2875B9]" />
                  <h3 className="text-base font-extrabold">Accesos de Prueba (Demo)</h3>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Entra con un clic como cualquier rol para revisar todas las pantallas:
                </p>

                <div className="mt-4 space-y-2.5">
                  {[
                    { id: 'student-1', badge: 'Estudiante (Residencia activa)', desc: 'Mi Residencia, reportes y pagos' },
                    { id: 'student-2', badge: 'Estudiante (Buscando)', desc: 'Solicitudes desde cero' },
                    { id: 'owner-1', badge: 'Propietario Premium', desc: 'Residencias ilimitadas e inventario' },
                    { id: 'owner-2', badge: 'Propietario Básico', desc: 'Probar límite de plan y upgrade' },
                    { id: 'admin-1', badge: 'Administrador General', desc: 'Aprobaciones, planes y moneda' },
                  ].map((item) => {
                    const prof = snapshot?.profiles.find((p) => p.id === item.id);
                    if (!prof) return null;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={submitting}
                        onClick={() => handleDemoQuickLogin(item.id)}
                        className="flex w-full items-center justify-between rounded-2xl border border-slate-100 bg-[#F4F7FA] p-3 text-left transition hover:border-[#2875B9]/40 hover:bg-[#EAF2F8]"
                      >
                        <div>
                          <span className="inline-block rounded-full bg-[#123C68] px-2.5 py-0.5 text-[10px] font-bold text-white">
                            {item.badge}
                          </span>
                          <p className="mt-1 text-xs font-extrabold text-[#123C68]">{prof.full_name}</p>
                          <p className="text-[11px] text-slate-500">{item.desc}</p>
                        </div>
                        <UserCheck className="h-4 w-4 shrink-0 text-[#2875B9]" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="yummy-card rounded-[2rem] p-6">
                <div className="flex items-center gap-2 text-[#123C68]">
                  <Shield className="h-5 w-5 text-[#2875B9]" />
                  <h3 className="text-base font-extrabold">Seguridad Supabase RLS</h3>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  Autenticación segura mediante Supabase Auth y aislamiento de datos por rol directamente en PostgreSQL.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

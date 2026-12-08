import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { dataService, type AppSnapshot } from '../services/dataService';
import type { Profile } from '../types/domain';

interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface AppContextValue {
  snapshot: AppSnapshot | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  notify: (message: string, type?: ToastItem['type']) => void;
  currentUser: Profile | null;
  mode: 'supabase' | 'demo';
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<AppSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, type: ToastItem['type'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const refresh = useCallback(async () => {
    try {
      setError(null);
      const data = await dataService.loadSnapshot();
      setSnapshot(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error cargando los datos de la plataforma.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  return (
    <AppContext.Provider
      value={{
        snapshot,
        loading,
        error,
        refresh,
        notify,
        currentUser: snapshot?.currentUser ?? null,
        mode: snapshot?.mode ?? dataService.getMode(),
      }}
    >
      {children}
      {/* Toast container */}
      <div className="fixed bottom-20 right-4 z-[9999] flex max-w-sm flex-col gap-2 md:bottom-5">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`rounded-xl border px-4 py-3 text-sm font-medium shadow-elevated transition-all ${
              t.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : t.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-900'
                : 'border-[#2875B9]/30 bg-white text-[#123C68]'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de AppProvider');
  return ctx;
}

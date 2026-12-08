import React from 'react';

type BadgeTone = 'green' | 'orange' | 'red' | 'blue' | 'slate';

const TONE_CLASSES: Record<BadgeTone, string> = {
  green: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20',
  orange: 'bg-amber-500/12 text-amber-800 border-amber-500/25',
  red: 'bg-red-500/10 text-red-700 border-red-500/20',
  blue: 'bg-[#2875B9]/10 text-[#123C68] border-[#2875B9]/20',
  slate: 'bg-slate-100 text-slate-600 border-slate-200/80',
};

export const Badge: React.FC<{ tone?: BadgeTone; children: React.ReactNode; className?: string }> = ({
  tone = 'slate',
  children,
  className = '',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
};

export function toneFromStatus(status: string): BadgeTone {
  const s = status.toLowerCase();
  if (
    ['disponible', 'approved', 'aprobada', 'alquiler_confirmado', 'pagado', 'resuelto', 'resuelta', 'activo', 'en_uso'].includes(s)
  ) {
    return 'green';
  }
  if (
    ['pendiente', 'pending', 'en_revision', 'en_proceso', 'visita_programada', 'reservada', 'bajo_inventario', 'por reponer', 'nivel bajo', 'lento', 'en_verificacion', 'en_reparacion'].includes(
      s
    )
  ) {
    return 'orange';
  }
  if (
    ['urgente', 'alta', 'rejected', 'rechazada', 'agotado', 'danado', 'vencido', 'sin suministro', 'sin conexión', 'interrupción', 'falla reportada', 'suspendido', 'cancelada'].includes(
      s
    )
  ) {
    return 'red';
  }
  return 'blue';
}

import React, { useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { dataService } from '../../services/dataService';
import { formatDateTime } from '../../utils/formatters';

export const MessagesPage: React.FC = () => {
  const { snapshot, currentUser, refresh, notify } = useApp();
  const [selectedConvId, setSelectedConvId] = useState<string>('');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  if (!snapshot || !currentUser) return null;

  const myConvs = snapshot.conversations.filter(
    (c) => c.student_id === currentUser.id || c.owner_id === currentUser.id
  );
  const activeConv = myConvs.find((c) => c.id === selectedConvId) || myConvs[0] || null;
  const activeMessages = activeConv
    ? snapshot.messages.filter((m) => m.conversation_id === activeConv.id)
    : [];

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !text.trim()) return;
    setSending(true);
    try {
      await dataService.ensureConversationAndSendMessage({
        residenceId: activeConv.residence_id,
        studentId: activeConv.student_id,
        ownerId: activeConv.owner_id,
        senderId: currentUser.id,
        requestId: activeConv.request_id,
        content: text,
      });
      await refresh();
      setText('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error enviando mensaje.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold text-[#123C68]">Mensajes Privados</h1>
        <p className="text-xs text-slate-500">
          Chat interno seguro entre estudiante y propietario sin exponer datos personales públicos
        </p>
      </div>

      {myConvs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <MessageSquare className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-2 text-sm font-bold text-[#123C68]">No tienes conversaciones activas</p>
          <p className="mt-1 text-xs text-slate-500">
            Inicia un chat desde el perfil de cualquier residencia o solicitud de alojamiento.
          </p>
        </div>
      ) : (
        <div className="grid min-h-[460px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card md:grid-cols-12">
          {/* Lista conversaciones */}
          <div className="divide-y divide-slate-100 border-b border-slate-200 md:col-span-4 md:border-b-0 md:border-r">
            {myConvs.map((c) => {
              const res = snapshot.residences.find((r) => r.id === c.residence_id);
              const peerId = currentUser.id === c.student_id ? c.owner_id : c.student_id;
              const peer = snapshot.profiles.find((p) => p.id === peerId);
              const isSelected = activeConv?.id === c.id;

              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedConvId(c.id)}
                  className={`block w-full p-4 text-left transition ${
                    isSelected ? 'bg-[#EAF2F8]' : 'hover:bg-[#F4F7FA]'
                  }`}
                >
                  <p className="text-sm font-bold text-[#123C68]">{peer?.full_name || 'Usuario'}</p>
                  <p className="text-xs font-medium text-[#2875B9]">{res?.name}</p>
                  <p className="mt-1 text-[10px] text-slate-400">{formatDateTime(c.last_message_at)}</p>
                </button>
              );
            })}
          </div>

          {/* Hilo de mensajes */}
          <div className="flex flex-col justify-between md:col-span-8">
            {activeConv && (
              <>
                <div className="border-b border-slate-100 bg-[#F4F7FA] px-4 py-3">
                  <p className="text-sm font-bold text-[#123C68]">
                    {snapshot.residences.find((r) => r.id === activeConv.residence_id)?.name}
                  </p>
                  <p className="text-[11px] text-slate-500">Canal privado Cerca de la U</p>
                </div>

                <div className="flex-1 space-y-3 overflow-y-auto p-4 max-h-80">
                  {activeMessages.map((m) => {
                    const isMine = m.sender_id === currentUser.id;
                    return (
                      <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-xs ${
                            isMine
                              ? 'bg-[#123C68] text-white'
                              : 'bg-[#F4F7FA] text-slate-800 border border-slate-200'
                          }`}
                        >
                          <p>{m.content}</p>
                          <p className={`mt-1 text-[10px] ${isMine ? 'text-white/70' : 'text-slate-400'}`}>
                            {formatDateTime(m.created_at)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-100 p-3">
                  <input
                    type="text"
                    required
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder="Escribe un mensaje..."
                    className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm outline-none focus:border-[#2875B9]"
                  />
                  <button
                    type="submit"
                    disabled={sending}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2875B9] px-4 py-2 text-xs font-bold text-white hover:bg-[#123C68]"
                  >
                    <Send className="h-4 w-4" /> Enviar
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

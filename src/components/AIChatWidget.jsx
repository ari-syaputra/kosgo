'use client';

import { Fragment, useEffect, useRef, useState } from 'react';
import { Bot, Send, X } from 'lucide-react';
import { readUserLocation, requestAndSaveUserLocation } from '@/lib/user-location';

function renderAssistantText(text) {
  const parts = String(text).split(/(\[[^\]]+\]\([^\s)]+\))/g);

  return parts.map((part, index) => {
    const linkMatch = part.match(/^\[([^\]]+)\]\(([^\s)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={`link-${index}`}
          href={linkMatch[2]}
          className="break-all font-semibold text-emerald-700 underline decoration-emerald-300 underline-offset-2"
        >
          {linkMatch[1]}
        </a>
      );
    }

    const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
    return (
      <Fragment key={`text-${index}`}>
        {boldParts.map((boldPart, boldIndex) => {
          const boldMatch = boldPart.match(/^\*\*([^*]+)\*\*$/);
          return boldMatch
            ? <strong key={`bold-${boldIndex}`}>{boldMatch[1]}</strong>
            : boldPart;
        })}
      </Fragment>
    );
  });
}

export default function AIChatWidget() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', text: 'Halo! Senang bertemu dengan Anda. Mau mencari kos, cek kontrak, membahas tagihan, atau melaporkan kerusakan?' },
  ]);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  async function sendMessage(event) {
    event?.preventDefault();
    const text = message.trim();
    if (!text || busy) return;
    setMessage('');
    setMessages((current) => [...current, { role: 'user', text }]);
    setBusy(true);
    try {
      let location = readUserLocation();
      if (/terdekat|lokasi saya|dekat dengan saya|di sekitar saya|lokasi sekarang/i.test(text) && !location) {
        try {
          location = await requestAndSaveUserLocation();
        } catch {
          location = null;
        }
      }

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: messages.slice(-8),
          location,
        }),
      });
      const data = await response.json();
      setMessages((current) => [...current, { role: 'assistant', text: data.response || data.error || 'Asisten belum dapat menjawab.' }]);
    } catch {
      setMessages((current) => [...current, { role: 'assistant', text: 'Koneksi ke asisten gagal. Coba lagi.' }]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {open && (
        <section className="fixed bottom-24 right-4 z-50 flex h-130 max-h-[calc(100vh-120px)] w-[calc(100vw-32px)] max-w-95 flex-col overflow-hidden overflow-x-hidden rounded-lg border border-slate-200 bg-white shadow-xl" aria-label="Asisten KosGo">
          <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-emerald-700 text-white"><Bot className="h-5 w-5" /></div>
              <div><p className="text-sm font-bold">Asisten KosGo</p><p className="text-xs text-slate-500">AI pencarian dan bantuan penghuni</p></div>
            </div>
            <button type="button" onClick={() => setOpen(false)} className="grid h-9 w-9 place-items-center rounded-md text-slate-500 hover:bg-slate-100" aria-label="Tutup chat"><X className="h-5 w-5" /></button>
          </header>
          <div className="flex-1 space-y-3 overflow-x-hidden overflow-y-auto bg-slate-50 p-4">
            {messages.map((item, index) => (
              <div
                key={`${item.role}-${index}`}
                className={`max-w-[88%] whitespace-pre-wrap break-words [overflow-wrap:anywhere] rounded-lg px-3 py-2 text-sm leading-6 ${item.role === 'user' ? 'ml-auto bg-emerald-700 text-white' : 'bg-white text-slate-700 shadow-sm border border-slate-200'}`}
              >
                {item.role === 'assistant' ? renderAssistantText(item.text) : item.text}
              </div>
            ))}
            {busy && <div className="w-fit rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-500">Menjawab...</div>}
            <div ref={endRef} />
          </div>
          <form onSubmit={sendMessage} className="flex gap-2 border-t border-slate-200 p-3">
            <input value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Tulis pertanyaan..." className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 text-sm outline-none focus:border-emerald-600" maxLength={2000} />
            <button type="submit" disabled={busy || !message.trim()} className="grid h-10 w-10 place-items-center rounded-md bg-emerald-700 text-white disabled:opacity-50" aria-label="Kirim pesan"><Send className="h-4 w-4" /></button>
          </form>
        </section>
      )}
      <button type="button" onClick={() => setOpen((value) => !value)} className="fixed bottom-5 right-4 z-50 grid h-14 w-14 place-items-center rounded-full bg-emerald-700 text-white shadow-lg hover:bg-emerald-800" aria-label="Buka asisten KosGo"><Bot className="h-6 w-6" /></button>
    </>
  );
}

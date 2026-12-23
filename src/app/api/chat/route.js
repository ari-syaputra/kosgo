import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { processAiMessage } from '@/lib/ai-service';

export async function POST(request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Silakan login untuk menggunakan asisten KosGo.' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const message = String(body?.message || '').trim();
  if (!message || message.length > 2000) {
    return NextResponse.json({ error: 'Pesan tidak boleh kosong dan maksimal 2000 karakter.' }, { status: 400 });
  }

  const history = Array.isArray(body?.history)
    ? body.history
        .filter((item) => item && typeof item.text === 'string')
        .slice(-8)
        .map((item) => ({ role: item.role === 'user' ? 'user' : 'assistant', text: item.text.slice(0, 500) }))
    : [];

  const location = body?.location && Number.isFinite(Number(body.location.latitude)) && Number.isFinite(Number(body.location.longitude))
    ? { latitude: Number(body.location.latitude), longitude: Number(body.location.longitude) }
    : null;

  const result = await processAiMessage({
    message,
    history,
    location,
    sessionUser: session.user,
    channel: 'WEB',
  });
  return NextResponse.json(result);
}

import prisma from '@/lib/prisma';

export function maskPii(value = '') {
  return String(value)
    .replace(/\b(?:\d[ -]?){8,15}\b/g, (match) => {
      const digits = match.replace(/\D/g, '');
      return digits.length > 4 ? `${digits.slice(0, 2)}****${digits.slice(-3)}` : '****';
    })
    .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[email disembunyikan]')
    .replace(/\b\d{16}\b/g, '****************');
}

async function callGemini(prompt) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 900 },
      }),
    }
  );
  if (!response.ok) throw new Error(`Gemini gagal: ${response.status}`);
  const data = await response.json();
  return data?.candidates?.[0]?.content?.parts?.map((part) => part.text || '').join('') || null;
}

async function callGrok(prompt) {
  const key = process.env.GROK_API_KEY;
  if (!key) return null;
  const model = process.env.GROK_MODEL || 'grok-3-mini';
  const response = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'system', content: 'Jawab ringkas dalam bahasa Indonesia.' }, { role: 'user', content: prompt }],
      temperature: 0.2,
      max_tokens: 900,
    }),
  });
  if (!response.ok) throw new Error(`Grok gagal: ${response.status}`);
  const data = await response.json();
  return data?.choices?.[0]?.message?.content || null;
}

async function generateText(prompt) {
  try {
    const gemini = await callGemini(prompt);
    if (gemini) return gemini;
  } catch (error) {
    console.error(error);
  }
  return callGrok(prompt);
}

function detectIntent(message) {
  const text = String(message).toLowerCase().trim();
  if (/^(hai|halo|hello|hi|hey|selamat pagi|selamat siang|selamat sore|selamat malam)[!.\s]*$/.test(text) || /^(halo|hai|hello)\b/.test(text)) return 'greeting';
  if (/rusak|kerusakan|bocor|ac mati|lampu|maintenance|perbaiki/.test(text)) return 'maintenance';
  if (/kontrak|peraturan|denda|deposit|aturan kos/.test(text)) return 'contract';
  if (/tagihan|bayar|tunggak|jatuh tempo|pembayaran/.test(text)) return 'billing';
  if (/biaya|total|harga|kalkulator|fee|scam|rekening|kontak resmi/.test(text)) return 'all_in';
  if (/survei|booking|pesan|cek in|check in/.test(text)) return 'booking';
  return 'search';
}

function distanceKm(from, property) {
  if (!from || property.latitude == null || property.longitude == null) return null;
  const radians = (value) => value * Math.PI / 180;
  const latitudeDelta = radians(property.latitude - from.latitude);
  const longitudeDelta = radians(property.longitude - from.longitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(from.latitude)) * Math.cos(radians(property.latitude)) *
    Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, haversine)));
}

async function searchProperties(message, location, propertyId = null) {
  const text = String(message);
  const hasSpecificPreference = /(jakarta|yogyakarta|jogja|sleman|bantul|bandung|surabaya|malang|dekat|lokasi|area|kota|budget|anggaran|juta|jt|kamar|putra|putri|campur)/i.test(text);
  if (/\b(cari|bantu|mau|rekomendasi|kasih|lihat|tampilkan)\b/i.test(text) && !hasSpecificPreference && /\bkos|kost\b/i.test(text)) {
    return 'Boleh. Saya bantu pilihkan kos yang paling cocok. Anda lebih mengutamakan kota atau area mana, dan kisaran budget sewa per bulan sekitar berapa? Tipe kamar putra, putri, atau campur juga boleh disebutkan.';
  }
  const budgetMatch = text.match(/(\d+(?:[\.,]\d+)?(?:\s*(?:juta|jt|k)))/i);
  let maxPrice = null;
  if (budgetMatch) {
    let value = budgetMatch[1].toLower();
    value = value.replace(/\s/g, '').replace(/\.00/g, '').replace(/[^0-9jkuta]/g, '');
    if (/juta|jt/.test(value)) maxPrice = Number(value.replace(/[^0-9]/g, '')) * 1000000;
  }
  const properties = await prisma.property.findMany({
    where: {
      ...(propertyId ? { id: propertyId } : {}),
      isVerified: true,
      verificationStatus: 'APPROVED',
      ...(maxPrice ? { price: { lte: maxPrice } } : {}),
    },
    include: { rooms: true, images: { take: 3, orderBy: { sortOrder: 'asc' } }, fees: true },
    take: 5,
  });
  const sortedProperties = location
    ? [...properties].sort((first, second) => {
        const firstDistance = distanceKm(location, first) ?? Number.POSITIVE_INFINITY;
        const secondDistance = distanceKm(location, second) ?? Number.POSITIVE_INFINITY;
        return firstDistance - secondDistance;
      })
    : properties;

  const toolData = sortedProperties.map((property) => ({
    id: property.id,
    title: property.title,
    city: property.city,
    address: property.address,
    price: property.price,
    rooms: property.rooms.map((room) => ({ name: room.name, price: room.price, availableRooms: room.availableRooms })),
    fees: property.fees.map((fee) => ({ name: fee.name, amount: fee.amount })),
    distanceKm: location ? Math.round(distanceKm(location, property) * 10) / 10 : null,
    photos: property.images.map((image) => image.url),
  }));
  const prompt = `Anda adalah asisten KosGo yang ramah, natural, dan manusiawi. Jawab seperti percakapan nyata, bukan daftar panjang. Pertanyaan pengguna: "${text}". Lokasi pengguna tersedia sebagai koordinat hanya jika ada pada data; jangan pernah menebak bahwa pengguna berada di kota tertentu. Gunakan hanya data Prisma berikut: ${JSON.stringify(toolData)}. Jika lokasi tidak tersedia pada data, akhiri dengan pertanyaan sederhana: "Boleh tahu kota atau alamat perkiraan Anda sekarang?" Jika lokasi tersedia, urutkan pilihan dari jarak terdekat dan sebut jaraknya secara singkat bila data distanceKm tersedia. Sajikan maksimal 3 pilihan, beri sedikit spasi antar bagian, dan gunakan tautan tunggal dengan format [Lihat kos](/dashboard/pengguna/{id}) tanpa mengulang alamat link mentah. Jangan mengarang ketersediaan atau biaya tambahan.`;
  return generateText(prompt);
}

async function greetingAnswer(message) {
  const text = String(message).toLowerCase();
  if (/selamat pagi|pagi/.test(text)) {
    return 'Selamat pagi! Ada yang bisa saya bantu: mencari kos, menghitung biaya, mengecek kontrak, tagihan, atau melaporkan kerusakan?';
  }
  if (/selamat siang|siang/.test(text)) {
    return 'Selamat siang! Mau saya bantu mencari kos, cek tagihan, kontrak, atau lapor kerusakan?';
  }
  if (/selamat sore|sore/.test(text)) {
    return 'Selamat sore! Mau cari kos, cek biaya, kontrak, tagihan, atau lapor kerusakan?';
  }
  if (/selamat malam|malam/.test(text)) {
    return 'Selamat malam! Ada yang bisa saya bantu, seperti mencari kos, cek kontrak/tagihan, atau melaporkan kerusakan?';
  }
  return 'Halo! Senang bisa menyapa Anda. Mau saya bantu mencari kos, menghitung biaya, mengecek kontrak atau tagihan, atau melaporkan kerusakan?';
}

async function calculateAllIn(message) {
  const properties = await prisma.property.findMany({
    where: { isVerified: true, verificationStatus: 'APPROVED' },
    include: { rooms: true, fees: true },
    take: 10,
  });
  const rows = properties.map((property) => {
    const room = property.rooms.find((item) => item.availableRooms > 0) || property.rooms[0];
    const base = room?.price || property.price || 0;
    const feeTotal = property.fees.filter((fee) => !fee.isOptional).reduce((sum, fee) => sum + fee.amount, 0);
    return { id: property.id, title: property.title, baseMonthly: base, mandatoryFees: feeTotal, totalMonthly: base + feeTotal };
  });
  const prompt = `Anda adalah asisten KosGo yang tenang dan manusiawi. Hitung serta jelaskan total biaya all-in untuk pertanyaan: "${message}". Gunakan data: ${JSON.stringify(rows)}. Soroti biaya sewa, biaya wajib, dan total bulanan dalam bahasa Indonesia yang mudah dipahami. Jika datanya belum cukup, tanyakan kebutuhan biaya yang masih kurang dan jangan mengarang.`;
  return generateText(prompt);
}

function normalizePhone(phone) {
  let digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `62${digits.slice(1)}`;
  if (!digits.startsWith('62') && digits.length >= 9) digits = `62${digits}`;
  return digits;
}

function phoneVariants(phone) {
  const normalized = normalizePhone(phone);
  if (!normalized) return [];
  return [normalized, `+${normalized}`, normalized.startsWith('62') ? `0${normalized.slice(2)}` : normalized];
}

async function getTenantForUser(sessionUser, propertyId = null) {
  if (!sessionUser?.id) return null;
  const normalizedUserPhone = normalizePhone(sessionUser.phone);
  const tenants = await prisma.tenant.findMany({
    where: {
      status: 'ACTIVE',
      ...(propertyId ? { propertyId } : {}),
    },
    include: {
      property: true,
      payments: true,
      contractDocuments: true,
      booking: { include: { user: { select: { id: true, phone: true } } } },
    },
  });

  return tenants.find((tenant) => {
    if (tenant.booking?.userId === sessionUser.id || tenant.booking?.user?.id === sessionUser.id) return true;
    if (!normalizedUserPhone) return false;
    const normalizedTenantPhone = normalizePhone(tenant.phone);
    if (normalizedTenantPhone === normalizedUserPhone) return true;
    const suffix = normalizedUserPhone.slice(-10);
    return normalizedTenantPhone.endsWith(suffix);
  }) || null;
}

async function contractAnswer(message, sessionUser, propertyId = null) {
  const tenant = await getTenantForUser(sessionUser, propertyId);
  if (!tenant) return 'Saya tidak menemukan kontrak aktif yang terhubung dengan akun Anda. Pastikan akun sudah terhubung sebagai penghuni.';
  const documents = await prisma.contractDocument.findMany({
    where: { tenantId: tenant.id, isActive: true, OR: [{ userId: sessionUser.id }, { userId: null }] },
  });
  if (!documents.length) return 'Kontrak aktif belum tersedia untuk penghuni ini. Anda dapat meminta pemilik mengunggah kontrak.';
  const context = documents.map((doc) => `${doc.title}: ${doc.content}`).join('\n\n');
  return generateText(`Anda adalah asisten kos yang ramah dan berhati-hati. Jawab pertanyaan berikut hanya dari konteks kontrak aktif. Gunakan bahasa natural dan singkat, lalu nyatakan dengan jelas jika bagian dokumen tidak mencakup jawabannya. Pertanyaan: ${message}\n\nKonteks kontrak:\n${context}`);
}

async function maintenanceAnswer(message, sessionUser, propertyId = null) {
  const tenant = await getTenantForUser(sessionUser, propertyId);
  if (!tenant) return 'Data penghuni tidak ditemukan. Laporkan kerusakan melalui dashboard penghuni setelah akun Anda terhubung.';
  const ticket = await prisma.maintenanceTicket.create({
    data: {
      tenantId: tenant.id,
      reporterId: sessionUser.id,
      title: String(message).slice(0, 120),
      description: String(message),
      triage: { source: 'AI_CHAT', status: 'needs_human_review' },
    },
  });
  return `Laporan kerusakan sudah dibuat: tiket ${ticket.id}. Kirim satu atau beberapa foto kerusakan melalui WhatsApp ini atau unggah dari dashboard penghuni. Setelah foto diterima, tiket akan dinilai dan pemilik akan diberi notifikasi.`;
}

async function billingAnswer(sessionUser, propertyId = null) {
  if (!sessionUser?.id) return 'Silakan login untuk melihat tagihan.';
  if (sessionUser.role === 'ADMIN_KOS') {
    const payments = await prisma.rentPayment.findMany({
      where: { tenant: { ownerId: sessionUser.id }, status: 'DUE' },
      include: { tenant: { select: { fullName: true, phone: true, property: { select: { title: true } } } } },
      take: 20,
      orderBy: { dueDate: 'asc' },
    });
    if (!payments.length) return 'Tidak ada tagihan jatuh tempo yang belum dibayar.';
    const rows = payments.map((payment) => ({ property: payment.tenant.property.title, dueDate: payment.dueDate.toISOString().slice(0, 10), amount: payment.amount, tenant: maskPii(payment.tenant.fullName) }));
    return `Ringkasan tagihan pemilik: ${JSON.stringify(rows)}. Akses detail di /dashboard/pemilik/penghuni.`;
  }
  const tenant = await getTenantForUser(sessionUser, propertyId);
  if (!tenant) return 'Data tagihan tidak ditemukan untuk kos atau akun Anda.';
  const due = tenant.payments
    .filter((payment) => payment.status === 'DUE')
    .sort((a, b) => a.dueDate - b.dueDate);

  if (!due.length) {
    return `Saat ini belum ada tagihan yang tercatat belum lunas untuk Anda di ${tenant.property.title}.`;
  }

  const lines = due.map((payment) => {
    const dueDate = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(payment.dueDate);
    const amount = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(payment.amount);
    return `• ${tenant.property.title} — periode ${payment.period}: ${amount}, jatuh tempo ${dueDate}, status belum dibayar`;
  });

  return `Ini rincian tagihan Anda:\n${lines.join('\n')}\n\nSilakan lakukan pembayaran sebelum jatuh tempo. Untuk bukti pembayaran, kirim foto bukti transfer melalui WhatsApp ini.`;
}

export async function processAiMessage({ message, history = [], location = null, propertyId = null, sessionUser, channel = 'WEB', audit = true }) {
  const intent = detectIntent(message);
  const conversationContext = history
    .slice(-8)
    .map((item) => `${item.role === 'user' ? 'Pengguna' : 'Asisten'}: ${item.text}`)
    .join('\n');
  const contextualMessage = conversationContext
    ? `Riwayat percakapan singkat:\n${conversationContext}\n\nPesan terbaru pengguna: ${message}`
    : message;
  let response;
  try {
    if (intent === 'greeting') response = await greetingAnswer(contextualMessage);
    else if (intent === 'contract') response = await contractAnswer(contextualMessage, sessionUser, propertyId);
    else if (intent === 'maintenance') response = await maintenanceAnswer(contextualMessage, sessionUser, propertyId);
    else if (intent === 'billing') response = await billingAnswer(sessionUser, propertyId);
    else if (intent === 'all_in') response = await calculateAllIn(contextualMessage);
    else response = await searchProperties(contextualMessage, location, propertyId);
  } catch (error) {
    console.error('AI tool error:', error);
    response = 'Maaf, layanan AI atau data KosGo sedang tidak tersedia. Silakan coba lagi.';
  }

  const safePrompt = maskPii(message);
  const safeResponse = maskPii(response);
  if (audit) {
    await prisma.aiAuditLog.create({
      data: {
        userId: sessionUser?.id || null,
        channel,
        intent,
        prompt: safePrompt,
        response: safeResponse,
        toolCalls: { intent },
      },
    }).catch((error) => console.error('Gagal mencatat audit AI:', error));
  }
  return { intent, response: safeResponse };
}

export async function triageMaintenancePhoto({ tenantId, reporterId, photoUrls, description }) {
  const reporter = await prisma.user.findUnique({ where: { id: reporterId }, select: { phone: true } });
  const reporterVariants = phoneVariants(reporter?.phone);
  const tenant = await prisma.tenant.findFirst({
    where: {
      id: tenantId,
      status: 'ACTIVE',
      OR: [{ booking: { is: { userId: reporterId } } }, ...(reporterVariants.length ? [{ phone: { in: reporterVariants } }] : [])],
    },
  });
  if (!tenant) throw new Error('Penghuni tidak terotorisasi untuk properti ini');

  const ticket = await prisma.maintenanceTicket.create({
    data: {
      tenantId,
      reporterId,
      title: String(description || 'Laporan kerusakan').slice(0, 120),
      description: String(description || ''),
      photoUrls,
      triage: { source: 'GEMINI_VISION', status: 'pending_image_analysis', photoCount: photoUrls.length },
    },
  });
  return ticket;
}

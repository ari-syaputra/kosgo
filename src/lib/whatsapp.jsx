export async function sendWANotification(targetPhone, message) {
  if (!process.env.FONNTE_TOKEN) {
    throw new Error('FONNTE_TOKEN belum dikonfigurasi');
  }
  let target = String(targetPhone || '').replace(/\D/g, '');
  if (target.startsWith('0')) target = `62${target.slice(1)}`;
  if (!target || target.length < 8) throw new Error('Nomor WhatsApp tujuan tidak valid');
  const response = await fetch('https://api.fonnte.com/send', {
    method: 'POST',
    headers: {
      Authorization: process.env.FONNTE_TOKEN,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({ target, message: String(message || '') }),
  });
  const responseText = await response.text();
  let result = null;
  try { result = JSON.parse(responseText); } catch {}
  if (!response.ok || result?.status === false) {
    throw new Error(`Fonnte gagal mengirim pesan: ${response.status} ${responseText}`);
  }
  return result || { ok: true };
}
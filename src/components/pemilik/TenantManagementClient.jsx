'use client';

import { useEffect, useState } from 'react';
import {
  CalendarDays,
  Check,
  CirclePlus,
  MessageCircle,
  UsersRound,
  Wallet,
} from 'lucide-react';

function formatCurrency(value) {
  return `Rp ${Number(value || 0).toLocaleString('id-ID')}`;
}

function formatDate(value) {
  return new Date(value).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function getWhatsAppLink(phone, tenantName, propertyName, payment) {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  const number = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const message = `Halo ${tenantName}, mengingatkan pembayaran kos ${propertyName} periode ${payment.period} sebesar ${formatCurrency(payment.amount)}, jatuh tempo ${formatDate(payment.dueDate)}. Jika sudah membayar, abaikan pesan ini. Terima kasih.`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

async function fetchOwnerTenants() {
  const response = await fetch('/api/owner/tenants', { cache: 'no-store' });
  const result = await readJsonResponse(response, 'Data penghuni gagal dimuat.');
  return result.tenants || [];
}

async function readJsonResponse(response, fallbackMessage) {
  const text = await response.text();
  let result;

  try {
    result = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Server mengembalikan respons tidak valid (HTTP ${response.status}).`);
  }

  if (!response.ok) {
    throw new Error(result.error || fallbackMessage);
  }

  return result;
}

export default function TenantManagementClient({ properties }) {
  const [tenants, setTenants] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('tenants');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    propertyId: properties[0]?.id || '',
    roomName: '',
    monthlyRent: '',
    moveInDate: new Date().toISOString().slice(0, 10),
    paymentDueDay: '1',
  });

  const loadTenants = async () => {
    setIsLoading(true);
    try {
      setTenants(await fetchOwnerTenants());
    } catch (loadError) {
      setError(loadError.message || 'Data penghuni gagal dimuat.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchOwnerTenants()
      .then((items) => {
        if (active) setTenants(items);
      })
      .catch((loadError) => {
        if (active) setError(loadError.message || 'Data penghuni gagal dimuat.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setIsSaving(true);
    try {
      const response = await fetch('/api/owner/tenants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, monthlyRent: Number(form.monthlyRent), paymentDueDay: Number(form.paymentDueDay) }),
      });
      await readJsonResponse(response, 'Penghuni gagal disimpan.');
      setForm((current) => ({ ...current, fullName: '', phone: '', email: '', roomName: '', monthlyRent: '' }));
      setIsFormOpen(false);
      setNotice('Data penghuni dan 12 jadwal tagihan berhasil dibuat.');
      await loadTenants();
    } catch (saveError) {
      setError(saveError.message || 'Penghuni gagal disimpan.');
    } finally {
      setIsSaving(false);
    }
  };

  const markAsPaid = async (paymentId) => {
    setError('');
    setNotice('');
    try {
      const response = await fetch(`/api/owner/payments/${paymentId}`, { method: 'PATCH' });
      await readJsonResponse(response, 'Pembayaran gagal diperbarui.');
      setNotice('Pembayaran berhasil dicatat lunas.');
      await loadTenants();
    } catch (paymentError) {
      setError(paymentError.message || 'Pembayaran gagal diperbarui.');
    }
  };

  const activeTenants = tenants.filter((tenant) => tenant.status === 'ACTIVE');
  const paymentRows = tenants
    .flatMap((tenant) => tenant.payments.map((payment) => ({ tenant, payment })))
    .sort((left, right) => new Date(left.payment.dueDate) - new Date(right.payment.dueDate));
  const outstandingCount = paymentRows.filter(({ payment }) => payment.status === 'DUE').length;

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase text-emerald-800">Operasional kos</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Penghuni &amp; tagihan</h1>
          <p className="mt-1 text-sm text-slate-600">Penghuni dari booking yang diterima tercatat otomatis; pantau pembayaran dan kirim pengingat WhatsApp.</p>
        </div>
        <button
          type="button"
          onClick={() => setIsFormOpen((open) => !open)}
          disabled={properties.length === 0}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <CirclePlus className="h-4 w-4" />
          Tambah penghuni
        </button>
      </header>

      {(error || notice) && (
        <p role={error ? 'alert' : 'status'} className={`rounded-lg border px-4 py-3 text-sm ${error ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}>
          {error || notice}
        </p>
      )}

      {isFormOpen && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:p-3">
          <div className="mb-5">
            <h2 className="text-base font-bold text-slate-950">Data penghuni baru</h2>
            <p className="mt-1 text-xs text-slate-500">Jadwal tagihan bulanan akan dibuat untuk 12 periode ke depan.</p>
          </div>
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm font-semibold text-slate-700">
              Nama lengkap
              <input required minLength={2} maxLength={191} value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              WhatsApp
              <input required type="tel" inputMode="tel" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="08xx atau +62" className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Properti
              <select required value={form.propertyId} onChange={(event) => setForm({ ...form, propertyId: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100">
                {properties.map((property) => <option key={property.id} value={property.id}>{property.title}</option>)}
              </select>
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Kamar / unit
              <input maxLength={100} value={form.roomName} onChange={(event) => setForm({ ...form, roomName: event.target.value })} placeholder="Contoh: A-03" className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Sewa per bulan (Rp)
              <input required type="number" min="1" step="1000" value={form.monthlyRent} onChange={(event) => setForm({ ...form, monthlyRent: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Tanggal mulai tinggal
              <input required type="date" value={form.moveInDate} onChange={(event) => setForm({ ...form, moveInDate: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Jatuh tempo tiap bulan
              <input required type="number" min="1" max="28" value={form.paymentDueDay} onChange={(event) => setForm({ ...form, paymentDueDay: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
            </label>
            <label className="text-sm font-semibold text-slate-700">
              Email (opsional)
              <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-normal outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100" />
            </label>
            <div className="flex items-end gap-2 sm:col-span-2 lg:col-span-3">
              <button type="button" onClick={() => setIsFormOpen(false)} className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Batal</button>
              <button type="submit" disabled={isSaving} className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-50">{isSaving ? 'Menyimpan...' : 'Simpan penghuni'}</button>
            </div>
          </form>
        </section>
      )}

      <div className="flex gap-1 border-b border-slate-200" role="tablist" aria-label="Data penghuni dan tagihan">
        <button type="button" role="tab" aria-selected={activeTab === 'tenants'} onClick={() => setActiveTab('tenants')} className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${activeTab === 'tenants' ? 'border-emerald-700 text-emerald-800' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
          <UsersRound className="h-4 w-4" /> Penghuni ({activeTenants.length})
        </button>
        <button type="button" role="tab" aria-selected={activeTab === 'payments'} onClick={() => setActiveTab('payments')} className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold ${activeTab === 'payments' ? 'border-emerald-700 text-emerald-800' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
          <Wallet className="h-4 w-4" /> Tagihan ({outstandingCount} belum lunas)
        </button>
      </div>

      {isLoading ? (
        <p className="py-10 text-center text-sm text-slate-500">Memuat data penghuni...</p>
      ) : activeTab === 'tenants' ? (
        <section className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm">
          {activeTenants.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <UsersRound className="mx-auto h-8 w-8 text-slate-300" />
              <h2 className="mt-3 text-sm font-bold text-slate-900">Belum ada penghuni aktif</h2>
              <p className="mt-1 text-xs text-slate-500">Tambahkan penghuni untuk mulai mengelola jadwal pembayaran.</p>
            </div>
          ) : activeTenants.map((tenant) => {
            const nextPayment = tenant.payments.find((payment) => payment.status === 'DUE');
            return (
              <article key={tenant.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-950">{tenant.fullName}</p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">{tenant.property.title}{tenant.roomName ? ` · ${tenant.roomName}` : ''} · {tenant.phone}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-700">{formatCurrency(tenant.monthlyRent)} / bulan</p>
                  {nextPayment && <p className="mt-0.5 text-xs text-slate-500">Tagihan berikutnya {formatDate(nextPayment.dueDate)}</p>}
                </div>
                {nextPayment && (
                  <a href={getWhatsAppLink(tenant.phone, tenant.fullName, tenant.property.title, nextPayment)} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50">
                    <MessageCircle className="h-4 w-4" /> Ingatkan
                  </a>
                )}
              </article>
            );
          })}
        </section>
      ) : (
        <section className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-sm">
          {paymentRows.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <Check className="mx-auto h-8 w-8 text-emerald-600" />
              <h2 className="mt-3 text-sm font-bold text-slate-900">Belum ada riwayat tagihan</h2>
              <p className="mt-1 text-xs text-slate-500">Tagihan dibuat saat booking diterima atau penghuni ditambahkan.</p>
            </div>
          ) : paymentRows.map(({ tenant, payment }) => {
            const isDue = payment.status === 'DUE';
            const isOverdue = isDue && new Date(payment.dueDate) < new Date(new Date().toDateString());
            return (
              <article key={payment.id} className="grid gap-3 px-5 py-4 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-slate-950">{tenant.fullName}</p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">{tenant.property.title} · Periode {payment.period}</p>
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">{formatCurrency(payment.amount)}</p>
                  <p className={`mt-0.5 inline-flex items-center gap-1 text-xs font-semibold ${payment.status === 'PAID' ? 'text-emerald-700' : isOverdue ? 'text-rose-700' : 'text-amber-700'}`}>
                    {payment.status === 'PAID' ? <Check className="h-3.5 w-3.5" /> : <CalendarDays className="h-3.5 w-3.5" />}
                    {payment.status === 'PAID' ? `Lunas${payment.paidAt ? ` pada ${formatDate(payment.paidAt)}` : ''}` : `${isOverdue ? 'Terlambat' : 'Jatuh tempo'} ${formatDate(payment.dueDate)}`}
                  </p>
                </div>
                {isDue ? (
                  <div className="flex flex-wrap gap-2">
                    {tenant.phone && <a href={getWhatsAppLink(tenant.phone, tenant.fullName, tenant.property.title, payment)} target="_blank" rel="noreferrer" className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50"><MessageCircle className="h-4 w-4" /> WhatsApp</a>}
                    <button type="button" onClick={() => markAsPaid(payment.id)} className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800"><Check className="h-4 w-4" /> Tandai lunas</button>
                  </div>
                ) : <span className="text-xs font-semibold text-emerald-700">Status lunas</span>}
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
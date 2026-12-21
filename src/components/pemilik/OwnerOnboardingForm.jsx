'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { Building2, Wallet, DoorOpen } from 'lucide-react';
import PropertyLocationPicker from '@/components/map/PropertyLocationPicker';

const INITIAL_FORM = {
  name: '',
  type: 'CAMPUR',
  address: '',
  city: '',
  price: '',
  availableRooms: '1',
  description: '',
  mapsLink: '',
  latitude: null,
  longitude: null,
};

const inputClassName =
  'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10';

export default function OwnerOnboardingForm() {
  const router = useRouter();
  const { update } = useSession();
  const [form, setForm] = useState(INITIAL_FORM);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setIsSaving(true);

    try {
      const response = await fetch('/api/owner/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          availableRooms: Number(form.availableRooms),
        }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Kost gagal didaftarkan.');
      }

      await update({});
      router.replace('/dashboard/pemilik');
    } catch (submitError) {
      setError(submitError.message || 'Kost gagal didaftarkan. Silakan coba lagi.');
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-slate-700">Nama kost</span>
        <span className="relative block">
          <Building2 className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            name="name"
            value={form.name}
            onChange={updateForm}
            required
            maxLength={120}
            placeholder="Contoh: Kost Melati"
            className={`${inputClassName} pl-10`}
          />
        </span>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">Jenis kost</span>
          <select name="type" value={form.type} onChange={updateForm} className={inputClassName}>
            <option value="PUTRA">Kost putra</option>
            <option value="PUTRI">Kost putri</option>
            <option value="CAMPUR">Kost campur</option>
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">Kota</span>
          <input
            name="city"
            value={form.city}
            onChange={updateForm}
            required
            maxLength={100}
            placeholder="Contoh: Yogyakarta"
            className={inputClassName}
          />
        </label>
      </div>

      <PropertyLocationPicker
        value={form}
        onChange={(location) => setForm((current) => ({ ...current, ...location }))}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">Harga mulai per bulan</span>
          <span className="relative block">
            <Wallet className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              name="price"
              type="number"
              min="0"
              step="1000"
              value={form.price}
              onChange={updateForm}
              required
              placeholder="Contoh: 850000"
              className={`${inputClassName} pl-10`}
            />
          </span>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">Kamar tersedia</span>
          <span className="relative block">
            <DoorOpen className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              name="availableRooms"
              type="number"
              min="0"
              step="1"
              value={form.availableRooms}
              onChange={updateForm}
              required
              className={`${inputClassName} pl-10`}
            />
          </span>
        </label>
      </div>

      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-slate-700">Deskripsi singkat (opsional)</span>
        <textarea
          name="description"
          value={form.description}
          onChange={updateForm}
          rows={3}
          maxLength={3000}
          placeholder="Ceritakan fasilitas atau keunggulan kost Anda"
          className={`${inputClassName} resize-y`}
        />
      </label>

      <p className="rounded-xl bg-emerald-50 px-4 py-3 text-xs leading-relaxed text-emerald-800">
        Data ini membuat properti awal Anda di dashboard. Foto kamar dan detail lainnya bisa dilengkapi setelah masuk.
      </p>

      <button
        type="submit"
        disabled={isSaving}
        className="w-full rounded-xl bg-emerald-600 px-4 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSaving ? 'Mendaftarkan kost...' : 'Daftarkan kost & buka dashboard'}
      </button>
    </form>
  );
}

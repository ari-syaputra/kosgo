'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import ImageUploader from '@/components/upload/ImageUploader';
import SuccessNotificationCard from '@/components/SuccessNotificationCard';
import PropertyLocationPicker from '@/components/map/PropertyLocationPicker';

const PROPERTY_TYPES = [
  ['PUTRA', 'Kos Putra'],
  ['PUTRI', 'Kos Putri'],
  ['CAMPUR', 'Kos Campur'],
  ['APARTEMEN', 'Apartemen'],
];

const PROPERTY_FACILITIES = [
  'Parkir motor',
  'Parkir mobil',
  'Dapur bersama',
  'Ruang tamu',
  'CCTV',
  'Laundry',
];

const ROOM_FACILITIES = [
  'AC',
  'WiFi',
  'Kamar mandi dalam',
  'Kasur',
  'Lemari',
  'Meja belajar',
];

const EMPTY_ROOM = {
  roomNumber: '',
  price: '',
  capacity: '1',
  availableCount: '1',
  facilities: [],
  images: [],
};

function getInitialRooms(property) {
  if (!property?.rooms?.length) return [{ ...EMPTY_ROOM }];
  return property.rooms.map((room) => ({
    id: room.id,
    roomNumber: room.roomNumber,
    price: String(room.price),
    capacity: String(room.capacity),
    availableCount: String(room.availableCount),
    facilities: Array.isArray(room.facilities) ? room.facilities : [],
    images: room.images
      ?.filter((image) => image.cloudinaryPublicId)
      .map((image) => ({ url: image.url, publicId: image.cloudinaryPublicId })) || [],
  }));
}

function TextField({ label, className = '', ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</span>
      <input
        {...props}
        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#00a79d] focus:ring-2 focus:ring-[#00a79d]/15"
      />
    </label>
  );
}

export default function PropertyForm({ initialProperty = null }) {
  const router = useRouter();
  const [form, setForm] = useState({
    title: initialProperty?.title || '',
    type: initialProperty?.type || 'CAMPUR',
    contactName: initialProperty?.contactName || '',
    contactPhone: initialProperty?.contactPhone || '',
    city: initialProperty?.city || '',
    address: initialProperty?.address || '',
    description: initialProperty?.description || '',
    facilities: Array.isArray(initialProperty?.facilities)
      ? initialProperty.facilities
      : initialProperty?.facilities
        ? initialProperty.facilities.split(',').map((item) => item.trim()).filter(Boolean)
        : [],
    latitude: initialProperty?.latitude ?? null,
    longitude: initialProperty?.longitude ?? null,
    mapsLink: initialProperty?.mapsLink || '',
  });
  const [rooms, setRooms] = useState(() => getInitialRooms(initialProperty));
  const [images, setImages] = useState(
    () =>
      initialProperty?.images
        ?.filter((image) => image.cloudinaryPublicId)
        .map((image) => ({ url: image.url, publicId: image.cloudinaryPublicId })) || []
  );
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [successToast, setSuccessToast] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!successToast) return;
    const redirectTimer = setTimeout(() => {
      router.push('/dashboard/pemilik');
      router.refresh();
    }, 1000);
    return () => clearTimeout(redirectTimer);
  }, [successToast, router]);

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const updateRoom = (index, key, value) => {
    setRooms((current) =>
      current.map((room, roomIndex) =>
        roomIndex === index
          ? { ...room, [key]: typeof value === 'function' ? value(room[key]) : value }
          : room
      )
    );
  };

  const togglePropertyFacility = (facility) => {
    setForm((current) => ({
      ...current,
      facilities: current.facilities.includes(facility)
        ? current.facilities.filter((item) => item !== facility)
        : [...current.facilities, facility],
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSuccessToast(null);
    setIsSaving(true);

    try {
      const response = await fetch(
        initialProperty ? `/api/properties/${initialProperty.id}` : '/api/properties',
        {
          method: initialProperty ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...form, images, rooms }),
        }
      );
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Data kos gagal disimpan.');
      }

      setSuccessToast({
        title: initialProperty ? 'Perubahan tersimpan' : 'Data kos berhasil ditambahkan',
        message: initialProperty
          ? 'Detail properti kos telah diperbarui. Mengalihkan ke dashboard...'
          : 'Properti baru berhasil disimpan dan tampil di daftar kos. Mengalihkan ke dashboard...',
      });
    } catch (submitError) {
      setError(submitError.message || 'Data kos gagal disimpan. Silakan coba lagi.');
      setIsSaving(false);
    }
  };

  return (
    <>
      <SuccessNotificationCard
        open={Boolean(successToast)}
        title={successToast?.title || 'Berhasil'}
        message={successToast?.message || ''}
        durationMs={1000}
        position="top-right"
        onClose={() => setSuccessToast(null)}
      />

      <form onSubmit={handleSubmit} className="w-full space-y-7">
        {error && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Informasi kos</h2>
            <p className="mt-1 text-sm text-slate-500">Masukkan informasi utama properti Anda.</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <TextField
              label="Nama kos"
              name="title"
              value={form.title}
              onChange={updateForm}
              required
              maxLength={100}
              placeholder="Contoh: Kos Melati Residence"
            />
            <label className="block">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Tipe kos</span>
              <select
                name="type"
                value={form.type}
                onChange={updateForm}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm outline-none focus:border-[#00a79d] focus:ring-2 focus:ring-[#00a79d]/15"
              >
                {PROPERTY_TYPES.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <TextField
              label="Nama pengelola / pemilik"
              name="contactName"
              value={form.contactName}
              onChange={updateForm}
              required
              maxLength={191}
              placeholder="Nama yang dapat dihubungi"
            />
            <TextField
              label="Nomor HP / WhatsApp"
              name="contactPhone"
              type="tel"
              value={form.contactPhone}
              onChange={updateForm}
              required
              maxLength={32}
              placeholder="Contoh: 081234567890"
            />
            <div className="sm:col-span-2 lg:col-span-3">
              <PropertyLocationPicker
                value={form}
                onChange={(location) => setForm((current) => ({ ...current, ...location }))}
              />
              {form.city && (
                <p className="mt-1.5 text-xs text-slate-500">Kota/kabupaten: {form.city}</p>
              )}
            </div>
            <label className="block sm:col-span-2 lg:col-span-3">
              <span className="mb-1.5 block text-sm font-semibold text-slate-700">Deskripsi</span>
              <textarea
                name="description"
                value={form.description}
                onChange={updateForm}
                required
                maxLength={5000}
                rows={5}
                placeholder="Ceritakan suasana, aturan, dan keunggulan kos Anda."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-3 text-sm outline-none focus:border-[#00a79d] focus:ring-2 focus:ring-[#00a79d]/15"
              />
            </label>
          </div>

          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-slate-700">Fasilitas umum</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {PROPERTY_FACILITIES.map((facility) => (
                <label key={facility} className="flex items-center gap-2 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={form.facilities.includes(facility)}
                    onChange={() => togglePropertyFacility(facility)}
                    className="h-4 w-4 rounded border-slate-300 accent-[#00a79d]"
                  />
                  {facility}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <div className="mb-3">
              <h3 className="text-sm font-semibold text-slate-700">Foto kos</h3>
              <p className="mt-1 text-xs text-slate-500">Tambahkan minimal satu foto. Maksimal enam foto.</p>
            </div>
            {initialProperty?.images?.some((image) => !image.cloudinaryPublicId) && (
              <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Beberapa foto lama perlu diunggah ulang sebelum menyimpan perubahan.
              </p>
            )}
            <ImageUploader
              images={images}
              onImagesChange={setImages}
              onUploadingChange={setIsUploading}
              disabled={isSaving}
            />
          </div>
        </section>

        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Tipe kamar</h2>
              <p className="mt-1 text-sm text-slate-500">Atur harga, kapasitas, stok, dan fasilitas tiap tipe.</p>
            </div>
            <button
              type="button"
              onClick={() => setRooms((current) => [...current, { ...EMPTY_ROOM }])}
              disabled={rooms.length >= 20}
              className="inline-flex items-center gap-2 rounded-xl border border-[#00a79d] px-3 py-2 text-sm font-semibold text-[#008e85] transition hover:bg-emerald-50 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" /> Tambah tipe
            </button>
          </div>

          <div className="space-y-5">
            {rooms.map((room, index) => (
              <fieldset key={room.id || index} className="rounded-xl border border-slate-200 p-4 sm:p-5">
                <div className="mb-4 flex items-center justify-between">
                  <legend className="font-semibold text-slate-800">Tipe kamar {index + 1}</legend>
                  <button
                    type="button"
                    onClick={() => setRooms((current) => current.filter((_, i) => i !== index))}
                    disabled={rooms.length <= 1}
                    aria-label={`Hapus tipe kamar ${index + 1}`}
                    className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  <TextField
                    label="Nama / nomor kamar"
                    value={room.roomNumber}
                    onChange={(event) => updateRoom(index, 'roomNumber', event.target.value)}
                    required
                    maxLength={191}
                    placeholder="Standard A"
                  />
                  <TextField
                    label="Harga per bulan (Rp)"
                    type="number"
                    value={room.price}
                    onChange={(event) => updateRoom(index, 'price', event.target.value)}
                    required
                    min="1"
                    step="0.01"
                    placeholder="1500000"
                  />
                  <TextField
                    label="Kapasitas (orang)"
                    type="number"
                    value={room.capacity}
                    onChange={(event) => updateRoom(index, 'capacity', event.target.value)}
                    required
                    min="1"
                    max="20"
                    step="1"
                  />
                  <TextField
                    label="Stok kamar tersedia"
                    type="number"
                    value={room.availableCount}
                    onChange={(event) => updateRoom(index, 'availableCount', event.target.value)}
                    required
                    min="0"
                    max="500"
                    step="1"
                  />
                </div>
                <div className="mt-4">
                  <p className="mb-2 text-sm font-semibold text-slate-700">Fasilitas kamar</p>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    {ROOM_FACILITIES.map((facility) => (
                      <label key={facility} className="flex items-center gap-2 text-sm text-slate-600">
                        <input
                          type="checkbox"
                          checked={room.facilities.includes(facility)}
                          onChange={() =>
                            setRooms((current) =>
                              current.map((currentRoom, roomIndex) => {
                                if (roomIndex !== index) return currentRoom;
                                const facilities = currentRoom.facilities.includes(facility)
                                  ? currentRoom.facilities.filter((item) => item !== facility)
                                  : [...currentRoom.facilities, facility];
                                return { ...currentRoom, facilities };
                              })
                            )
                          }
                          className="h-4 w-4 rounded border-slate-300 accent-[#00a79d]"
                        />
                        {facility}
                      </label>
                    ))}
                  </div>
                </div>
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <p className="mb-2 text-sm font-semibold text-slate-700">Foto tipe kamar</p>
                  <p className="mb-3 text-xs text-slate-500">Tambahkan beberapa foto interior untuk tipe kamar ini.</p>
                  <ImageUploader
                    images={room.images || []}
                    onImagesChange={(nextImages) => updateRoom(index, 'images', nextImages)}
                    onUploadingChange={setIsUploading}
                    disabled={isSaving}
                  />
                </div>
              </fieldset>
            ))}
          </div>
        </section>

        <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
          <button
            type="button"
            onClick={() => router.push('/dashboard/pemilik')}
            className="rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isSaving || isUploading}
            className="rounded-xl bg-[#00a79d] px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#008e85] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSaving ? 'Menyimpan...' : initialProperty ? 'Simpan perubahan' : 'Simpan data kos'}
          </button>
        </div>
      </form>
    </>
  );
}
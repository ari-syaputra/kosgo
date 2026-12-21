'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Fragment, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BedDouble, ChevronDown, ChevronUp, MapPin, Pencil, Plus, Rocket, Trash2, Users, X } from 'lucide-react';

const STATUS_LABELS = {
  PENDING: 'Menunggu verifikasi',
  APPROVED: 'Terverifikasi',
  REJECTED: 'Perlu diperbaiki',
};

const TYPE_LABELS = {
  PUTRA: 'Kos Putra',
  PUTRI: 'Kos Putri',
  CAMPUR: 'Kos Campur',
  APARTEMEN: 'Apartemen',
};

const currencyFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

export default function PropertyList({ properties }) {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState('');
  const [publishingId, setPublishingId] = useState('');
  const [expandedPropertyId, setExpandedPropertyId] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [error, setError] = useState('');

  const publishProperty = async (property) => {
    setPublishingId(property.id);
    setError('');
    try {
      const response = await fetch(`/api/properties/${property.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'publish' }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Kos gagal diluncurkan.');
      router.refresh();
    } catch (publishError) {
      setError(publishError.message || 'Kos gagal diluncurkan. Silakan coba lagi.');
    } finally {
      setPublishingId('');
    }
  };

  const deleteProperty = async (property) => {
    setDeletingId(property.id);
    setError('');
    try {
      const response = await fetch(`/api/properties/${property.id}`, { method: 'DELETE' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Kos gagal dihapus.');
      setPendingDelete(null);
      router.refresh();
    } catch (deleteError) {
      setError(deleteError.message || 'Kos gagal dihapus. Silakan coba lagi.');
    } finally {
      setDeletingId('');
    }
  };

  if (properties.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <h2 className="text-lg font-bold text-slate-900">Belum ada properti kos</h2>
        <p className="mt-2 text-sm text-slate-500">Tambahkan properti pertama Anda untuk mulai mengelolanya.</p>
        <Link
          href="/dashboard/pemilik/tambah-kos"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
        >
          <Plus className="h-4 w-4" /> Tambah kos
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-205 border-collapse text-left">
          <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Properti</th>
              <th className="px-4 py-3">Tipe / kamar</th>
              <th className="px-4 py-3">Harga mulai</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {properties.map((property) => (
              <Fragment key={property.id}>
              <tr className="align-middle hover:bg-emerald-50/30">
                <td className="px-4 py-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <Image
                      src={property.images?.[0]?.url || '/images/kos1.png'}
                      alt={`Foto ${property.title}`}
                      width={64}
                      height={52}
                      sizes="64px"
                      className="h-13 w-16 shrink-0 rounded-md object-cover"
                    />
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setExpandedPropertyId((current) => current === property.id ? '' : property.id)}
                        aria-expanded={expandedPropertyId === property.id}
                        className="flex max-w-full items-center gap-1.5 text-left text-sm font-bold text-slate-900 hover:text-emerald-700"
                      >
                        <span className="max-w-64 truncate">{property.title}</span>
                        {expandedPropertyId === property.id
                          ? <ChevronUp className="h-4 w-4 shrink-0" />
                          : <ChevronDown className="h-4 w-4 shrink-0" />}
                      </button>
                      <p className="mt-1 flex max-w-80 items-start gap-1.5 text-xs text-slate-500">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                        <span className="line-clamp-2">{property.address}, {property.city || ''}</span>
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-sm text-slate-700">
                  <p className="font-medium">{TYPE_LABELS[property.type] || property.type}</p>
                  <p className="mt-1 text-xs text-slate-500">{property.roomCount} tipe kamar</p>
                </td>
                <td className="px-4 py-3 text-sm font-semibold text-slate-800">
                  {property.startingPrice !== null ? `${currencyFormatter.format(property.startingPrice)}/bln` : 'Belum diatur'}
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                    property.verificationStatus === 'APPROVED'
                      ? 'bg-emerald-50 text-emerald-700'
                      : property.verificationStatus === 'REJECTED'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-amber-50 text-amber-700'
                  }`}>
                    {STATUS_LABELS[property.verificationStatus] || property.verificationStatus}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-2">
                    {property.verificationStatus === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() => publishProperty(property)}
                        disabled={Boolean(publishingId) || Boolean(deletingId)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Rocket className="h-3.5 w-3.5" />
                        {publishingId === property.id ? 'Meluncurkan...' : 'Luncurkan'}
                      </button>
                    )}
                    <Link
                      href={`/dashboard/pemilik/${property.id}/edit`}
                      aria-label={`Edit ${property.title}`}
                      title="Edit properti"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
                    >
                      <Pencil className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(property)}
                      disabled={Boolean(deletingId)}
                      aria-label={`Hapus ${property.title}`}
                      title="Hapus properti"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
              {expandedPropertyId === property.id && (
                <tr>
                  <td colSpan={5} className="bg-slate-50/80 px-4 py-5 sm:px-6">
                    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
                      <div className="space-y-3">
                        <div>
                          <p className="text-xs font-bold uppercase text-slate-500">Detail properti</p>
                          <p className="mt-1 text-sm font-semibold text-slate-900">{property.address}{property.city ? `, ${property.city}` : ''}</p>
                        </div>
                        {property.description && (
                          <p className="whitespace-pre-line text-sm text-slate-600">{property.description}</p>
                        )}
                        <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                          <span className="rounded-md bg-white px-2.5 py-1.5 ring-1 ring-slate-200">{property.rooms.length} tipe kamar</span>
                          <span className="rounded-md bg-white px-2.5 py-1.5 ring-1 ring-slate-200">
                            {property.rooms.reduce((total, room) => total + Number(room.availableRooms || 0), 0)} kamar tersedia
                          </span>
                          {property.contactPhone && (
                            <span className="rounded-md bg-white px-2.5 py-1.5 ring-1 ring-slate-200">{property.contactPhone}</span>
                          )}
                        </div>
                      </div>
                      <div className="space-y-3">
                        <p className="text-xs font-bold uppercase text-slate-500">Tipe kamar</p>
                        {property.rooms.length ? (
                          <div className="grid gap-3 sm:grid-cols-2">
                            {property.rooms.map((room) => (
                              <div key={room.id} className="flex gap-3 rounded-lg border border-slate-200 bg-white p-3">
                                <Image
                                  src={room.images?.[0]?.url || '/images/kos1.png'}
                                  alt={`Foto ${room.name}`}
                                  width={88}
                                  height={72}
                                  sizes="88px"
                                  className="h-18 w-22 shrink-0 rounded-md object-cover"
                                />
                                <div className="min-w-0 space-y-1">
                                  <p className="truncate text-sm font-bold text-slate-900">{room.name}</p>
                                  <p className="text-xs font-semibold text-emerald-700">{currencyFormatter.format(room.price)}/bln</p>
                                  <p className="flex items-center gap-1 text-xs text-slate-500">
                                    <Users className="h-3.5 w-3.5" /> {room.capacity} orang · {room.availableRooms} tersedia
                                  </p>
                                  {Array.isArray(room.facilities) && room.facilities.length > 0 && (
                                    <p className="flex items-center gap-1 truncate text-xs text-slate-500">
                                      <BedDouble className="h-3.5 w-3.5 shrink-0" /> {room.facilities.join(', ')}
                                    </p>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500">Belum ada tipe kamar.</p>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[2px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-property-title"
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-700">
                  <Trash2 className="h-5 w-5" />
                </span>
                <div>
                  <h2 id="delete-property-title" className="text-base font-bold text-slate-900">Hapus properti?</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Properti <strong>{pendingDelete.title}</strong> akan dihapus. Tindakan ini tidak dapat dibatalkan.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={Boolean(deletingId)}
                aria-label="Tutup konfirmasi"
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                disabled={Boolean(deletingId)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => deleteProperty(pendingDelete)}
                disabled={Boolean(deletingId)}
                className="rounded-lg bg-rose-700 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deletingId === pendingDelete.id ? 'Menghapus...' : 'Ya, hapus properti'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

# KosGo

KosGo adalah aplikasi pencarian dan pengelolaan kost berbasis Next.js App Router, Prisma, dan MySQL.

## Struktur sumber

- `src/app/` berisi halaman, layout, dan route handler API yang mengikuti struktur route Next.js.
- `src/components/` berisi komponen UI yang dikelompokkan berdasarkan domain seperti `auth/`, `landing/`, `pemilik/`, `pencari/`, dan `map/`.
- `src/lib/` berisi integrasi bersama seperti autentikasi dan Prisma.
- `src/data/` berisi data statis untuk UI.
- `prisma/` berisi skema data dan migrasi.

## Alur akun

- Registrasi di `/register` selalu membuat akun Pencari Kost (`PENGGUNA_UMUM`).
- Setelah login, pengguna tiba di beranda. Menu akun menyediakan `Daftarkan Kost`.
- Pengguna yang belum mendaftarkan kost mengisi `/daftar-kost`; server menyimpan profil pemilik dan kost pertama dalam satu transaksi, lalu memperbarui role akun menjadi `ADMIN_KOS`.
- Kost baru menunggu verifikasi dan pemilik diarahkan ke dashboard pengelolaan.

## Getting Started

### Setup lokal (MySQL)

1. Buat database MySQL kosong, misalnya `db_kosgo`.
2. Pastikan `.env.local` berisi `DATABASE_URL` untuk database lokal, serta nilai lokal untuk layanan yang digunakan aplikasi. Jangan commit file environment.
3. Install dependency dan siapkan Prisma Client:

	```bash
	npm ci
	npx prisma generate
	```

4. Untuk database lokal yang masih kosong, buat tabel dari skema aktif:

	```bash
	npx prisma db push
	```

	Jangan jalankan perintah ini pada database yang berisi data tanpa backup dan pemeriksaan perubahan terlebih dahulu.

5. Isi data contoh untuk mencoba alur pencari dan admin kos:

	```bash
	npm run db:seed
	```

	Akun pencari: `pencari.demo@kosgo.local` / `KosGo2026Demo!`
	Akun admin kos: `pemilik.demo@kosgo.local` / `KosGo2026Demo!`

	Seeder hanya untuk development, aman dijalankan ulang, dan dapat dikustomisasi dengan `KOSGO_DEMO_SEEKER_EMAIL`, `KOSGO_DEMO_OWNER_EMAIL`, `KOSGO_DEMO_PASSWORD`, serta `KOSGO_DEMO_OWNER_PHONE`.

6. Jalankan aplikasi:

	```bash
	npm run dev
	```

Riwayat migrasi di `prisma/migrations` belum selaras dengan `prisma/schema.prisma` dan migrasi terakhir menghapus beberapa tabel/kolom. Karena itu, `prisma migrate dev` atau `prisma migrate deploy` belum aman digunakan sampai riwayat migrasi direkonsiliasi.

### Development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

The home page is implemented in `src/app/page.jsx`.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

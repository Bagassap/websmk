# Website SMK Ma'arif NU 01 Limpung

Aplikasi **Next.js 16 + TypeScript** yang berjalan sepenuhnya di **Cloudflare**:

| Bagian | Layanan Cloudflare |
|---|---|
| Website dan panel admin | Workers (lewat adapter OpenNext) |
| Database (berita, halaman, guru, pengaturan, akun admin) | D1 |
| Foto unggahan dan gambar pratinjau share | R2 |
| Domain smklimpung.id, HTTPS | DNS Cloudflare |

Tidak ada server sendiri, jadi website tetap hidup walaupun listrik di sekolah padam.

## Struktur

- `app/(site)/`: tampilan publik (beranda, berita, galeri, halaman).
- `app/admin/`: panel admin. Penyimpanan data ada di `app/admin/actions.ts`.
- `components/`: komponen React. Komponen admin ada di `components/admin/`.
- `lib/db.ts`: akses D1. `lib/storage.ts`: akses R2. `lib/compress.ts`: kompres gambar di browser admin.
- `db/migrations/`: struktur tabel D1.
- `public/foto/`: foto sekolah untuk beranda dan jurusan. Lihat `public/foto/PANDUAN.txt`.
- `wrangler.jsonc`: pengaturan Cloudflare.

## Memasang ke Cloudflare (pertama kali)

Butuh akun Cloudflare dan domain smklimpung.id yang sudah dikelola di Cloudflare.

1. Masuk ke akun Cloudflare:
   ```
   npx wrangler login
   ```
2. Buat database dan tempat file:
   ```
   npx wrangler d1 create smk-limpung
   npx wrangler r2 bucket create smk-limpung-media
   ```
   Salin `database_id` yang muncul ke `wrangler.jsonc` (sudah diisi untuk database sekolah).
3. Pindahkan data dan foto dari PostgreSQL lama (hanya sekali, lihat bagian berikut).
4. Pasang website:
   ```
   npm run deploy
   ```
5. Di dasbor Cloudflare: **Workers & Pages → smk-limpung → Settings → Domains & Routes → Add → Custom domain**, isi `smklimpung.id`, lalu tambahkan juga `www.smklimpung.id`.

Setelah itu, setiap perubahan kode dipasang dengan `npm run deploy`. Perubahan dari panel admin langsung tampil tanpa deploy.

## Memindahkan data dari PostgreSQL lama (sekali saja)

Data lama ada di `data/postgres`, dengan alamat koneksi di `.env.postgres`.

```
npm run pg:start
npm run pindah                 # coba dulu ke D1/R2 lokal
npm run pindah -- --remote     # lalu ke Cloudflare sungguhan
npm run pg:stop
```

Skrip ini:
- menyalin semua tabel ke D1;
- mengunduh gambar yang belum ada dari website WordPress lama;
- membuat gambar pratinjau share untuk setiap gambar;
- mengunggah semuanya ke R2.

**Jalankan `--remote` sebelum domain dipindah ke website baru**, karena gambar diunduh dari website WordPress lama. Jangan jalankan `--remote` lagi setelah admin mulai mengedit di website baru, karena isi D1 akan ditimpa data PostgreSQL.

## Mencoba di komputer ini

```
npm install
npm run db:migrate        # membuat tabel di D1 lokal (.wrangler/)
npm run pindah            # mengisi data dan foto (butuh npm run pg:start)
npm run dev               # http://localhost:3000
npm run preview           # versi Cloudflare sungguhan di komputer ini
```

- Admin: http://localhost:3000/admin
- Login memakai akun admin yang sama dengan sebelumnya.
- Lupa password atau perlu akun baru: `npm run admin:buat -- admin` (lokal) atau `npm run admin:buat -- admin --remote` (Cloudflare). Password acak ditampilkan di layar dan wajib diganti saat login.
- Cek tipe TypeScript: `npm run typecheck`

## Unggah gambar dan share

- Gambar yang diunggah dari panel admin dikompres di browser: sisi terpanjang maksimal 1920 px, disimpan sebagai WebP. Browser yang tidak bisa membuat WebP (Safari lama) memakai JPEG. GIF tidak diubah.
- Saat itu juga dibuat gambar pratinjau share 1200x630 JPEG, yang tampil saat link berita dibagikan ke WhatsApp atau Facebook.

## Biaya

Paket gratis Cloudflare cukup untuk website ini (D1 5 GB, R2 10 GB, Workers 100.000 permintaan per hari). Batas waktu proses paket gratis Workers kecil (10 ms CPU per permintaan). Jika halaman sesekali gagal dengan kode 1102, naikkan ke **Workers Paid (USD 5 per bulan)**.

## Cadangan

- Database: `npx wrangler d1 export smk-limpung --remote --output cadangan.sql`
- D1 juga menyimpan riwayat 30 hari (Time Travel): `npx wrangler d1 time-travel restore smk-limpung --timestamp=...`

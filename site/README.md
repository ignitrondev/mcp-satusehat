# Landing page SATUSEHAT MCP

Astro menghasilkan HTML statis untuk `/` dan `/id/`. Hero dan ilustrasi SVG dirender saat build. Header, katalog, instalasi dan validator menggunakan komponen React, Radix Primitives, Lucide dan Tailwind. Token warna dan font lokal ada di `src/styles/theme.css`.

Jalankan dari root repository dengan Node.js 24 dan Bun sesuai versi di CI.

```sh
npm ci
(cd site && bun install --frozen-lockfile)
npm --prefix site run dev
```

## Verifikasi

```sh
npm --prefix site run check
npm --prefix site run build
npx playwright-core install chromium --only-shell
npm run test:site
```

Tes browser menggunakan hasil build lokal dan memblokir request eksternal. Jika Chromium sudah tersedia, arahkan `CHROME_PATH` ke executable dan lewati langkah instalasi Chromium.

## Pengembangan

- Gunakan komponen di `src/components/ui/Controls.tsx` untuk panel kode, tombol salin, tab dan pilihan menu.
- Ubah teks antarmuka di `src/i18n/translations.ts`. Deskripsi resource, panduan dan pesan diagnostik mengikuti bahasa data MCP.
- Katalog membaca `src/knowledge` dari root repository. Aksi buka contoh mengirim nama resource ke validator di halaman yang sama. Validator menggunakan implementasi lokal di `src/services/payloadValidator.ts`. Gunakan data sintetis.
- Gunakan `/` untuk fokus pencarian, tombol panah untuk berpindah tab dan Escape untuk menutup dialog.

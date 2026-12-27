import { writeFile, readFile } from 'node:fs/promises';
import { SATUSEHAT_WORKFLOWS as flows } from '../dist/knowledge/workflows.js';
import { SATUSEHAT_RESOURCES as specs } from '../dist/knowledge/resources.js';

const lines = [
  '# Katalog integrasi SATUSEHAT',
  '',
  'Sumber utama adalah [SATUSEHAT PUBLIC](https://www.postman.com/satusehat/workspace/satusehat-public/overview) dan [indeks interoperabilitas Kemenkes](https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/).',
  '',
  'Gunakan ID di bawah pada `satusehat_get_workflow`. Setiap alur merangkum satu jalur penggunaan. Daftar `resources` mencakup seluruh target langsung yang ditemukan dalam koleksi, termasuk langkah opsional dan variasi kasus. Periksa sumber terkait untuk menentukan urutan dan kewajiban per modul.',
  '',
  '## Alur',
  '',
  '| ID | Koleksi atau alur lokal | Revisi Postman (UTC) | Target langsung |',
  '| --- | --- | --- | ---: |',
];
const compare = (a, b) => a.localeCompare(b, 'en');
for (const flow of Object.values(flows).sort((a, b) => compare(a.collection?.key ?? 'zz' + a.id, b.collection?.key ?? 'zz' + b.id))) {
  const c = flow.collection;
  lines.push(`| \`${flow.id}\` | ${c ? `[${c.name}](${c.url})` : flow.title} | ${c?.updatedAt.slice(0, 10) ?? '—'} | ${flow.resources?.length ?? '—'} |`);
}
lines.push('', '## Target', '',
  'Method menunjukkan operasi yang teramati pada request publik. Ketersediaan akses bergantung pada layanan dan kredensial. Kolom kosong berarti tidak ditemukan request langsung pada snapshot. Lihat `sources.kemkes.fieldPaths` untuk daftar path dan `markedPaths` untuk penanda bintang pada judul dokumentasi. Penanda pada anak elemen dapat bergantung pada keberadaan induk dan konteks modul.',
  '', '| Target | Format | Method Postman | Revisi Kemenkes |', '| --- | --- | --- | --- |');
for (const type of Object.keys(specs).sort(compare)) {
  const spec = specs[type];
  const page = spec.sources.kemkes;
  const url = page?.url ?? spec.sources.postman[0].url;
  lines.push(`| [${type}](${url}) | ${spec.format} | ${spec.allowedMethods.join(', ') || '—'} | ${page?.revision.replace('Terakhir disunting pada ', '') ?? '—'} |`);
}
lines.push('', '## Verifikasi dan pembaruan', '',
  'Untuk memeriksa parameter per modul, panggil `satusehat_list_endpoints` dengan `{"collection":"49","method":"GET","search":"/Task"}`. Pada `GET /Task`, koleksi Data Kelahiran memakai `identifier`. Tanpa filter koleksi, `observedQueryKeys` menggabungkan nama parameter dari semua koleksi untuk operasi tersebut.',
  '',
  'Jalankan `npm ci` dan `npx playwright-core install chromium` sekali, atau arahkan `CHROME_PATH` ke Chromium lokal. Gunakan `npm run audit:upstream` untuk membandingkan metadata publik. Pemeriksaan mingguan di GitHub Actions hanya membaca sumber dan menandai perubahan atau kegagalan akses.',
  '',
  'Gunakan `npm run audit:upstream -- --write` untuk memperbarui snapshot di branch kerja. Tinjau diff, sesuaikan spesifikasi, alur dan tes, lalu jalankan `npm run build && npm run catalog && npm run typecheck && npm test`. Perubahan snapshot tidak otomatis mengubah profil klinis atau memublikasikan paket.',
  '',
  'Audit membaca nama koleksi, waktu revisi, method, path yang dinormalisasi, nama parameter dan judul field. Contoh respons, nilai parameter, token dan body tidak disimpan. Operasi yang sama dalam beberapa koleksi digabung. Kunci pada `observedQueryKeys` mengikuti sumber, termasuk kemungkinan salah ketik. Audit metadata tidak mendeteksi seluruh perubahan isi payload.',
  '',
  'Contoh pada katalog bersifat sintetis. Fixture regresi memuat contoh Goal Postman yang disederhanakan dan empat contoh yang disusun dari fragmen field resmi dengan ID dan nilai sintetis. Validasi lokal memeriksa aturan terpilih. Uji ulang dengan profil modul di sandbox sebelum integrasi.', '');
const file = new URL('../docs/catalog.md', import.meta.url);
const content = lines.join('\n');
if (process.argv.includes('--check')) {
  if (await readFile(file, 'utf8') !== content) throw Error('Run npm run catalog after building');
} else await writeFile(file, content);

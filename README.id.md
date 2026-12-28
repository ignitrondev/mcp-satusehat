# @ignitrondev/mcp-satusehat

[English](./README.md) | Bahasa Indonesia

Server Model Context Protocol (MCP) untuk **SATUSEHAT FHIR R4** (Kementerian Kesehatan RI). Menyediakan spesifikasi resource FHIR R4, playbook klinis Kemenkes, terminologi LOINC/ICD/KFA, validator payload, dan lookup sandbox lokal untuk AI coding agent Anda.

> Proyek komunitas tidak resmi (unofficial) oleh **IgnitronDev**. Tidak berafiliasi atau didukung secara resmi oleh Kementerian Kesehatan RI / DTO Kemenkes. Jangan mengirimkan NIK atau data pasien asli (PHI) ke endpoint remote publik; jalankan secara lokal lewat `stdio` dengan kredensial fasyankes Anda sendiri untuk akses API langsung.

## Instalasi

### Bun (`bunx`)

```json
{
  "mcpServers": {
    "satusehat": {
      "command": "bunx",
      "args": ["@ignitrondev/mcp-satusehat"],
      "env": {
        "SATUSEHAT_ENV": "staging",
        "SATUSEHAT_ORG_ID": "",
        "SATUSEHAT_CLIENT_ID": "",
        "SATUSEHAT_CLIENT_SECRET": ""
      }
    }
  }
}
```

### Node.js (`npx`)

```json
{
  "mcpServers": {
    "satusehat": {
      "command": "npx",
      "args": ["-y", "@ignitrondev/mcp-satusehat"],
      "env": {
        "SATUSEHAT_ENV": "staging",
        "SATUSEHAT_ORG_ID": "",
        "SATUSEHAT_CLIENT_ID": "",
        "SATUSEHAT_CLIENT_SECRET": ""
      }
    }
  }
}
```

### Claude Code

```bash
claude mcp add -t http satusehat https://satusehat-mcp.ignitrondev.space/mcp
```

### Remote HTTP (Khusus Knowledge & Validator)

```json
{
  "mcpServers": {
    "satusehat-docs": {
      "url": "https://satusehat-mcp.ignitrondev.space/mcp"
    }
  }
}
```

Kredensial bersifat opsional. Tanpa `SATUSEHAT_CLIENT_ID` dan `SATUSEHAT_CLIENT_SECRET`, seluruh 7 tools offline tetap berjalan normal. Operasi tulis (`satusehat_sandbox_write`) diblokir permanen saat `SATUSEHAT_ENV=production`.

## Daftar Tools

| Tool | Mode | Fungsi |
| :--- | :--- | :--- |
| `satusehat_get_workflow` | Offline | 48 panduan integrasi dengan referensi Postman |
| `satusehat_list_endpoints` | Offline | Cari 204 entri menurut koleksi, method, kategori atau parameter |
| `satusehat_get_resource_spec` | Offline | Aturan lokal, sumber dan contoh sintetis untuk 61 target |
| `satusehat_get_terminology` | Offline | Lookup LOINC, SNOMED-CT, ICD-10/9-CM, DICOM, vaksin, dan URI Kemkes |
| `satusehat_diagnose_response` | Offline | Diagnosis error HTTP, hasil pencarian FHIR kosong, dan kegagalan per entri Bundle dari respons yang disanitasi |
| `satusehat_validate_payload` | Offline | Validasi JSON FHIR R4 (`UTC +00:00`, `context` vs `encounter`, `patient` vs `subject`, `Bundle`) |
| `satusehat_get_simrs_blueprint` | Offline | Blueprint pemetaan tabel SIMRS dan pola Transactional Outbox |
| `satusehat_check_config` | Local | Cek environment aktif dan kesiapan kredensial tanpa membocorkan secret |
| `satusehat_test_auth` | Live | Uji pengambilan OAuth2 `client_credentials` token dan masa berlakunya |
| `satusehat_fhir_get` | Live | Query `GET` read-only FHIR R4 (`/Patient`, `/Practitioner`, `/Location`) |
| `satusehat_kfa_search` | Live | Cari kode produk obat dan alat kesehatan dari KFA v2 |
| `satusehat_kfa_detail` | Live | Ambil detail lengkap satu kode KFA v2 |
| `satusehat_consent_get` | Live | Cek status General Consent pasien (`OPTIN`/`OPTOUT`) |
| `satusehat_sandbox_write` | Sandbox | Uji `POST`/`PUT` di staging/dev (butuh `SATUSEHAT_ALLOW_SANDBOX_WRITE=true`) |

## Diagnosis respons SATUSEHAT

Panggil `satusehat_diagnose_response` dengan status HTTP atau respons JSON yang sudah disanitasi. Contoh argumen untuk lookup yang berhasil tetapi tidak menemukan hasil.

```json
{"http_status":200,"response_json":"{\"resourceType\":\"Bundle\",\"type\":\"searchset\",\"total\":0}"}
```

Hasilnya berkategori `no_match` dan menyarankan pemeriksaan environment, jenis dan sistem identifier, serta filter. Tool memeriksa status per entri Bundle dan tidak menyalin pesan server, URL, atau payload ke hasilnya.

## Batas validator dan privasi

Validator memeriksa 61 target berdasarkan katalog lokal, termasuk field wajib, beberapa field pilihan FHIR, referensi dan waktu. Hasil `valid: true` tidak menjamin API menerima payload. Aturan tiap layanan dan terminologi perlu diverifikasi di sandbox dengan data sintetis.

- Gunakan [UTC +00:00 untuk pengiriman](https://satusehat.kemkes.go.id/platform/docs/id/api-catalogue/validasi/list-response/). Validator menerima `Z` dan `+00:00`. Offset lain menghasilkan peringatan tanpa mengubah payload.
- Untuk `Bundle` transaction/batch, gunakan `POST /`, `fullUrl` berupa `urn:uuid` unik, dan request POST/PUT sesuai resource di setiap entry.
- Tool lokal menyamarkan NIK dan menghapus query URL dari hasil. Input tool dan data klinis lain tetap dapat terlihat oleh aplikasi AI. Gunakan data dummy dan jangan kirim data pasien asli ke endpoint publik.
- Kegagalan HTTP menghasilkan `isError: true` beserta status HTTP tanpa isi respons mentah.

## Cakupan katalog

[Katalog](https://satusehat-mcp.ignitrondev.space/id/docs/catalog/) mencakup 39 koleksi bernomor, 4 koleksi pendukung dan 5 alur tambahan SIMRS. Dari 61 target, 57 tercatat di Postman dan 4 hanya di dokumentasi. Dua target memakai JSON khusus SATUSEHAT. Katalog endpoint memiliki 204 entri dari 200 operasi Postman, satu variasi pencarian pasien dan 3 operasi terpisah untuk Consent/KYC.

Gunakan `collection: "49"` di tool workflow atau endpoint untuk melihat alur data kelahiran. Hasil endpoint mendukung `method`, `offset` dan `limit`. PATCH tersedia sebagai referensi. Tool sandbox hanya menjalankan POST dan PUT. Untuk JSON tanpa resourceType FHIR, isi `resource_type` dengan `BillingStatus` atau `ChargeItemResponse` di validator atau pakai `/api/validate?resource_type=BillingStatus`.

## Alur utama

- **Fondasi:** `master_org_location`, `patient_practitioner_lookup` (`nik` & `nik-ibu`), `consent_kyc`
- **RME Inti:** `outpatient` (`AMB`), `emergency` (`EMER`), `inpatient` (`IMP`)
- **Penunjang & Farmasi:** `laboratory`, `radiology` (`ImagingStudy`), `pharmacy` (KFA v2, racikan NC/SD)
- **KIA & Program Nasional:** `anc_pregnancy`, `inc_delivery`, `pnc_postnatal`, `immunization`, `tuberculosis`, `stunting_nutrition`, `ptm_chronic`

## Dokumentasi

[Mulai cepat](https://satusehat-mcp.ignitrondev.space/id/docs/)

- Arsitektur: [Bahasa Indonesia](https://satusehat-mcp.ignitrondev.space/id/docs/architecture/) | [English](https://satusehat-mcp.ignitrondev.space/docs/architecture/)
- Alur Bisnis: [Bahasa Indonesia](https://satusehat-mcp.ignitrondev.space/id/docs/business-flows/) | [English](https://satusehat-mcp.ignitrondev.space/docs/business-flows/)

## Pengembangan Lokal

```bash
# Node.js 22.12+
npm ci
npm run typecheck
npm run build
npm test
(cd site && bun install --frozen-lockfile && npm run build)
```

## Lisensi

Hak cipta (c) 2026 IgnitronDev. Mulai v2.0.0, bagian rilis yang hak lisensinya dimiliki IgnitronDev tersedia berdasarkan [PolyForm Shield License 1.0.0](LICENSE). Proyek ini bersifat source-available, bukan open source dalam definisi OSI. Developer boleh menggunakan dan memodifikasinya untuk tujuan yang diizinkan dan tidak bersaing, termasuk integrasi SATUSEHAT pada produk yang tidak bersaing. Ketentuan lengkap lisensi berlaku; penggunaan untuk menyediakan produk pesaing dibatasi, termasuk jika gratis.

Versi yang telah didistribusikan sebelumnya, termasuk npm v1.1.1, tetap mengikuti izin MIT saat dirilis. Komponen, standar, dan materi referensi pihak ketiga tetap mengikuti ketentuan masing-masing; lihat [Pemberitahuan pihak ketiga](THIRD_PARTY_NOTICES.md). Perubahan ini tidak membatasi implementasi yang dikembangkan secara independen.

## Dashboard developer (MVP)

Dashboard privat sesi tersedia pada `/dashboard/`; login GitHub wajib, sementara katalog, validator, dan MCP remote tetap publik. Dashboard merender HTML di Worker, tidak menyimpan payload, token GitHub atau kredensial SATUSEHAT. Cookie sesi ditandatangani, berlaku maksimal 8 jam; logout menghapus cookie browser, bukan revokasi server-side. Belum ada billing atau penyimpanan workspace per pengguna.

Sebelum aktifkan deployment:
1. Buat GitHub OAuth App milik IgnitronDev. Homepage URL: `https://satusehat-mcp.ignitrondev.space/`. Callback tepat: `https://satusehat-mcp.ignitrondev.space/auth/github/callback`.
2. Set secret Worker dengan `wrangler secret put GITHUB_CLIENT_ID --config worker/wrangler.toml`, lalu `GITHUB_CLIENT_SECRET` dan `DASHBOARD_SESSION_SECRET` melalui input interaktif; session secret harus acak minimal 32 byte. Jangan commit nilai secret. Jangan aktifkan wildcard callback.
3. Bangun site dan jalankan seluruh test, deploy Worker beserta aset dan verifikasi login/logout pada hostname resmi. Preview hostname sengaja ditolak oleh auth.
4. Sebelum fitur Pro/billing, siapkan sesi yang dapat direvokasi server-side, rate limit, data protection dan review keamanan. Tidak boleh menyimpan atau memproses data pasien asli di dashboard ini.

# @ignitrondev/mcp-satusehat

[English](./README.md) | Bahasa Indonesia

Server Model Context Protocol (MCP) untuk **SATUSEHAT FHIR R4** (Kementerian Kesehatan RI). Menyediakan spesifikasi resource FHIR R4, playbook klinis Kemenkes, terminologi LOINC/ICD/KFA, validator payload, dan lookup sandbox lokal untuk AI coding agent Anda.

![Preview @ignitrondev/mcp-satusehat](./docs/assets/satusehat-mcp-tools.svg)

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

Kredensial bersifat opsional. Tanpa `SATUSEHAT_CLIENT_ID` dan `SATUSEHAT_CLIENT_SECRET`, seluruh 6 tools offline tetap berjalan normal. Operasi tulis (`satusehat_sandbox_write`) diblokir permanen saat `SATUSEHAT_ENV=production`.

## Daftar Tools

| Tool | Mode | Fungsi |
| :--- | :--- | :--- |
| `satusehat_get_workflow` | Offline | Urutan langkah FHIR R4 untuk 16 playbook resmi Kemenkes |
| `satusehat_list_endpoints` | Offline | Cari 35+ endpoint OAuth2, FHIR R4, KFA v2, Consent, dan KYC |
| `satusehat_get_resource_spec` | Offline | Field wajib, jebakan umum, dan contoh JSON valid 27 resource FHIR R4 |
| `satusehat_get_terminology` | Offline | Lookup LOINC, SNOMED-CT, ICD-10/9-CM, DICOM, vaksin, dan URI Kemkes |
| `satusehat_validate_payload` | Offline | Validasi JSON FHIR R4 (`+07:00`, `context` vs `encounter`, `patient` vs `subject`, `Bundle`) |
| `satusehat_get_simrs_blueprint` | Offline | Blueprint pemetaan tabel SIMRS dan pola Transactional Outbox |
| `satusehat_check_config` | Local | Cek environment aktif dan kesiapan kredensial tanpa membocorkan secret |
| `satusehat_test_auth` | Live | Uji pengambilan OAuth2 `client_credentials` token dan masa berlakunya |
| `satusehat_fhir_get` | Live | Query `GET` read-only FHIR R4 (`/Patient`, `/Practitioner`, `/Location`) |
| `satusehat_kfa_search` | Live | Cari kode produk obat dan alat kesehatan dari KFA v2 |
| `satusehat_kfa_detail` | Live | Ambil detail lengkap satu kode KFA v2 |
| `satusehat_consent_get` | Live | Cek status General Consent pasien (`OPTIN`/`OPTOUT`) |
| `satusehat_sandbox_write` | Sandbox | Uji `POST`/`PUT` di staging/dev (butuh `SATUSEHAT_ALLOW_SANDBOX_WRITE=true`) |

## Cakupan Playbook (16)

- **Fondasi:** `master_org_location`, `patient_practitioner_lookup` (`nik` & `nik-ibu`), `consent_kyc`
- **RME Inti:** `outpatient` (`AMB`), `emergency` (`EMER`), `inpatient` (`IMP`)
- **Penunjang & Farmasi:** `laboratory`, `radiology` (`ImagingStudy`), `pharmacy` (KFA v2, racikan NC/SD)
- **KIA & Program Nasional:** `anc_pregnancy`, `inc_delivery`, `pnc_postnatal`, `immunization`, `tuberculosis`, `stunting_nutrition`, `ptm_chronic`

## Dokumentasi

- Arsitektur: [Bahasa Indonesia](./docs/architecture.md) | [English](./docs/architecture.en.md)
- Alur Bisnis: [Bahasa Indonesia](./docs/business-flows.md) | [English](./docs/business-flows.en.md)

## Pengembangan Lokal

```bash
npm install
npm run build
npm test
```

## Lisensi

MIT © 2026 IgnitronDev

# `@ignitrondev/mcp-satusehat`

**Unofficial Open-Source MCP Server untuk Integrasi SATUSEHAT FHIR R4 (Kemenkes RI)**  
Dibangun oleh **IgnitronDev (PT Ignitron Infrastruktur Teknologi)** — [satusehat-mcp.ignitrondev.space](https://satusehat-mcp.ignitrondev.space)

> **Disclaimer:** Proyek ini adalah open-source community MCP server independen dan **tidak berafiliasi atau didukung secara resmi oleh Kementerian Kesehatan RI / DTO Kemenkes**. Jangan mengirimkan data pasien (PHI/NIK) ke server remote publik; gunakan mode lokal (`stdio`) dengan kredensial fasyankes Anda sendiri untuk live API.

---

## Cakupan Lengkap v1.0
- **16 Playbook Resmi SATUSEHAT:** Master Org/Location, Patient/Practitioner/BBL (`nik-ibu`), Consent/KYC, Rawat Jalan (`AMB`), IGD (`EMER`), Rawat Inap (`IMP`), Laboratorium, Radiologi (`ImagingStudy`), Farmasi/KFA v2, KIA ANC (`EpisodeOfCare`), INC Persalinan/BBL, PNC Nifas, Imunisasi (`Immunization`), TBC (`EpisodeOfCare`), Stunting/Gizi, & PTM (Hipertensi/DM).
- **27 Spesifikasi Resource FHIR R4** lengkap dengan field wajib, URI identifier, jebakan umum (pitfalls), & contoh JSON valid.
- **35+ Katalog Endpoint** (`oauth2/v1`, `fhir-r4/v1`, `kfa-v2`, `consent/v1`, `kyc/v1`) untuk `development`, `staging`, & `production`.
- **11 Grup Terminologi Standar:** LOINC (TTV, Obstetri, APGAR, Stunting), SNOMED-CT Spesimen, DICOM Modality, Vaksin Imunisasi, ICD-10 TBC/PTM, Discharge Disposition, & System URI Kemkes (`http` vs `https`).
- **FHIR R4 Payload Validator** (mendeteksi `+07:00`, jebakan `context` vs `encounter` di `MedicationDispense`/`MedicationAdministration`, `patient` vs `subject` di `Immunization`/`AllergyIntolerance`, `Encounter.finished`, & `Bundle` transaction).
- **13 MCP Tools + 4 MCP Resources** (6 offline knowledge/validator + 7 live API staging/KFA/Consent dengan proteksi production write-block).

---

## Quick Start

### 1. Local Stdio MCP (Direkomendasikan — Mendukung Live Sandbox & KFA v2)

Tambahkan ke konfigurasi MCP client Anda (`~/.gemini/config/mcp_config.json`, `.cursor/mcp.json`, atau `claude_desktop_config.json`):

**Menggunakan Bun (`bunx`):**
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

**Menggunakan Node.js (`npx`):**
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

> **Catatan Keamanan:** Tanpa `SATUSEHAT_CLIENT_ID` & `SATUSEHAT_CLIENT_SECRET`, 6 tools knowledge, terminologi, playbook, blueprint SIMRS, & payload validator tetap berjalan 100% offline. Operasi `POST`/`PUT` (`satusehat_sandbox_write`) diblokir permanen pada `SATUSEHAT_ENV=production`.

### 2. Remote Streamable HTTP MCP (Tanpa Install — Knowledge & Validator Only)

```json
{
  "mcpServers": {
    "satusehat-docs": {
      "url": "https://satusehat-mcp.ignitrondev.space/mcp"
    }
  }
}
```

---

## Daftar Tools

| Tool | Mode | Deskripsi |
| :--- | :--- | :--- |
| `satusehat_get_workflow` | Offline | Alur bisnis & urutan FHIR R4 untuk 16 Playbook Kemenkes |
| `satusehat_list_endpoints` | Offline | Katalog 35+ endpoint OAuth2, FHIR R4, KFA v2, Consent, KYC |
| `satusehat_get_resource_spec` | Offline | Field wajib, pitfalls, & contoh JSON valid 27 resource FHIR R4 |
| `satusehat_get_terminology` | Offline | Lookup LOINC, SNOMED-CT, ICD-10, DICOM, Vaksin, & URI Kemkes |
| `satusehat_validate_payload` | Offline | Validasi payload JSON FHIR R4 sebelum kirim ke SATUSEHAT |
| `satusehat_get_simrs_blueprint` | Offline | Blueprint integrasi SIMRS & pola Transactional Outbox |
| `satusehat_check_config` | Local | Cek environment aktif & kesiapan kredensial (tanpa leak secret) |
| `satusehat_test_auth` | Live | Uji OAuth2 `client_credentials` token & expiry |
| `satusehat_fhir_get` | Live | Query `GET` read-only FHIR R4 (lookup Patient/Practitioner/dll) |
| `satusehat_kfa_search` | Live | Pencarian kode produk obat/alkes dari KFA v2 |
| `satusehat_kfa_detail` | Live | Detail satu kode produk KFA v2 |
| `satusehat_consent_get` | Live | Cek status General Consent (`OPTIN`/`OPTOUT`) |
| `satusehat_sandbox_write` | Sandbox | Uji `POST`/`PUT` ke staging/dev (diblokir di production) |

## Development

```bash
npm install
npm run build
npm test
```

## Lisensi
[MIT](LICENSE) © 2026 PT Ignitron Infrastruktur Teknologi (IgnitronDev)

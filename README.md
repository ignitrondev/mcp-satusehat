# `@ignitrondev/mcp-satusehat`

Unofficial open-source Model Context Protocol (MCP) server untuk integrasi **SATUSEHAT FHIR R4** (Kemenkes RI), dibuat oleh **IgnitronDev**.

![Arsitektur dan daftar tools @ignitrondev/mcp-satusehat](./docs/assets/satusehat-mcp-tools.svg)

> **Disclaimer:** Proyek ini adalah open-source community MCP server independen dan tidak berafiliasi atau didukung secara resmi oleh Kementerian Kesehatan RI / DTO Kemenkes. Jangan mengirimkan data pasien (PHI/NIK) ke endpoint remote publik; gunakan mode lokal (`stdio`) dengan kredensial fasyankes Anda sendiri untuk akses API langsung.

## Cakupan v1.0

- **16 Playbook SATUSEHAT:** Master Org/Location, Lookup Patient/Practitioner/BBL (`nik-ibu`), Consent/KYC, Rawat Jalan (`AMB`), IGD (`EMER`), Rawat Inap (`IMP`), Laboratorium, Radiologi (`ImagingStudy`), Farmasi/KFA v2, KIA ANC (`EpisodeOfCare`), INC Persalinan/BBL, PNC Nifas, Imunisasi (`Immunization`), TBC (`EpisodeOfCare`), Stunting/Gizi, dan PTM (Hipertensi/DM).
- **27 Spesifikasi Resource FHIR R4:** field wajib, URI identifier, pitfalls umum, dan contoh JSON valid.
- **35+ Katalog Endpoint:** `oauth2/v1`, `fhir-r4/v1`, `kfa-v2`, `consent/v1`, dan `kyc/v1` untuk environment `development`, `staging`, dan `production`.
- **11 Grup Terminologi:** LOINC (TTV, Obstetri, APGAR, Stunting), SNOMED-CT Spesimen, DICOM Modality, Vaksin Imunisasi, ICD-10 TBC/PTM, Discharge Disposition, serta System URI Kemenkes (`http` vs `https`).
- **FHIR R4 Payload Validator:** mengecek offset `+07:00`, jebakan `context` vs `encounter` pada `MedicationDispense` dan `MedicationAdministration`, `patient` vs `subject` pada `Immunization` dan `AllergyIntolerance`, `Encounter.finished`, serta `Bundle` transaction.
- **13 MCP Tools + 4 MCP Resources:** 6 tools offline dan 7 tools live API dengan proteksi blokir write permanen di `production`.

## Quick Start

### 1. Local Stdio MCP (Direkomendasikan)

Tambahkan konfigurasi berikut pada MCP client Anda (`~/.gemini/config/mcp_config.json`, `.cursor/mcp.json`, atau `claude_desktop_config.json`).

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

Tanpa `SATUSEHAT_CLIENT_ID` dan `SATUSEHAT_CLIENT_SECRET`, seluruh 6 tools knowledge, terminologi, playbook, blueprint SIMRS, dan payload validator tetap berjalan penuh secara offline. Operasi `POST`/`PUT` (`satusehat_sandbox_write`) diblokir permanen ketika `SATUSEHAT_ENV=production`.

### 2. Remote Streamable HTTP MCP (Knowledge & Validator)

```json
{
  "mcpServers": {
    "satusehat-docs": {
      "url": "https://satusehat-mcp.ignitrondev.space/mcp"
    }
  }
}
```

## Daftar Tools

| Tool | Mode | Deskripsi |
| :--- | :--- | :--- |
| `satusehat_get_workflow` | Offline | Alur bisnis dan urutan FHIR R4 untuk 16 Playbook Kemenkes |
| `satusehat_list_endpoints` | Offline | Katalog 35+ endpoint OAuth2, FHIR R4, KFA v2, Consent, KYC |
| `satusehat_get_resource_spec` | Offline | Field wajib, pitfalls, dan contoh JSON valid 27 resource FHIR R4 |
| `satusehat_get_terminology` | Offline | Lookup LOINC, SNOMED-CT, ICD-10, DICOM, Vaksin, dan URI Kemkes |
| `satusehat_validate_payload` | Offline | Validasi payload JSON FHIR R4 sebelum kirim ke SATUSEHAT |
| `satusehat_get_simrs_blueprint` | Offline | Blueprint integrasi SIMRS dan pola Transactional Outbox |
| `satusehat_check_config` | Local | Cek environment aktif dan kesiapan kredensial tanpa menampilkan secret |
| `satusehat_test_auth` | Live | Uji OAuth2 `client_credentials` token dan expiry |
| `satusehat_fhir_get` | Live | Query `GET` read-only FHIR R4 (lookup Patient, Practitioner, Location) |
| `satusehat_kfa_search` | Live | Pencarian kode produk obat dan alkes dari KFA v2 |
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

[MIT](LICENSE) © 2026 IgnitronDev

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

## Quick Start (Local Stdio MCP)

```bash
npm install
npm run build
npm test
```

### Konfigurasi `mcp_config.json` (Antigravity / Cursor / Claude Desktop)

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

### Remote Streamable HTTP MCP (Knowledge & Validator — Tanpa Kredensial)

```json
{
  "mcpServers": {
    "satusehat-docs": {
      "url": "https://satusehat-mcp.ignitrondev.space/mcp"
    }
  }
}
```

## Deploy Landing Page + Remote `/mcp` ke Cloudflare Workers (Gratis)

```bash
cd worker
npx wrangler deploy
```

Lalu bind custom domain `satusehat-mcp.ignitrondev.space` di Cloudflare Workers Routes / Custom Domains.

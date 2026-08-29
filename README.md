# @ignitrondev/mcp-satusehat

English | [Bahasa Indonesia](./README.id.md)

Model Context Protocol (MCP) server for **SATUSEHAT FHIR R4** (Ministry of Health of Indonesia). Gives coding agents accurate FHIR R4 schemas, Kemenkes clinical playbooks, LOINC/ICD/KFA terminologies, payload validation, and optional local sandbox lookups.

![@ignitrondev/mcp-satusehat preview](./docs/assets/satusehat-mcp-tools.svg)

> Unofficial community project by **IgnitronDev**. Not affiliated with or endorsed by Kementerian Kesehatan RI / DTO Kemenkes. Do not send real patient NIK or PHI to public remote endpoints; run locally via `stdio` with your own facility credentials for live API access.

## Installation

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

### Remote HTTP (Knowledge & Validator only)

```json
{
  "mcpServers": {
    "satusehat-docs": {
      "url": "https://satusehat-mcp.ignitrondev.space/mcp"
    }
  }
}
```

Credentials are optional. Without `SATUSEHAT_CLIENT_ID` and `SATUSEHAT_CLIENT_SECRET`, all 6 offline knowledge and validation tools work out of the box. Write operations (`satusehat_sandbox_write`) are permanently blocked when `SATUSEHAT_ENV=production`.

## Tools

| Tool | Mode | Purpose |
| :--- | :--- | :--- |
| `satusehat_get_workflow` | Offline | Step-by-step FHIR R4 flow for 16 Kemenkes playbooks |
| `satusehat_list_endpoints` | Offline | Search 35+ OAuth2, FHIR R4, KFA v2, Consent, and KYC endpoints |
| `satusehat_get_resource_spec` | Offline | Required fields, pitfalls, and valid JSON examples for 27 FHIR R4 resources |
| `satusehat_get_terminology` | Offline | LOINC, SNOMED-CT, ICD-10/9-CM, DICOM, vaccines, and Kemkes system URIs |
| `satusehat_validate_payload` | Offline | Validate FHIR R4 JSON (`+07:00`, `context` vs `encounter`, `patient` vs `subject`, `Bundle`) |
| `satusehat_get_simrs_blueprint` | Offline | Generic SIMRS schema mapping and Transactional Outbox pattern |
| `satusehat_check_config` | Local | Inspect active environment and credential readiness without leaking secrets |
| `satusehat_test_auth` | Live | Test OAuth2 `client_credentials` token acquisition and expiry |
| `satusehat_fhir_get` | Live | Read-only `GET` query against FHIR R4 (`/Patient`, `/Practitioner`, `/Location`) |
| `satusehat_kfa_search` | Live | Search medication and medical device codes from KFA v2 |
| `satusehat_kfa_detail` | Live | Fetch full product detail for a single KFA code |
| `satusehat_consent_get` | Live | Check patient General Consent status (`OPTIN`/`OPTOUT`) |
| `satusehat_sandbox_write` | Sandbox | Test `POST`/`PUT` in staging/dev (requires `SATUSEHAT_ALLOW_SANDBOX_WRITE=true`) |

## Covered Playbooks (16)

- **Foundation:** `master_org_location`, `patient_practitioner_lookup` (`nik` & `nik-ibu`), `consent_kyc`
- **Core EMR:** `outpatient` (`AMB`), `emergency` (`EMER`), `inpatient` (`IMP`)
- **Diagnostics & Pharmacy:** `laboratory`, `radiology` (`ImagingStudy`), `pharmacy` (KFA v2, NC/SD compounds)
- **MCH & National Programs:** `anc_pregnancy`, `inc_delivery`, `pnc_postnatal`, `immunization`, `tuberculosis`, `stunting_nutrition`, `ptm_chronic`

## Documentation

- Architecture: [English](./docs/architecture.en.md) | [Bahasa Indonesia](./docs/architecture.md)
- Business Flows: [English](./docs/business-flows.en.md) | [Bahasa Indonesia](./docs/business-flows.md)

## Development

```bash
npm install
npm run build
npm test
```

## License

MIT © 2026 IgnitronDev

# @ignitrondev/mcp-satusehat

English | [Bahasa Indonesia](./README.id.md)

Model Context Protocol (MCP) server for **SATUSEHAT FHIR R4** (Ministry of Health of Indonesia). Gives coding agents accurate FHIR R4 schemas, Kemenkes clinical playbooks, LOINC/ICD/KFA terminologies, payload validation, and optional local sandbox lookups.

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

Credentials are optional. Without `SATUSEHAT_CLIENT_ID` and `SATUSEHAT_CLIENT_SECRET`, all 7 offline knowledge and validation tools work out of the box. Write operations (`satusehat_sandbox_write`) are permanently blocked when `SATUSEHAT_ENV=production`.

## Tools

| Tool | Mode | Purpose |
| :--- | :--- | :--- |
| `satusehat_get_workflow` | Offline | 48 integration guides with Postman references |
| `satusehat_list_endpoints` | Offline | Search 204 entries by collection, method, category or query key |
| `satusehat_get_resource_spec` | Offline | Local rules, sources and synthetic examples for 61 targets |
| `satusehat_get_terminology` | Offline | LOINC, SNOMED-CT, ICD-10/9-CM, DICOM, vaccines, and Kemkes system URIs |
| `satusehat_diagnose_response` | Offline | Diagnose HTTP errors, empty FHIR search results, and per-entry Bundle failures from a sanitized response |
| `satusehat_validate_payload` | Offline | Validate FHIR R4 JSON (`UTC +00:00`, `context` vs `encounter`, `patient` vs `subject`, `Bundle`) |
| `satusehat_get_simrs_blueprint` | Offline | Generic SIMRS schema mapping and Transactional Outbox pattern |
| `satusehat_check_config` | Local | Inspect active environment and credential readiness without leaking secrets |
| `satusehat_test_auth` | Live | Test OAuth2 `client_credentials` token acquisition and expiry |
| `satusehat_fhir_get` | Live | Read-only `GET` query against FHIR R4 (`/Patient`, `/Practitioner`, `/Location`) |
| `satusehat_kfa_search` | Live | Search medication and medical device codes from KFA v2 |
| `satusehat_kfa_detail` | Live | Fetch full product detail for a single KFA code |
| `satusehat_consent_get` | Live | Check patient General Consent status (`OPTIN`/`OPTOUT`) |
| `satusehat_sandbox_write` | Sandbox | Test `POST`/`PUT` in staging/dev (requires `SATUSEHAT_ALLOW_SANDBOX_WRITE=true`) |

## Diagnose SATUSEHAT responses

Call `satusehat_diagnose_response` with an HTTP status or sanitized JSON response. These example arguments represent a successful lookup with no matches.

```json
{"http_status":200,"response_json":"{\"resourceType\":\"Bundle\",\"type\":\"searchset\",\"total\":0}"}
```

The tool returns `no_match` and suggests checking the environment, identifier system, and filters. It checks the status of each Bundle entry and excludes server messages, URLs, and payloads from its output.

## Validation scope and privacy

The validator checks 61 targets against the local catalog, including required fields, selected FHIR choices, references and timestamps. A `valid: true` result does not guarantee API acceptance. Verify use-case rules and terminology in the sandbox with synthetic data.

- Use [UTC +00:00 for submissions](https://satusehat.kemkes.go.id/platform/docs/id/api-catalogue/validasi/list-response/). The validator accepts `Z` and `+00:00`. Other offsets trigger a warning and leave the payload unchanged.
- For transaction/batch `Bundle` submissions use `POST /`, a unique `urn:uuid` fullUrl and a matching POST/PUT request per entry.
- Local tools mask NIK values and remove URL queries from results. The AI client can still see tool inputs and other clinical data. Use synthetic data and keep real patient data off public endpoints.
- HTTP failures return `isError: true` and the HTTP status without the raw response body.

## Catalog coverage

The [catalog](https://satusehat-mcp.ignitrondev.space/docs/catalog/) covers 39 numbered collections, 4 supporting collections and 5 additional SIMRS guides. The 61 targets combine 57 observed Postman targets with 4 documentation-only entries. Two targets are custom SATUSEHAT JSON. The 204 endpoint entries represent 200 observed operations, one additional patient search variant and 3 standalone Consent/KYC operations.

Use `collection: "49"` with the workflow or endpoint tool to explore birth registration. Endpoint results support `method`, `offset` and `limit`. The catalog includes PATCH for reference. The sandbox tool only executes POST and PUT. For JSON without a FHIR resourceType, pass `resource_type` as `BillingStatus` or `ChargeItemResponse` to the validator, or use `/api/validate?resource_type=BillingStatus`.

## Core workflows

- **Foundation:** `master_org_location`, `patient_practitioner_lookup` (`nik` & `nik-ibu`), `consent_kyc`
- **Core EMR:** `outpatient` (`AMB`), `emergency` (`EMER`), `inpatient` (`IMP`)
- **Diagnostics & Pharmacy:** `laboratory`, `radiology` (`ImagingStudy`), `pharmacy` (KFA v2, NC/SD compounds)
- **MCH & National Programs:** `anc_pregnancy`, `inc_delivery`, `pnc_postnatal`, `immunization`, `tuberculosis`, `stunting_nutrition`, `ptm_chronic`

## Documentation

[Quickstart](https://satusehat-mcp.ignitrondev.space/docs/)

- Architecture: [English](https://satusehat-mcp.ignitrondev.space/docs/architecture/) | [Bahasa Indonesia](https://satusehat-mcp.ignitrondev.space/id/docs/architecture/)
- Business Flows: [English](https://satusehat-mcp.ignitrondev.space/docs/business-flows/) | [Bahasa Indonesia](https://satusehat-mcp.ignitrondev.space/id/docs/business-flows/)

## Development

```bash
# Node.js 22.12+
npm ci
npm run typecheck
npm run build
npm test
(cd site && bun install --frozen-lockfile && npm run build)
```

## License

Copyright (c) 2026 IgnitronDev. Starting with v2.0.0, the IgnitronDev-owned portions of this release are available under the [PolyForm Shield License 1.0.0](LICENSE). The project is source-available, not OSI open source. Developers may use and modify it for permitted, non-competing purposes, including integrating SATUSEHAT into their own non-competing products; the full license controls. Use to provide a competing product is restricted, even if offered free of charge.

Previously distributed versions, including npm v1.1.1, retain their original MIT grants. Third-party components, standards, and reference material retain their own terms; see [Third-party notices](THIRD_PARTY_NOTICES.md). This change does not restrict independently developed implementations.

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { summarizeConfigSafely } from '../config/env.js';
import { filterEndpoints, SATUSEHAT_ENDPOINTS } from '../knowledge/endpoints.js';
import { listResourceSummaries, listSupportedResourceTypes, SATUSEHAT_RESOURCES } from '../knowledge/resources.js';
import { RECOMMENDED_OUTBOX_ARCHITECTURE, SIMRS_INTEGRATION_BLUEPRINTS } from '../knowledge/simrsBlueprint.js';
import { searchTerminologies } from '../knowledge/terminologies.js';
import { listWorkflowSummaries, SATUSEHAT_WORKFLOWS } from '../knowledge/workflows.js';
import { validateSatusehatPayload } from '../services/payloadValidator.js';
import type { SatusehatClient } from '../services/satusehatClient.js';
import type { EndpointCategory, WorkflowId } from '../types/satusehat.js';

const WORKFLOW_IDS = [
  'master_org_location',
  'patient_practitioner_lookup',
  'consent_kyc',
  'outpatient',
  'emergency',
  'inpatient',
  'laboratory',
  'radiology',
  'pharmacy',
  'anc_pregnancy',
  'inc_delivery',
  'pnc_postnatal',
  'immunization',
  'tuberculosis',
  'stunting_nutrition',
  'ptm_chronic',
] as const;

const ENDPOINT_CATEGORIES = [
  'auth',
  'master',
  'clinical',
  'diagnostic',
  'radiology',
  'pharmacy',
  'immunization',
  'kfa',
  'consent',
  'kyc',
] as const;

function jsonResult(data: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
  };
}

function errorResult(message: string) {
  return {
    isError: true,
    content: [{ type: 'text' as const, text: message }],
  };
}

export function registerSatusehatToolsAndResources(server: McpServer, client: SatusehatClient): void {
  // 1. Playbook Workflow Architecture (16 Playbooks)
  server.tool(
    'satusehat_get_workflow',
    'Ambil alur bisnis & urutan pengiriman resource FHIR R4 SATUSEHAT (16 Playbook Kemenkes: Rajal, IGD, Ranap, Lab, Radiologi, Farmasi, ANC, INC/BBL, PNC, Imunisasi, TBC, Stunting/Gizi, PTM, Consent/KYC, Master Org/Location). Kosongkan workflow_id untuk melihat daftar semua playbook.',
    {
      workflow_id: z.enum(WORKFLOW_IDS).optional().describe('ID playbook SATUSEHAT yang ingin dilihat detailnya.'),
    },
    async ({ workflow_id }) => {
      if (!workflow_id) {
        return jsonResult({
          totalPlaybooks: WORKFLOW_IDS.length,
          availableWorkflows: listWorkflowSummaries(),
        });
      }
      return jsonResult(SATUSEHAT_WORKFLOWS[workflow_id as WorkflowId]);
    },
  );

  // 2. Complete Endpoint Catalog
  server.tool(
    'satusehat_list_endpoints',
    'Cari dan tampilkan katalog lengkap endpoint resmi SATUSEHAT (OAuth2, FHIR R4, KFA v2, Consent v1, KYC v1, Radiologi, Imunisasi, Bundle) beserta method, path, header wajib, dan dependensi.',
    {
      category: z.enum(ENDPOINT_CATEGORIES).optional().describe('Filter kategori endpoint.'),
      search: z.string().optional().describe('Kata kunci pencarian (mis. Encounter, Immunization, ImagingStudy, KFA, nik-ibu).'),
    },
    async ({ category, search }) => {
      const config = client.getConfig();
      const endpoints = filterEndpoints({
        category: category as EndpointCategory | undefined,
        search,
      });
      return jsonResult({
        environment: config.environment,
        baseUrls: config.baseUrls,
        count: endpoints.length,
        endpoints,
      });
    },
  );

  // 3. Detailed FHIR Resource Spec + Example JSON (27 Resources)
  server.tool(
    'satusehat_get_resource_spec',
    'Ambil spesifikasi lengkap dari 27 resource FHIR R4 SATUSEHAT (field wajib, URI identifier, pitfalls, dan contoh JSON payload valid). Kosongkan resource_type untuk melihat semua resource.',
    {
      resource_type: z
        .string()
        .optional()
        .describe('Nama resource FHIR R4 (mis. Encounter, Immunization, ImagingStudy, MedicationAdministration, EpisodeOfCare, Bundle).'),
    },
    async ({ resource_type }) => {
      if (!resource_type) {
        return jsonResult({
          totalResources: listSupportedResourceTypes().length,
          resources: listResourceSummaries(),
        });
      }
      const key = Object.keys(SATUSEHAT_RESOURCES).find(
        (k) => k.toLowerCase() === resource_type.trim().toLowerCase(),
      );
      if (!key) {
        return errorResult(
          `Resource "${resource_type}" belum tersedia. Pilihan: ${listSupportedResourceTypes().join(', ')}`,
        );
      }
      return jsonResult(SATUSEHAT_RESOURCES[key]);
    },
  );

  // 4. Terminology Lookup
  server.tool(
    'satusehat_get_terminology',
    'Cari kode terminologi standar SATUSEHAT (LOINC TTV/Obstetri/APGAR/Stunting, SNOMED Spesimen, DICOM Modality, Vaksin Imunisasi, ICD-10 TBC/PTM, Discharge Disposition, URI resmi Kemkes).',
    {
      query: z.string().optional().describe('Kata kunci pencarian (mis. LOINC, APGAR, Stunting, Sputum, DICOM, BCG, BLPL, KFA).'),
    },
    async ({ query }) => {
      const groups = searchTerminologies(query);
      return jsonResult({ count: groups.length, terminologies: groups });
    },
  );

  // 5. Payload Validator (All 27 Resources)
  server.tool(
    'satusehat_validate_payload',
    'Validasi payload JSON FHIR R4 sebelum dikirim ke SATUSEHAT (cek resourceType, format Reference, timestamp +07:00, URI http/https, jebakan context vs encounter pada MedicationDispense/Administration, patient vs subject pada Immunization/Allergy/NutritionOrder, Encounter finished, dan Bundle transaction).',
    {
      payload_json: z.string().describe('String JSON payload resource FHIR R4 yang akan divalidasi.'),
    },
    async ({ payload_json }) => {
      try {
        const parsed: unknown = JSON.parse(payload_json);
        return jsonResult(validateSatusehatPayload(parsed));
      } catch (error: unknown) {
        const detail = error instanceof Error ? error.message : String(error);
        return errorResult(`JSON tidak valid: ${detail}`);
      }
    },
  );

  // 6. Generic SIMRS Blueprint & Outbox Architecture
  server.tool(
    'satusehat_get_simrs_blueprint',
    'Tampilkan blueprint arsitektur integrasi SIMRS/EMR ke SATUSEHAT (kolom wajib per modul, trigger sinkronisasi, dan pola Transactional Outbox + Exponential Backoff).',
    {
      domain_filter: z.string().optional().describe('Filter domain (mis. Pasien, Farmasi, Lab, Radiologi, Imunisasi, Kunjungan).'),
    },
    async ({ domain_filter }) => {
      const needle = domain_filter?.trim().toLowerCase();
      const blueprints = needle
        ? SIMRS_INTEGRATION_BLUEPRINTS.filter((b) =>
            [b.domain, ...b.typicalTables, ...b.fhirResources].join(' ').toLowerCase().includes(needle),
          )
        : SIMRS_INTEGRATION_BLUEPRINTS;
      return jsonResult({
        provider: 'IgnitronDev (PT Ignitron Infrastruktur Teknologi)',
        moduleCount: blueprints.length,
        blueprints,
        recommendedOutboxArchitecture: RECOMMENDED_OUTBOX_ARCHITECTURE,
      });
    },
  );

  // 7. Config Check
  server.tool(
    'satusehat_check_config',
    'Cek environment aktif (development/staging/production), Base URL, dan apakah kredensial OAuth2 SATUSEHAT sudah terpasang (tanpa membocorkan secret).',
    {},
    async () => jsonResult(summarizeConfigSafely(client.getConfig())),
  );

  // 8. Live OAuth2 Token Check
  server.tool(
    'satusehat_test_auth',
    'Uji autentikasi OAuth2 client_credentials ke SATUSEHAT sesuai environment aktif dan laporkan status token + expiry (tanpa menampilkan token mentah).',
    {
      force_refresh: z.boolean().optional().default(false).describe('Paksa ambil token baru dari server OAuth2.'),
    },
    async ({ force_refresh }) => {
      try {
        const token = await client.getAccessToken(force_refresh);
        return jsonResult({
          authenticated: true,
          environment: client.getConfig().environment,
          organizationName: token.organizationName ?? null,
          expiresAt: new Date(token.expiresAtMs).toISOString(),
          tokenPreview: `${token.accessToken.slice(0, 8)}...`,
        });
      } catch (error: unknown) {
        return errorResult(error instanceof Error ? error.message : String(error));
      }
    },
  );

  // 9. Live Read-Only FHIR R4 GET
  server.tool(
    'satusehat_fhir_get',
    'Jalankan query GET read-only ke SATUSEHAT FHIR R4 API (lookup Patient/Practitioner by NIK, Organization, Location, Encounter, dll).',
    {
      resource_path: z.string().describe('Path relatif FHIR R4, mis. "/Patient", "/Practitioner", atau "/Encounter/{id}".'),
      query_params: z
        .record(z.string(), z.string())
        .optional()
        .describe('Query parameter key-value, mis. {"identifier": "https://fhir.kemkes.go.id/id/nik|3309..."}.'),
    },
    async ({ resource_path, query_params }) => {
      try {
        return jsonResult(await client.fhirGet(resource_path, query_params));
      } catch (error: unknown) {
        return errorResult(error instanceof Error ? error.message : String(error));
      }
    },
  );

  // 10. Live KFA v2 Search & Detail
  server.tool(
    'satusehat_kfa_search',
    'Cari kode obat/vaksin/alkes dari API KFA v2 SATUSEHAT.',
    {
      keyword: z.string().describe('Kata kunci produk (mis. Paracetamol 500, Amoxicillin, Vaksin BCG).'),
      product_type: z.enum(['farmasi', 'alkes']).optional().default('farmasi'),
      page: z.number().int().min(1).optional().default(1),
      size: z.number().int().min(1).max(50).optional().default(10),
    },
    async ({ keyword, product_type, page, size }) => {
      try {
        return jsonResult(await client.searchKfa({ keyword, productType: product_type, page, size }));
      } catch (error: unknown) {
        return errorResult(error instanceof Error ? error.message : String(error));
      }
    },
  );

  server.tool(
    'satusehat_kfa_detail',
    'Ambil detail lengkap satu kode produk KFA v2 (zat aktif, kekuatan, bentuk sediaan, NIE, POA/POV).',
    {
      kfa_code: z.string().describe('Kode KFA produk, mis. "93001019".'),
    },
    async ({ kfa_code }) => {
      try {
        return jsonResult(await client.getKfaDetail(kfa_code));
      } catch (error: unknown) {
        return errorResult(error instanceof Error ? error.message : String(error));
      }
    },
  );

  // 11. Live Consent GET
  server.tool(
    'satusehat_consent_get',
    'Cek status General Consent (OPTIN/OPTOUT) pasien di layanan Consent v1 SATUSEHAT berdasarkan Patient IHS Number.',
    {
      patient_ihs_id: z.string().describe('IHS Number pasien SATUSEHAT.'),
    },
    async ({ patient_ihs_id }) => {
      try {
        return jsonResult(await client.getConsent(patient_ihs_id));
      } catch (error: unknown) {
        return errorResult(error instanceof Error ? error.message : String(error));
      }
    },
  );

  // 12. Optional Sandbox-Only Write Tester (strictly blocked on production!)
  server.tool(
    'satusehat_sandbox_write',
    'Uji kirim POST/PUT resource FHIR R4 ke SATUSEHAT Sandbox/Staging (diblokir total di production; aktif hanya jika SATUSEHAT_ALLOW_SANDBOX_WRITE=true). Payload otomatis divalidasi dulu sebelum dikirim.',
    {
      method: z.enum(['POST', 'PUT']),
      resource_path: z.string().describe('Path relatif FHIR R4, mis. "/Encounter" atau "/Encounter/{id}".'),
      payload_json: z.string().describe('JSON payload resource FHIR R4.'),
    },
    async ({ method, resource_path, payload_json }) => {
      try {
        const parsed: unknown = JSON.parse(payload_json);
        const validation = validateSatusehatPayload(parsed);
        if (!validation.valid) {
          return errorResult(`Payload gagal validasi sebelum kirim:\n${JSON.stringify(validation, null, 2)}`);
        }
        return jsonResult(
          await client.fhirSandboxWrite(method, resource_path, parsed as Record<string, unknown>),
        );
      } catch (error: unknown) {
        return errorResult(error instanceof Error ? error.message : String(error));
      }
    },
  );

  // MCP Resources
  server.resource(
    'satusehat-endpoints',
    'satusehat://catalog/endpoints',
    { mimeType: 'application/json', description: 'Katalog lengkap endpoint SATUSEHAT (OAuth2, FHIR R4, KFA v2, Consent, KYC).' },
    async () => ({
      contents: [{ uri: 'satusehat://catalog/endpoints', mimeType: 'application/json', text: JSON.stringify(SATUSEHAT_ENDPOINTS, null, 2) }],
    }),
  );

  server.resource(
    'satusehat-workflows',
    'satusehat://catalog/workflows',
    { mimeType: 'application/json', description: '16 Playbook alur bisnis lengkap SATUSEHAT (Rajal, IGD, Ranap, Lab, Radiologi, Farmasi, ANC, INC/BBL, PNC, Imunisasi, TBC, Stunting, PTM).' },
    async () => ({
      contents: [{ uri: 'satusehat://catalog/workflows', mimeType: 'application/json', text: JSON.stringify(SATUSEHAT_WORKFLOWS, null, 2) }],
    }),
  );

  server.resource(
    'satusehat-resources',
    'satusehat://catalog/resources',
    { mimeType: 'application/json', description: 'Spesifikasi lengkap 27 FHIR R4 resources SATUSEHAT beserta contoh payload valid.' },
    async () => ({
      contents: [{ uri: 'satusehat://catalog/resources', mimeType: 'application/json', text: JSON.stringify(SATUSEHAT_RESOURCES, null, 2) }],
    }),
  );

  server.resource(
    'satusehat-simrs-blueprint',
    'satusehat://architecture/simrs-blueprint',
    { mimeType: 'application/json', description: 'Blueprint generik integrasi SIMRS/EMR Indonesia ke SATUSEHAT & Transactional Outbox.' },
    async () => ({
      contents: [
        {
          uri: 'satusehat://architecture/simrs-blueprint',
          mimeType: 'application/json',
          text: JSON.stringify(
            { blueprints: SIMRS_INTEGRATION_BLUEPRINTS, outbox: RECOMMENDED_OUTBOX_ARCHITECTURE },
            null,
            2,
          ),
        },
      ],
    }),
  );
}

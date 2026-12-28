import { z } from 'zod/v4';
import { filterEndpoints } from '../knowledge/endpoints.js';
import { listResourceSummaries, listSupportedResourceTypes, SATUSEHAT_RESOURCES } from '../knowledge/resources.js';
import { RECOMMENDED_OUTBOX_ARCHITECTURE, SIMRS_INTEGRATION_BLUEPRINTS } from '../knowledge/simrsBlueprint.js';
import { searchTerminologies } from '../knowledge/terminologies.js';
import { listWorkflowSummaries, SATUSEHAT_WORKFLOWS } from '../knowledge/workflows.js';
import { diagnoseSatusehatResponse } from '../services/responseDiagnosis.js';
import { validateSatusehatPayload } from '../services/payloadValidator.js';
import type { SatusehatEnvConfig, WorkflowId } from '../types/satusehat.js';

const WORKFLOW_IDS = Object.keys(SATUSEHAT_WORKFLOWS) as WorkflowId[];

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
  'kyc', 'billing', 'logistics', 'documents', 'platform',
] as const;

export function jsonResult(data: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }],
  };
}

export function errorResult(message: string) {
  return {
    isError: true,
    content: [{ type: 'text' as const, text: message }],
  };
}

type ToolResult = ReturnType<typeof jsonResult> | ReturnType<typeof errorResult>;
type LocalConfig = Pick<SatusehatEnvConfig, 'environment' | 'baseUrls'>;

function offlineTool<T extends z.ZodRawShape>(
  name: string,
  description: string,
  shape: T,
  handler: (args: z.output<z.ZodObject<T>>, config?: LocalConfig) => ToolResult,
) {
  const schema = z.object(shape);
  return {
    name, description, schema,
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    run(args: unknown, config?: LocalConfig): ToolResult {
      const parsed = schema.safeParse(args);
      if (!parsed.success) return errorResult('Argumen tool tidak valid. Periksa inputSchema.');
      return handler(parsed.data, config);
    },
  };
}

export const OFFLINE_TOOLS = [
  // 1. Playbook Workflow Architecture
  offlineTool(
    'satusehat_get_workflow',
    'Baca playbook integrasi SATUSEHAT dari katalog lokal, tanpa autentikasi atau konfigurasi environment. Hasil JSON berisi daftar alur atau satu playbook (urutan integrasi, contoh, referensi); koleksi dan workflow yang tidak cocok menghasilkan isError. Gunakan untuk urutan bisnis, bukan pencarian endpoint atau spesifikasi field.',
    {
      collection: z.string().optional().describe('Key koleksi yang persis, misalnya 49; jika diisi bersama workflow_id keduanya harus cocok.'),
      workflow_id: z.enum(WORKFLOW_IDS).optional().describe('ID playbook SATUSEHAT yang ingin dilihat detailnya.'),
    },
    ({ workflow_id, collection }) => {
      if (collection) {
        const selected = Object.values(SATUSEHAT_WORKFLOWS).find(flow => flow.collection?.key === collection);
        if (!selected || (workflow_id && selected.id !== workflow_id)) return errorResult('Koleksi dan workflow tidak cocok.');
        return jsonResult(selected);
      }
      if (!workflow_id) {
        return jsonResult({
          totalPlaybooks: WORKFLOW_IDS.length,
          availableWorkflows: listWorkflowSummaries(),
        });
      }
      return jsonResult(SATUSEHAT_WORKFLOWS[workflow_id]);
    },
  ),

  // 2. Complete Endpoint Catalog
  offlineTool(
    'satusehat_list_endpoints',
    'Baca katalog endpoint lokal (method, path, header, dependensi) tanpa kredensial atau request API. Hasil JSON count dan endpoints yang dipaginasi; pada server lokal juga memuat environment dan baseUrls. Filter tanpa hasil mengembalikan daftar kosong, argumen salah menghasilkan isError. Cocok untuk memilih endpoint, bukan menjalankan request.',
    {
      method: z.enum(['GET', 'POST', 'PUT', 'PATCH']).optional().describe('Filter HTTP method; kosongkan untuk semua method.'),
      collection: z.string().optional().describe('Nomor koleksi Postman, misalnya 01 atau 49.'),
      offset: z.number().int().min(0).optional().describe('Jumlah endpoint yang dilewati setelah filter (default 0).'),
      limit: z.number().int().positive().max(250).optional().describe('Maksimum endpoint hasil (1–250); kosongkan untuk semua hasil tersisa.'),
      category: z.enum(ENDPOINT_CATEGORIES).optional().describe('Filter kategori endpoint.'),
      search: z.string().optional().describe('Kata kunci pencarian (mis. Encounter, Immunization, ImagingStudy, KFA, nik-ibu).'),
    },
    ({ category, search, collection, method, offset = 0, limit }, config) => {
      const endpoints = filterEndpoints({
        category, search, collection, method,
      });
      return jsonResult({
        ...(config && { environment: config.environment, baseUrls: config.baseUrls }),
        count: endpoints.length,
        endpoints: endpoints.slice(offset, limit ? offset + limit : undefined),
      });
    },
  ),

  // 3. Detailed FHIR Resource Spec + Example JSON
  offlineTool(
    'satusehat_get_resource_spec',
    'Baca spesifikasi lokal resource FHIR atau JSON khusus SATUSEHAT tanpa autentikasi atau konfigurasi environment. Hasil JSON daftar target atau detail aturan field, sumber dan contoh sintetis; tipe tidak dikenal menghasilkan isError beserta pilihan. Gunakan untuk menyusun payload, bukan memvalidasi payload yang sudah dibuat.',
    {
      resource_type: z
        .string()
        .optional()
        .describe('Nama resource FHIR R4 (mis. Encounter, Immunization, ImagingStudy, MedicationAdministration, EpisodeOfCare, Bundle).'),
    },
    ({ resource_type }) => {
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
          `Resource belum tersedia. Pilihan: ${listSupportedResourceTypes().join(', ')}`,
        );
      }
      return jsonResult(SATUSEHAT_RESOURCES[key]);
    },
  ),

  // 4. Terminology Lookup
  offlineTool(
    'satusehat_get_terminology',
    'Cari terminologi (LOINC, SNOMED, ICD-10, DICOM, URI Kemkes) dalam katalog lokal read-only tanpa autentikasi atau environment khusus. Kembalikan JSON count dan terminologies; pencarian tanpa hasil memberi daftar kosong, argumen salah menghasilkan isError. Untuk pencarian produk KFA terbaru gunakan satusehat_kfa_search (hanya tersedia di server lokal).',
    {
      query: z.string().optional().describe('Kata kunci pencarian (mis. LOINC, APGAR, Stunting, Sputum, DICOM, BCG, BLPL, KFA).'),
    },
    ({ query }) => {
      const groups = searchTerminologies(query);
      return jsonResult({ count: groups.length, terminologies: groups });
    },
  ),

  // 5. Payload Validator
  offlineTool(
    'satusehat_validate_payload',
    'Validasi JSON sintetis terhadap aturan FHIR R4, Bundle transaction/batch dan JSON khusus SATUSEHAT secara read-only tanpa kredensial atau request API. Hasil JSON valid, resourceType, errors, warnings; JSON/argumen tidak valid menghasilkan isError, pelanggaran aturan menghasilkan valid=false. Gunakan sebelum write; lolos cek lokal bukan jaminan diterima SATUSEHAT. Jangan masukkan data pasien asli.',
    {
      resource_type: z.string().optional().describe('Untuk JSON tanpa resourceType, pilih BillingStatus atau ChargeItemResponse.'),
      payload_json: z.string().describe('String JSON SATUSEHAT. Gunakan data dummy saja di endpoint publik.'),
    },
    ({ payload_json, resource_type }) => {
      try {
        const parsed: unknown = JSON.parse(payload_json);
        return jsonResult(validateSatusehatPayload(parsed, resource_type));
      } catch {
        return errorResult('JSON tidak valid.');
      }
    },
  ),

  offlineTool(
    'satusehat_diagnose_response',
    'Diagnosis respons SATUSEHAT secara offline dari status HTTP atau respons JSON yang sudah disanitasi. Bedakan kegagalan autentikasi, lookup tanpa hasil, OperationOutcome, dan kegagalan per entri Bundle. Hasil berisi kategori, ringkasan dan langkah cek. Gunakan contoh sintetis di endpoint publik. Jangan sertakan kredensial, NIK, atau data pasien.',
    {
      http_status: z.number().int().min(100).max(599).optional().describe('Status HTTP seperti 200, 401, 404, atau 422.'),
      response_json: z.string().max(262144).optional().describe('Respons JSON yang sudah disanitasi dan bebas data pasien, maksimal 262144 karakter.'),
    },
    ({ http_status, response_json }) => {
      if (http_status === undefined && response_json === undefined) return errorResult('Berikan status HTTP atau respons JSON.');
      let response: unknown;
      if (response_json !== undefined) {
        try {
          response = JSON.parse(response_json);
        } catch {
          return errorResult('Respons JSON tidak valid.');
        }
        if (!response || typeof response !== 'object' || Array.isArray(response)) return errorResult('Respons JSON harus berupa objek.');
      }
      return jsonResult(diagnoseSatusehatResponse(http_status, response));
    },
  ),

  // 6. Generic SIMRS Blueprint & Outbox Architecture
  offlineTool(
    'satusehat_get_simrs_blueprint',
    'Baca blueprint SIMRS/EMR dan Transactional Outbox lokal tanpa autentikasi atau environment khusus. Hasil JSON provider, moduleCount, blueprints dan recommendedOutboxArchitecture; filter tanpa kecocokan memberi nol modul, argumen salah menghasilkan isError. Gunakan untuk desain integrasi lintas modul, bukan urutan satu workflow.',
    {
      domain_filter: z.string().optional().describe('Filter domain (mis. Pasien, Farmasi, Lab, Radiologi, Imunisasi, Kunjungan).'),
    },
    ({ domain_filter }) => {
      const needle = domain_filter?.trim().toLowerCase();
      const blueprints = needle
        ? SIMRS_INTEGRATION_BLUEPRINTS.filter((b) =>
            [b.domain, ...b.typicalTables, ...b.fhirResources].join(' ').toLowerCase().includes(needle),
          )
        : SIMRS_INTEGRATION_BLUEPRINTS;
      return jsonResult({
        provider: 'IgnitronDev',
        moduleCount: blueprints.length,
        blueprints,
        recommendedOutboxArchitecture: RECOMMENDED_OUTBOX_ARCHITECTURE,
      });
    },
  ),
];

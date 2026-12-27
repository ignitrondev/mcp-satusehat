import { z } from 'zod/v4';
import { filterEndpoints } from '../knowledge/endpoints.js';
import { listResourceSummaries, listSupportedResourceTypes, SATUSEHAT_RESOURCES } from '../knowledge/resources.js';
import { RECOMMENDED_OUTBOX_ARCHITECTURE, SIMRS_INTEGRATION_BLUEPRINTS } from '../knowledge/simrsBlueprint.js';
import { searchTerminologies } from '../knowledge/terminologies.js';
import { listWorkflowSummaries, SATUSEHAT_WORKFLOWS } from '../knowledge/workflows.js';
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
    'Cari panduan integrasi SATUSEHAT, urutan contoh, referensi Postman dan cakupan modul. Kosongkan workflow_id untuk melihat semua alur.',
    {
      collection: z.string().optional().describe('Nomor koleksi seperti 49, atau nama koleksi pendukung.'),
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
    'Cari dan tampilkan katalog lengkap endpoint resmi SATUSEHAT (OAuth2, FHIR R4, KFA v2, Consent v1, KYC v1, Radiologi, Imunisasi, Bundle) beserta method, path, header wajib, dan dependensi.',
    {
      method: z.enum(['GET', 'POST', 'PUT', 'PATCH']).optional(),
      collection: z.string().optional().describe('Nomor koleksi Postman, misalnya 01 atau 49.'),
      offset: z.number().int().min(0).optional(),
      limit: z.number().int().positive().max(250).optional(),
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
    'Lihat aturan lokal, sumber dan contoh sintetis untuk resource FHIR atau JSON khusus SATUSEHAT. Kosongkan resource_type untuk daftar target.',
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
    'Cari kode terminologi standar SATUSEHAT (LOINC TTV/Obstetri/APGAR/Stunting, SNOMED Spesimen, DICOM Modality, Vaksin Imunisasi, ICD-10 TBC/PTM, Discharge Disposition, URI resmi Kemkes).',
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
    'Validasi payload JSON FHIR R4 sebelum dikirim ke SATUSEHAT (cek resourceType, format Reference, timestamp UTC +00:00, URI http/https, jebakan context vs encounter pada MedicationDispense/Administration, patient vs subject pada Immunization/Allergy/NutritionOrder, Encounter finished, dan Bundle transaction).',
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

  // 6. Generic SIMRS Blueprint & Outbox Architecture
  offlineTool(
    'satusehat_get_simrs_blueprint',
    'Tampilkan blueprint arsitektur integrasi SIMRS/EMR ke SATUSEHAT (kolom wajib per modul, trigger sinkronisasi, dan pola Transactional Outbox + Exponential Backoff).',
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

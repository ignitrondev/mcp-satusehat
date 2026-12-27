import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod/v4';
import { summarizeConfigSafely } from '../config/env.js';
import { SATUSEHAT_ENDPOINTS } from '../knowledge/endpoints.js';
import { SATUSEHAT_RESOURCES } from '../knowledge/resources.js';
import { SATUSEHAT_WORKFLOWS } from '../knowledge/workflows.js';
import { RECOMMENDED_OUTBOX_ARCHITECTURE, SIMRS_INTEGRATION_BLUEPRINTS } from '../knowledge/simrsBlueprint.js';
import type { SatusehatClient } from '../services/satusehatClient.js';
import { errorResult, jsonResult, OFFLINE_TOOLS } from './offlineTools.js';

export function registerSatusehatToolsAndResources(server: McpServer, client: SatusehatClient): void {
  for (const tool of OFFLINE_TOOLS) {
    server.registerTool(tool.name, { description: tool.description, inputSchema: tool.schema },
      async (args: unknown) => tool.run(args, client.getConfig()));
  }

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
      let parsed: unknown;
      try {
        parsed = JSON.parse(payload_json);
      } catch {
        return errorResult('JSON tidak valid.');
      }
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return errorResult('Payload harus JSON object.');
      try {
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
    { mimeType: 'application/json', description: 'Panduan integrasi klinis, administrasi dan platform SATUSEHAT.' },
    async () => ({
      contents: [{ uri: 'satusehat://catalog/workflows', mimeType: 'application/json', text: JSON.stringify(SATUSEHAT_WORKFLOWS, null, 2) }],
    }),
  );

  server.resource(
    'satusehat-resources',
    'satusehat://catalog/resources',
    { mimeType: 'application/json', description: 'Katalog FHIR dan JSON khusus SATUSEHAT beserta sumber dan contoh sintetis.' },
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

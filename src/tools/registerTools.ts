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
    server.registerTool(tool.name, { description: tool.description, inputSchema: tool.schema, annotations: tool.annotations },
      async (args: unknown) => tool.run(args, client.getConfig()));
  }

  // 7. Config Check
  server.tool(
    'satusehat_check_config',
    'Periksa konfigurasi lokal read-only tanpa autentikasi atau request API. Hasil JSON environment, baseUrls, flag kredensial/write, timeout dan preview ID organisasi; tidak menampilkan secret/token. Konfigurasi belum lengkap dilaporkan melalui flag, argumen salah menghasilkan isError. Gunakan sebelum satusehat_test_auth yang menghubungi OAuth2.',
    {},
    { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    async () => jsonResult(summarizeConfigSafely(client.getConfig())),
  );

  // 8. Live OAuth2 Token Check
  server.tool(
    'satusehat_test_auth',
    'Uji OAuth2 client_credentials di SATUSEHAT_ENV aktif (default staging); perlu SATUSEHAT_CLIENT_ID dan SATUSEHAT_CLIENT_SECRET. Tidak menulis resource klinis, tetapi dapat meminta token baru dan memperbarui cache. Hasil JSON authenticated, environment, organizationName dan expiresAt tanpa token; kegagalan konfigurasi, jaringan atau OAuth menghasilkan isError. Gunakan setelah satusehat_check_config untuk memastikan autentikasi.',
    {
      force_refresh: z.boolean().optional().default(false).describe('Paksa ambil token baru dari server OAuth2.'),
    },
    { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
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
    'GET read-only resource FHIR R4 dari SATUSEHAT_ENV aktif (default staging); perlu SATUSEHAT_CLIENT_ID dan SATUSEHAT_CLIENT_SECRET. Hasil JSON status, url dan data (identifier tertentu disamarkan; respons masih dapat memuat data klinis). Path tidak valid, kegagalan autentikasi, HTTP atau jaringan menghasilkan isError. Gunakan untuk lookup live, bukan katalog lokal; jangan kirim data pasien asli ke AI.',
    {
      resource_path: z.string().describe('Path relatif FHIR R4, mis. "/Patient", "/Practitioner", atau "/Encounter/{id}".'),
      query_params: z
        .record(z.string(), z.string())
        .optional()
        .describe('Query parameter key-value, mis. {"identifier": "https://fhir.kemkes.go.id/id/nik|3309..."}.'),
    },
    { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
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
    'Cari produk farmasi/alkes secara GET read-only ke KFA v2 pada SATUSEHAT_ENV aktif (default staging); perlu SATUSEHAT_CLIENT_ID dan SATUSEHAT_CLIENT_SECRET. Hasil JSON status, url dan data dari upstream, dipaginasi; kegagalan auth/HTTP/jaringan menghasilkan isError. Gunakan kata kunci bila belum tahu kode, lalu satusehat_kfa_detail untuk detail satu kode.',
    {
      keyword: z.string().describe('Kata kunci produk (mis. Paracetamol 500, Amoxicillin, Vaksin BCG).'),
      product_type: z.enum(['farmasi', 'alkes']).optional().default('farmasi').describe('Jenis produk KFA: farmasi atau alkes (default farmasi).'),
      page: z.number().int().min(1).optional().default(1).describe('Nomor halaman hasil KFA, mulai dari 1 (default 1).'),
      size: z.number().int().min(1).max(50).optional().default(10).describe('Jumlah produk per halaman, 1–50 (default 10).'),
    },
    { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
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
    'Ambil detail satu produk dengan GET read-only berdasarkan kode KFA v2 di SATUSEHAT_ENV aktif (default staging); perlu SATUSEHAT_CLIENT_ID dan SATUSEHAT_CLIENT_SECRET. Hasil JSON status, url dan data upstream; kode kosong atau kegagalan auth/HTTP/jaringan menghasilkan isError. Jika kode belum diketahui gunakan satusehat_kfa_search.',
    {
      kfa_code: z.string().describe('Kode KFA produk, mis. "93001019".'),
    },
    { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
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
    'GET read-only status General Consent via Consent v1 berdasarkan Patient IHS Number di SATUSEHAT_ENV aktif (default staging); perlu SATUSEHAT_CLIENT_ID dan SATUSEHAT_CLIENT_SECRET. Hasil JSON status, url dan data upstream; ID kosong atau kegagalan auth/HTTP/jaringan menghasilkan isError. Gunakan ini untuk consent, bukan satusehat_fhir_get; gunakan data uji sintetis.',
    {
      patient_ihs_id: z.string().describe('IHS Number pasien SATUSEHAT.'),
    },
    { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true },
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
    'Uji POST/PUT FHIR R4 yang mengubah data sandbox; perlu SATUSEHAT_CLIENT_ID, SATUSEHAT_CLIENT_SECRET dan SATUSEHAT_ALLOW_SANDBOX_WRITE=true di staging/development. Production selalu diblokir. Bundle transaction/batch dikirim lewat POST "/". Validasi lokal dan kecocokan method/path diperiksa sebelum request. Hasil JSON status, url dan data upstream; JSON, validasi, izin atau request gagal menghasilkan isError. Untuk cek tanpa write gunakan satusehat_validate_payload; hanya data sintetis, jangan ulang POST sembarangan.',
    {
      method: z.enum(['POST', 'PUT']).describe('POST untuk membuat resource atau mengirim Bundle; PUT untuk memperbarui resource berdasarkan ID.'),
      resource_path: z.string().describe('Path relatif FHIR R4: "/Encounter" untuk POST, "/Encounter/{id}" untuk PUT, atau "/" untuk POST Bundle.'),
      payload_json: z.string().describe('String JSON resource FHIR R4 atau Bundle transaction/batch dengan data sintetis.'),
    },
    { readOnlyHint: false, destructiveHint: true, idempotentHint: false, openWorldHint: true },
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

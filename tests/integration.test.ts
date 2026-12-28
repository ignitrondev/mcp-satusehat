import { afterEach, describe, expect, it, vi } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { loadSatusehatConfig } from '../src/config/env.js';
import { SATUSEHAT_RESOURCES } from '../src/knowledge/resources.js';
import { SatusehatClient } from '../src/services/satusehatClient.js';
import { registerSatusehatToolsAndResources } from '../src/tools/registerTools.js';
import worker from '../worker/src/worker.js';

const info = { name: 'test', version: '1' };
const remoteUrl = new URL('https://local.invalid/mcp');
const env = { ASSETS: { async fetch() { throw new Error('Unexpected asset request'); } } };
const workerFetch = (request: Request) => worker.fetch(request, env);
const protocol = new Client(info);
const local = new Client(info);
const config = loadSatusehatConfig({
  SATUSEHAT_CLIENT_ID: 'test-client',
  SATUSEHAT_CLIENT_SECRET: 'test-secret',
  SATUSEHAT_ALLOW_SANDBOX_WRITE: 'true',
});

async function connectLocal(activeConfig = config) {
  const server = new McpServer(info);
  registerSatusehatToolsAndResources(server, new SatusehatClient(activeConfig));
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  await local.connect(clientTransport);
}

afterEach(async () => {
  vi.unstubAllGlobals();
  await Promise.all([local.close(), protocol.close()]);
});

describe('Worker and local MCP', () => {
  it('supports SDK initialization, ping and identical offline schemas and results', async () => {
    await connectLocal();
    await protocol.connect(new StreamableHTTPClientTransport(remoteUrl, {
      fetch: (url, init) => workerFetch(new Request(url, init)),
    }));
    expect(await protocol.ping()).toEqual({});
    const remoteTools = (await protocol.listTools()).tools;
    const localTools = (await local.listTools()).tools;
    expect(localTools).toHaveLength(14);
    expect((await local.listResources()).resources).toHaveLength(4);
    expect(remoteTools).toHaveLength(7);
    for (const tool of localTools) {
      expect(tool.description?.trim()).toBeTruthy();
      const writes = tool.name === 'satusehat_sandbox_write';
      const auth = tool.name === 'satusehat_test_auth';
      const offline = remoteTools.some(remote => remote.name === tool.name) || tool.name === 'satusehat_check_config';
      expect(tool.annotations).toMatchObject({
        readOnlyHint: !writes && !auth,
        destructiveHint: writes,
        idempotentHint: !writes && !auth,
        openWorldHint: !offline,
      });
      for (const property of Object.values(tool.inputSchema.properties ?? {})) {
        expect((property as { description?: string }).description?.trim()).toBeTruthy();
      }
    }
    for (const tool of remoteTools) {
      const counterpart = localTools.find(t => t.name === tool.name)!;
      expect(tool.description).toEqual(counterpart.description);
      expect(tool.annotations).toEqual(counterpart.annotations);
      expect(tool.inputSchema.properties).toEqual(counterpart.inputSchema.properties);
      expect(tool.inputSchema.required).toEqual(counterpart.inputSchema.required);
    }
    for (const name of ['satusehat_get_workflow', 'satusehat_get_simrs_blueprint', 'satusehat_validate_payload']) {
      const args = name.endsWith('payload') ? { payload_json: '{"resourceType":"Medication"}' } : {};
      const call = { name, arguments: args };
      const result = await protocol.callTool(call);
      expect(result.content).toEqual((await local.callTool(call)).content);
      if (name.endsWith('payload')) expect(JSON.stringify(result.content)).toContain('false');
    }
    const custom = SATUSEHAT_RESOURCES.BillingStatus!.examplePayload;
    for (const client of [local, protocol]) {
      const request = async (name: string, args: Record<string, unknown>) => {
        const result = await client.callTool({ name: 'satusehat_' + name, arguments: args });
        expect(result.isError).toBeFalsy();
        return JSON.parse((result.content as { text: string }[])[0]!.text);
      };
      expect(await request('diagnose_response', {
        http_status: 200, response_json: '{"resourceType":"Bundle","type":"searchset","total":0}',
      })).toMatchObject({ category: 'no_match' });
      expect((await request('get_workflow', { collection: '49' })).id).toBe('birth_registration');
      expect((await request('get_resource_spec', { resource_type: 'task' })).sources.kemkes.fieldPaths).toContain('intent');
      expect((await request('list_endpoints', { method: 'PATCH', limit: 2 })).endpoints).toHaveLength(2);
      expect((await request('validate_payload', {
        resource_type: 'BillingStatus', payload_json: JSON.stringify(custom),
      })).valid).toBe(true);
    }
    await expect(protocol.callTool({ name: 'satusehat_test_auth', arguments: {} })).rejects.toThrow(/Unknown remote tool/);
  });

  it('handles unsupported streams, malformed requests and notifications without falling through to Astro', async () => {
    expect((await workerFetch(new Request(remoteUrl))).status).toBe(405);
    const post = (body: string) => workerFetch(new Request(remoteUrl, { method: 'POST', body }));
    expect((await post('{')).status).toBe(400);
    expect((await post('null')).status).toBe(400);
    expect((await post('{"jsonrpc":"2.0","method":"notifications/cancelled"}')).status).toBe(202);
    const response = await post('{"jsonrpc":"2.0","id":0,"method":"unknown"}');
    expect(await response.json()).toMatchObject({ id: 0, error: { code: -32601 } });
  });

  it('exposes the same validator via HTTP and does not echo invalid JSON', async () => {
    const post = (body: string) => workerFetch(new Request(new URL('/api/validate', remoteUrl), { method: 'POST', body }));
    expect(await (await post('{"resourceType":"Specimen"}')).json()).toMatchObject({ valid: false });
    const response = await workerFetch(new Request(new URL('/api/validate?resource_type=ChargeItemResponse', remoteUrl), {
      method: 'POST', body: JSON.stringify(SATUSEHAT_RESOURCES.ChargeItemResponse!.examplePayload),
    }));
    expect(await response.json()).toMatchObject({ valid: true, resourceType: 'ChargeItemResponse' });
    const invalid = await post('private-data');
    expect(invalid.status).toBe(400);
    expect(await invalid.text()).not.toContain('private-data');
  });
});

const token = () => Response.json({ access_token: 'dummy-token', expires_in: 3600 });
const medication = SATUSEHAT_RESOURCES.Medication!.examplePayload;
const call = (name: string, args: Record<string, unknown> = {}) => local.callTool({ name: 'satusehat_' + name, arguments: args });

describe('live tools with simulated SATUSEHAT responses', () => {
  const bundle = (type: 'transaction' | 'batch' = 'transaction') => ({
    resourceType: 'Bundle',
    type,
    entry: [{
      fullUrl: 'urn:uuid:11111111-1111-4111-8111-111111111111',
      resource: medication,
      request: { method: 'POST', url: 'Medication' },
    }],
  });
  const bundleArgs = (resource_path: string, type: 'transaction' | 'batch' = 'transaction') => ({
    method: 'POST',
    resource_path,
    payload_json: JSON.stringify(bundle(type)),
  });

  it.each(['transaction', 'batch'] as const)('POSTs a valid %s Bundle to the sandbox FHIR root', async (type) => {
    await connectLocal();
    const response = { resourceType: 'Bundle', type: type + '-response', entry: [] };
    const fetch = vi.fn().mockResolvedValueOnce(token()).mockResolvedValueOnce(Response.json(response));
    vi.stubGlobal('fetch', fetch);
    const result = await call('sandbox_write', bundleArgs('/', type));
    expect(result.isError).toBeFalsy();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1]![0]).toBe(config.baseUrls.fhirR4 + '/');
    expect(fetch.mock.calls[1]![1].method).toBe('POST');
    expect(JSON.parse(fetch.mock.calls[1]![1].body)).toEqual(bundle(type));
    expect(JSON.parse((result.content as { text: string }[])[0]!.text)).toMatchObject({
      status: 200, data: response,
    });
  });

  it('rejects POST /Bundle before any upstream request', async () => {
    await connectLocal();
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const result = await call('sandbox_write', bundleArgs('/Bundle'));
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result)).toContain('resourcePath');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('blocks Bundle writes in production even if sandbox write was requested', async () => {
    const production = loadSatusehatConfig({
      SATUSEHAT_ENV: 'production',
      SATUSEHAT_CLIENT_ID: 'test-client',
      SATUSEHAT_CLIENT_SECRET: 'test-secret',
      SATUSEHAT_ALLOW_SANDBOX_WRITE: 'true',
    });
    await connectLocal(production);
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const result = await call('sandbox_write', bundleArgs('/'));
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result)).toContain('production');
    expect(fetch).not.toHaveBeenCalled();
  });


  it.each([
    ['fhir_get', { resource_path: '/Patient' }],
    ['kfa_search', { keyword: 'example' }],
    ['kfa_detail', { kfa_code: '123' }],
    ['consent_get', { patient_ihs_id: 'example' }],
    ['sandbox_write', { method: 'POST', resource_path: '/Medication', payload_json: JSON.stringify(medication) }],
  ] as const)('marks HTTP errors for %s and suppresses sensitive diagnostics', async (name, args) => {
    await connectLocal();
    const fetch = vi.fn().mockResolvedValueOnce(token()).mockResolvedValueOnce(new Response('private-data', { status: 422 }));
    vi.stubGlobal('fetch', fetch);
    const result = await call(name, args);
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result)).toContain('HTTP 422');
    expect(JSON.stringify(result)).not.toContain('private-data');
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('sends identifiers only upstream, caches tokens and masks returned NIK and search links', async () => {
    await connectLocal();
    const nik = '0000000000000001';
    const system = 'https://fhir.kemkes.go.id/id/nik';
    const fetch = vi.fn().mockResolvedValueOnce(token()).mockResolvedValueOnce(Response.json({
      link: [{ url: 'https://local.invalid/Patient?identifier=' + nik }],
      entry: [{ resource: { id: 'P123', identifier: [{ system, value: nik }] } }],
    }));
    vi.stubGlobal('fetch', fetch);
    expect(JSON.stringify(await call('test_auth'))).not.toContain('dummy-to');
    const res = await call('fhir_get', { resource_path: '/Patient', query_params: { identifier: system + '|' + nik } });
    expect(res.isError).toBeFalsy();
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[1]![0]).toContain(nik);
    expect(fetch.mock.calls[1]![1].headers.Authorization).toBe('Bearer dummy-token');
    expect(JSON.stringify(res)).toContain('P123');
    expect(JSON.stringify(res)).not.toMatch(/0000000000000001|\?identifier=/);
  });

  it('does not expose OAuth, parser or network error details', async () => {
    await connectLocal();
    const fetch = vi.fn().mockResolvedValueOnce(Response.json({ detail: 'private-data' }, { status: 401 }))
      .mockResolvedValueOnce(new Response('private-data')).mockRejectedValueOnce(new Error('private-data'));
    vi.stubGlobal('fetch', fetch);
    for (let i = 0; i < 3; i++) {
      const result = await call('test_auth');
      expect(result.isError).toBe(true);
      expect(JSON.stringify(result)).not.toContain('private-data');
    }
  });

  it('blocks invalid payloads, read-only resources and mismatched targets before fetching a token', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    const api = new SatusehatClient(config);
    await expect(api.fhirSandboxWrite('POST', '/Medication', { resourceType: 'Medication' })).rejects.toThrow(/validasi/);
    await expect(api.fhirSandboxWrite('POST', '/Patient', medication)).rejects.toThrow(/resourcePath/);
    await expect(api.fhirSandboxWrite('POST', '/Practitioner', SATUSEHAT_RESOURCES.Practitioner!.examplePayload)).rejects.toThrow(/resourcePath/);
    expect(fetch).not.toHaveBeenCalled();
  });
});

import { z } from 'zod/v4';
import manifest from '../../package.json' with { type: 'json' };
import { SATUSEHAT_ENDPOINTS } from '../../src/knowledge/endpoints.js';
import { listSupportedResourceTypes } from '../../src/knowledge/resources.js';
import { SATUSEHAT_WORKFLOWS } from '../../src/knowledge/workflows.js';
import { validateSatusehatPayload } from '../../src/services/payloadValidator.js';
import { OFFLINE_TOOLS } from '../../src/tools/offlineTools.js';
import { handleDashboard, isDashboardPath, type DashboardEnv } from './dashboard.js';

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv extends DashboardEnv {
  ASSETS: AssetsBinding;
}

const requestSchema = z.object({
  jsonrpc: z.literal('2.0'),
  id: z.union([z.string(), z.number().int()]).optional(),
  method: z.string(),
  params: z.record(z.string(), z.unknown()).optional(),
});

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id, MCP-Protocol-Version, Last-Event-ID',
};

const REMOTE_TOOLS = OFFLINE_TOOLS.map(({ name, description, schema, annotations }) => ({
  name, description, annotations,
  inputSchema: z.toJSONSchema(schema, { target: 'draft-7', io: 'input' }),
}));

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS },
  });
}

async function handleMcpPost(request: Request): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400);
  }
  const parsed = requestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonResponse({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid request' } }, 400);
  }
  const { id, method, params } = parsed.data;
  if (id === undefined) return new Response(null, { status: 202, headers: CORS_HEADERS });
  const result = (value: unknown) => jsonResponse({ jsonrpc: '2.0', id, result: value });
  const error = (code: number, message: string) => jsonResponse({ jsonrpc: '2.0', id, error: { code, message } });

  switch (method) {
    case 'initialize':
      return result({
        protocolVersion: '2025-03-26',
        capabilities: { tools: {} },
        serverInfo: { name: '@ignitrondev/mcp-satusehat-remote', version: manifest.version },
      });
    case 'ping':
      return result({});
    case 'tools/list':
      return result({ tools: REMOTE_TOOLS });
    case 'tools/call': {
      const tool = OFFLINE_TOOLS.find(item => item.name === params?.name);
      if (!tool) return error(-32602, 'Unknown remote tool');
      return result(tool.run(params?.arguments ?? {}));
    }
    default:
      return error(-32601, 'Method not found');
  }
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

    if (isDashboardPath(url.pathname)) return handleDashboard(request, env, {
      version: manifest.version, resources: listSupportedResourceTypes().length,
      workflows: Object.keys(SATUSEHAT_WORKFLOWS).length, endpoints: SATUSEHAT_ENDPOINTS.length,
      remoteTools: OFFLINE_TOOLS.length,
    });

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }
    if (url.pathname === '/health') {
      return jsonResponse({
        status: 'ok',
        service: '@ignitrondev/mcp-satusehat',
        mode: 'remote-knowledge-and-validator',
        playbooks: Object.keys(SATUSEHAT_WORKFLOWS).length,
        resources: listSupportedResourceTypes().length,
        endpoints: SATUSEHAT_ENDPOINTS.length,
      });
    }
    if (url.pathname === '/api/validate' && request.method === 'POST') {
      try {
        const body = (await request.json()) as unknown;
        return jsonResponse(validateSatusehatPayload(body, url.searchParams.get('resource_type') ?? undefined));
      } catch {
        return jsonResponse({
          valid: false, resourceType: null, warnings: [],
          errors: [{ severity: 'error', path: '$', message: 'Invalid JSON' }],
        }, 400);
      }
    }
    if (url.pathname === '/mcp') {
      if (request.method === 'POST') return handleMcpPost(request);
      return new Response(null, { status: 405, headers: { ...CORS_HEADERS, Allow: 'POST, OPTIONS' } });
    }

    return env.ASSETS.fetch(request);
  },
};

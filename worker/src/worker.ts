import { filterEndpoints, SATUSEHAT_ENDPOINTS } from '../../src/knowledge/endpoints.js';
import { listResourceSummaries, listSupportedResourceTypes, SATUSEHAT_RESOURCES } from '../../src/knowledge/resources.js';
import { RECOMMENDED_OUTBOX_ARCHITECTURE, SIMRS_INTEGRATION_BLUEPRINTS } from '../../src/knowledge/simrsBlueprint.js';
import { searchTerminologies } from '../../src/knowledge/terminologies.js';
import { listWorkflowSummaries, SATUSEHAT_WORKFLOWS } from '../../src/knowledge/workflows.js';
import { validateSatusehatPayload } from '../../src/services/payloadValidator.js';
import type { EndpointCategory, WorkflowId } from '../../src/types/satusehat.js';

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: AssetsBinding;
}

interface JsonRpcRequest {
  jsonrpc?: string;
  id?: string | number | null;
  method?: string;
  params?: Record<string, unknown>;
}

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Mcp-Session-Id',
};

const REMOTE_TOOLS = [
  {
    name: 'satusehat_get_workflow',
    description: 'Ambil alur bisnis & urutan FHIR R4 untuk 16 Playbook SATUSEHAT Kemenkes (Rajal, IGD, Ranap, Lab, Radiologi, Farmasi, ANC, INC/BBL, PNC, Imunisasi, TBC, Stunting, PTM).',
    inputSchema: {
      type: 'object',
      properties: {
        workflow_id: { type: 'string', enum: Object.keys(SATUSEHAT_WORKFLOWS) },
      },
    },
  },
  {
    name: 'satusehat_list_endpoints',
    description: 'Cari katalog endpoint resmi SATUSEHAT (OAuth2, FHIR R4, KFA v2, Consent v1, KYC v1).',
    inputSchema: {
      type: 'object',
      properties: {
        category: { type: 'string' },
        search: { type: 'string' },
      },
    },
  },
  {
    name: 'satusehat_get_resource_spec',
    description: 'Ambil spesifikasi field wajib, pitfalls, dan contoh JSON valid untuk 27 resource FHIR R4 SATUSEHAT.',
    inputSchema: {
      type: 'object',
      properties: {
        resource_type: { type: 'string' },
      },
    },
  },
  {
    name: 'satusehat_get_terminology',
    description: 'Cari kode LOINC, SNOMED-CT, ICD-10, DICOM, Vaksin, Discharge Disposition, dan URI resmi Kemenkes.',
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string' },
      },
    },
  },
  {
    name: 'satusehat_validate_payload',
    description: 'Validasi payload JSON FHIR R4 sebelum dikirim ke SATUSEHAT (stateless, nol penyimpanan data).',
    inputSchema: {
      type: 'object',
      required: ['payload_json'],
      properties: {
        payload_json: { type: 'string' },
      },
    },
  },
  {
    name: 'satusehat_get_simrs_blueprint',
    description: 'Blueprint arsitektur integrasi SIMRS/EMR Indonesia ke SATUSEHAT + pola Transactional Outbox.',
    inputSchema: {
      type: 'object',
      properties: {
        domain_filter: { type: 'string' },
      },
    },
  },
];

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS },
  });
}

function handleToolCall(name: string, args: Record<string, unknown>): { isError?: boolean; data: unknown } {
  switch (name) {
    case 'satusehat_get_workflow': {
      const id = typeof args.workflow_id === 'string' ? args.workflow_id : undefined;
      if (!id) return { data: { totalPlaybooks: Object.keys(SATUSEHAT_WORKFLOWS).length, availableWorkflows: listWorkflowSummaries() } };
      const wf = SATUSEHAT_WORKFLOWS[id as WorkflowId];
      return wf ? { data: wf } : { isError: true, data: `Playbook "${id}" tidak ditemukan.` };
    }
    case 'satusehat_list_endpoints': {
      const category = typeof args.category === 'string' ? (args.category as EndpointCategory) : undefined;
      const search = typeof args.search === 'string' ? args.search : undefined;
      const endpoints = filterEndpoints({ category, search });
      return { data: { count: endpoints.length, endpoints } };
    }
    case 'satusehat_get_resource_spec': {
      const rt = typeof args.resource_type === 'string' ? args.resource_type : undefined;
      if (!rt) return { data: { totalResources: listSupportedResourceTypes().length, resources: listResourceSummaries() } };
      const key = Object.keys(SATUSEHAT_RESOURCES).find((k) => k.toLowerCase() === rt.trim().toLowerCase());
      return key ? { data: SATUSEHAT_RESOURCES[key] } : { isError: true, data: `Resource "${rt}" tidak ditemukan.` };
    }
    case 'satusehat_get_terminology': {
      const query = typeof args.query === 'string' ? args.query : undefined;
      const terminologies = searchTerminologies(query);
      return { data: { count: terminologies.length, terminologies } };
    }
    case 'satusehat_validate_payload': {
      const raw = typeof args.payload_json === 'string' ? args.payload_json : '';
      try {
        return { data: validateSatusehatPayload(JSON.parse(raw) as unknown) };
      } catch (err: unknown) {
        return { isError: true, data: `JSON tidak valid: ${err instanceof Error ? err.message : String(err)}` };
      }
    }
    case 'satusehat_get_simrs_blueprint': {
      const needle = typeof args.domain_filter === 'string' ? args.domain_filter.trim().toLowerCase() : '';
      const blueprints = needle
        ? SIMRS_INTEGRATION_BLUEPRINTS.filter((b) =>
            [b.domain, ...b.typicalTables, ...b.fhirResources].join(' ').toLowerCase().includes(needle),
          )
        : SIMRS_INTEGRATION_BLUEPRINTS;
      return { data: { blueprints, recommendedOutboxArchitecture: RECOMMENDED_OUTBOX_ARCHITECTURE } };
    }
    default:
      return { isError: true, data: `Tool "${name}" tidak tersedia di remote MCP (gunakan mode lokal npx @ignitrondev/mcp-satusehat untuk live API berkredensial).` };
  }
}

async function handleMcpPost(request: Request): Promise<Response> {
  let rpc: JsonRpcRequest;
  try {
    rpc = (await request.json()) as JsonRpcRequest;
  } catch {
    return jsonResponse({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }, 400);
  }

  const id = rpc.id ?? null;
  if (rpc.method === 'notifications/initialized') {
    return new Response(null, { status: 202, headers: CORS_HEADERS });
  }
  if (rpc.method === 'initialize') {
    return jsonResponse({
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2025-03-26',
        capabilities: { tools: {} },
        serverInfo: { name: '@ignitrondev/mcp-satusehat-remote', version: '1.0.0' },
      },
    });
  }
  if (rpc.method === 'tools/list') {
    return jsonResponse({ jsonrpc: '2.0', id, result: { tools: REMOTE_TOOLS } });
  }
  if (rpc.method === 'tools/call') {
    const params = rpc.params ?? {};
    const toolName = typeof params.name === 'string' ? params.name : '';
    const args = (typeof params.arguments === 'object' && params.arguments !== null
      ? params.arguments
      : {}) as Record<string, unknown>;
    const outcome = handleToolCall(toolName, args);
    return jsonResponse({
      jsonrpc: '2.0',
      id,
      result: {
        isError: Boolean(outcome.isError),
        content: [{ type: 'text', text: typeof outcome.data === 'string' ? outcome.data : JSON.stringify(outcome.data, null, 2) }],
      },
    });
  }

  return jsonResponse({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${String(rpc.method)}` } }, 404);
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);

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
        return jsonResponse(validateSatusehatPayload(body));
      } catch (err: unknown) {
        return jsonResponse({ valid: false, errors: [{ path: '$', message: err instanceof Error ? err.message : 'Invalid JSON' }] }, 400);
      }
    }
    if (url.pathname === '/mcp' && request.method === 'POST') {
      return handleMcpPost(request);
    }

    return env.ASSETS.fetch(request);
  },
};

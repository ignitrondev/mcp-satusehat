import type { APIRoute } from 'astro';
import { version } from '../../../package.json';
import { SATUSEHAT_ENDPOINTS } from '../../../src/knowledge/endpoints';
import { SATUSEHAT_RESOURCES } from '../../../src/knowledge/resources';
import { SATUSEHAT_WORKFLOWS } from '../../../src/knowledge/workflows';
import { OFFLINE_TOOLS } from '../../../src/tools/offlineTools';

export const GET: APIRoute = ({ site }) => {
  const origin = (site?.toString() ?? 'https://satusehat-mcp.ignitrondev.space/').replace(/\/$/, '');
  const resourceCount = Object.keys(SATUSEHAT_RESOURCES).length;
  const workflowCount = Object.keys(SATUSEHAT_WORKFLOWS).length;
  const endpointCount = SATUSEHAT_ENDPOINTS.length;

  const body = `# @ignitrondev/mcp-satusehat (SATUSEHAT MCP Server)

> Unofficial source-available Model Context Protocol (MCP) server for Indonesia's SATUSEHAT FHIR R4 platform (Ministry of Health / Kementerian Kesehatan RI), built by IgnitronDev. Provides AI coding agents with ${resourceCount} FHIR R4 API targets, ${workflowCount} Kemenkes clinical integration guides, ${endpointCount} documented endpoints, LOINC/ICD-10/ICD-9-CM/SNOMED-CT/KFA terminologies, a real-time payload validator, and optional local stdio sandbox/KFA v2 tools.

- Version: ${version} (PolyForm Shield License 1.0.0)
- License: https://polyformproject.org/licenses/shield/1.0.0 (non-competing purposes; prior MIT releases unchanged)
- Third-party notices: https://github.com/ignitrondev/mcp-satusehat/blob/main/THIRD_PARTY_NOTICES.md
- Maintainer: IgnitronDev (https://ignitrondev.space)
- Website (EN): ${origin}/
- Website (ID): ${origin}/id/
- Remote Stateless MCP Endpoint (Streamable HTTP): ${origin}/mcp
- Health Check: ${origin}/health
- Payload Validator API: POST ${origin}/api/validate
- MCP Discovery Card: ${origin}/.well-known/mcp.json
- Full Machine-Readable Reference: ${origin}/llms-full.txt
- GitHub Repository: https://github.com/ignitrondev/mcp-satusehat
- npm Package: https://www.npmjs.com/package/@ignitrondev/mcp-satusehat

## Quick Connect

### Claude Code (Remote Stateless HTTP, Zero Setup)
\`\`\`bash
claude mcp add --transport http satusehat ${origin}/mcp
\`\`\`

### Cursor (Remote HTTP)
\`\`\`json
{
  "mcpServers": {
    "satusehat": {
      "url": "${origin}/mcp"
    }
  }
}
\`\`\`

### VS Code (Remote HTTP, .vscode/mcp.json)
\`\`\`json
{
  "servers": {
    "satusehat": {
      "type": "http",
      "url": "${origin}/mcp"
    }
  }
}
\`\`\`

### Local stdio (Bun or Node.js >= 22.12, Full 14 Tools incl. Live Sandbox & KFA v2)
\`\`\`json
{
  "mcpServers": {
    "satusehat": {
      "command": "bunx",
      "args": ["@ignitrondev/mcp-satusehat"],
      "env": {
        "SATUSEHAT_ENV": "staging",
        "SATUSEHAT_CLIENT_ID": "",
        "SATUSEHAT_CLIENT_SECRET": ""
      }
    }
  }
}
\`\`\`

## Privacy & Safety Boundaries

- Unofficial community project by IgnitronDev; NOT affiliated with or endorsed by Kementerian Kesehatan RI / DTO Kemenkes.
- The public remote \`/mcp\` endpoint exposes offline knowledge and payload validation only (stateless server, synthetic data only; never send real patient NIK/PHI or credentials).
- Live OAuth2, FHIR R4 GET, KFA v2, and Consent v1 lookups run strictly on the developer's local machine via \`stdio\` using facility credentials.
- \`satusehat_sandbox_write\` permanently blocks \`production\` at the code level.

## Remote & Offline MCP Tools (${OFFLINE_TOOLS.length})

${OFFLINE_TOOLS.map((t) => `- \`${t.name}\`: ${t.description}`).join('\n')}

## Local-Only Live API Tools (stdio, 7 additional tools)

- \`satusehat_check_config\`: Check active SATUSEHAT environment and OAuth2 credential readiness safely without leaking secrets.
- \`satusehat_test_auth\`: Verify OAuth2 \`client_credentials\` token acquisition and expiration.
- \`satusehat_fhir_get\`: Read-only FHIR R4 GET query against your configured SATUSEHAT environment.
- \`satusehat_kfa_search\`: Search medication and medical device products from KFA v2.
- \`satusehat_kfa_detail\`: Retrieve full KFA v2 attributes for a single product code.
- \`satusehat_consent_get\`: Inspect patient OPTIN/OPTOUT status via Consent v1.
- \`satusehat_sandbox_write\`: Execute POST/PUT write tests strictly in development/staging (blocked on production).

## Documentation & Ecosystem

- [Full Catalog for LLMs (llms-full.txt)](${origin}/llms-full.txt): Complete list of all ${resourceCount} FHIR R4 resources, ${workflowCount} playbooks, and ${endpointCount} endpoints.
- [Quickstart (EN)](${origin}/docs/)
- [Mulai cepat (ID)](${origin}/id/docs/)
- [Architecture (EN)](${origin}/docs/architecture/)
- [Arsitektur (ID)](${origin}/id/docs/architecture/)
- [Business Flows (EN)](${origin}/docs/business-flows/)
- [Alur Bisnis (ID)](${origin}/id/docs/business-flows/)
- [Reference catalog (EN)](${origin}/docs/catalog/)
- [Katalog referensi (ID)](${origin}/id/docs/catalog/)
- [IgnitronDev Product Page](https://ignitrondev.space/products/satusehat-mcp/)
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};

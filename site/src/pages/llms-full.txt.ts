import type { APIRoute } from 'astro';
import { version } from '../../../package.json';
import { SATUSEHAT_ENDPOINTS } from '../../../src/knowledge/endpoints';
import { SATUSEHAT_RESOURCES } from '../../../src/knowledge/resources';
import { SATUSEHAT_WORKFLOWS } from '../../../src/knowledge/workflows';

export const GET: APIRoute = ({ site }) => {
  const origin = (site?.toString() ?? 'https://satusehat-mcp.ignitrondev.space/').replace(/\/$/, '');
  const resources = Object.values(SATUSEHAT_RESOURCES);
  const workflows = Object.values(SATUSEHAT_WORKFLOWS);

  const resourceLines = resources
    .map(
      (r) =>
        `### ${r.resourceType} (${r.indonesianName})
- Category: ${r.category}
- Endpoint: ${r.allowedMethods.join(', ')} ${r.endpoint}
- Purpose: ${r.purpose}
- Mandatory fields (${r.mandatoryFields.length}): ${r.mandatoryFields.map((f) => f.path).join(', ') || 'See spec'}
${r.commonPitfalls.length ? `- Pitfalls: ${r.commonPitfalls.join(' | ')}` : ''}`.trim(),
    )
    .join('\n\n');

  const workflowLines = workflows
    .map(
      (wf) =>
        `### ${wf.id} — ${wf.title}
- Summary: ${wf.summary}
- Steps (${wf.steps.length}):
${wf.steps.map((s) => `  ${s.stepNumber}. ${s.method} ${s.endpointPath} (${s.fhirResource}) — ${s.stage}`).join('\n')}`,
    )
    .join('\n\n');

  const endpointLines = SATUSEHAT_ENDPOINTS.map(
    (ep) => `- \`${ep.method} ${ep.path}\` [${ep.service}/${ep.category}] — ${ep.summary}`,
  ).join('\n');

  const body = `# @ignitrondev/mcp-satusehat — Full Reference Catalog (v${version})

License: PolyForm Shield 1.0.0 (IgnitronDev-owned material; third-party rights retained). Prior MIT releases unchanged.
Source: ${origin}/
Remote MCP: ${origin}/mcp
GitHub: https://github.com/ignitrondev/mcp-satusehat
npm: https://www.npmjs.com/package/@ignitrondev/mcp-satusehat

---

## 1. FHIR R4 API Targets (${resources.length})

${resourceLines}

---

## 2. Kemenkes Integration Guides & Playbooks (${workflows.length})

${workflowLines}

---

## 3. Documented SATUSEHAT Endpoints (${SATUSEHAT_ENDPOINTS.length})

${endpointLines}
`;

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};

import { describe, expect, it } from 'vitest';
import { loadSatusehatConfig, summarizeConfigSafely } from '../src/config/env.js';
import { filterEndpoints, SATUSEHAT_ENDPOINTS } from '../src/knowledge/endpoints.js';
import { SIMRS_INTEGRATION_BLUEPRINTS } from '../src/knowledge/simrsBlueprint.js';
import { searchTerminologies } from '../src/knowledge/terminologies.js';
import { listWorkflowSummaries, SATUSEHAT_WORKFLOWS } from '../src/knowledge/workflows.js';
import { SatusehatClient } from '../src/services/satusehatClient.js';

describe('SATUSEHAT v1.0 full playbook & security guardrails', () => {
  it('defaults to staging, blocks sandbox write on production, and masks secrets', async () => {
    const prodConfig = loadSatusehatConfig({
      SATUSEHAT_ENV: 'production',
      SATUSEHAT_ALLOW_SANDBOX_WRITE: 'true',
      SATUSEHAT_CLIENT_ID: 'secret-client-id',
      SATUSEHAT_CLIENT_SECRET: 'super-secret-value',
      SATUSEHAT_ORG_ID: '10000004999',
    });
    expect(prodConfig.environment).toBe('production');
    expect(prodConfig.allowSandboxWrite).toBe(false);

    const summary = summarizeConfigSafely(prodConfig);
    expect(JSON.stringify(summary)).not.toContain('super-secret-value');
    expect(JSON.stringify(summary)).not.toContain('secret-client-id');

    const client = new SatusehatClient(prodConfig);
    await expect(client.fhirSandboxWrite('POST', '/Encounter', { resourceType: 'Encounter' })).rejects.toThrow(/production/i);
  });

  it('covers the original workflows and public collections', () => {
    const summaries = listWorkflowSummaries();
    expect(summaries.length).toBe(48);
    expect(summaries.map((s) => s.id)).toEqual(
      expect.arrayContaining([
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
      ]),
    );
    expect(SATUSEHAT_WORKFLOWS.anc_pregnancy.usesEpisodeOfCare).toBe(true);
    expect(SATUSEHAT_WORKFLOWS.tuberculosis.usesEpisodeOfCare).toBe(true);
    expect(SATUSEHAT_ENDPOINTS.length).toBeGreaterThanOrEqual(200);
    expect(filterEndpoints({ category: 'immunization' }).length).toBeGreaterThan(1);
    expect(filterEndpoints({ category: 'radiology' }).length).toBeGreaterThan(1);
  });

  it('provides clean-room SIMRS blueprints and full terminologies', () => {
    expect(SIMRS_INTEGRATION_BLUEPRINTS.length).toBeGreaterThanOrEqual(6);
    expect(JSON.stringify(SIMRS_INTEGRATION_BLUEPRINTS).toLowerCase()).not.toContain('gladiool');
    expect(searchTerminologies('APGAR').length).toBeGreaterThanOrEqual(1);
    expect(searchTerminologies('Stunting').length).toBeGreaterThanOrEqual(2);
    expect(searchTerminologies('DICOM').length).toBeGreaterThanOrEqual(1);
    expect(searchTerminologies('BCG').length).toBeGreaterThanOrEqual(1);
  });
});

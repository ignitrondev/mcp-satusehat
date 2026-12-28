import { describe, expect, it } from 'vitest';
import { diagnoseSatusehatResponse as diagnose } from '../src/services/responseDiagnosis.js';
import { OFFLINE_TOOLS } from '../src/tools/offlineTools.js';

describe('SATUSEHAT response diagnosis', () => {
  it.each([
    [401, 'authentication'], [403, 'access_denied'], [404, 'not_found'],
    [422, 'request_error'], [429, 'temporary_failure'], [503, 'temporary_failure'], [202, 'pending'],
  ] as const)('classifies HTTP %s without a response body', (status, category) => {
    expect(diagnose(status, null)).toMatchObject({ category });
  });

  it('recognizes a credential rejection from a sanitized OperationOutcome', () => {
    const result = diagnose(undefined, {
      resourceType: 'OperationOutcome',
      issue: [{ severity: 'error', code: 'value', details: { text: 'The user or system was not able to be authenticated' }, diagnostics: 'SYNTHETIC-SECRET' }],
    });
    expect(result).toMatchObject({ category: 'authentication', issues: [{ index: 0, severity: 'error', code: 'value' }] });
    expect(JSON.stringify(result)).not.toContain('SYNTHETIC-SECRET');
  });

  it('distinguishes an empty search from pagination, included entries, and an outcome error', () => {
    const search = { resourceType: 'Bundle', type: 'searchset' };
    expect(diagnose(200, { ...search, total: 0 })).toMatchObject({ category: 'no_match' });
    expect(diagnose(200, { ...search, total: 12, link: [{ relation: 'next', url: 'SYNTHETIC-LINK' }] }))
      .toMatchObject({ category: 'search_page_without_matches' });
    expect(diagnose(200, { ...search, entry: [{ search: { mode: 'include' }, resource: { resourceType: 'Organization' } }] }))
      .toMatchObject({ category: 'search_page_without_matches' });
    expect(diagnose(200, { ...search, entry: [{ resource: { resourceType: 'Practitioner' } }] }))
      .toMatchObject({ category: 'search_match' });
    expect(diagnose(200, { ...search, total: 0, entry: [{ resource: { resourceType: 'OperationOutcome', issue: [{ severity: 'error', code: 'invalid' }] } }] }))
      .toMatchObject({ category: 'search_error', searchIssues: [{ entryIndex: 0, code: 'invalid' }] });
  });

  it('reports per-entry errors and pending entries even with HTTP 200', () => {
    const result = diagnose(200, {
      resourceType: 'Bundle', type: 'batch-response', entry: [
        { response: { status: '201 Created', location: 'SYNTHETIC-LOCATION' } },
        { response: { status: '422 Unprocessable Entity', outcome: { resourceType: 'OperationOutcome', issue: [{ severity: 'error', code: 'required' }] } } },
        { response: { status: '202 Accepted' } },
      ],
    });
    expect(result).toMatchObject({
      category: 'bundle_errors', failed: 1, unresolved: 1,
      entries: [{ index: 0, category: 'success' }, { index: 1, category: 'request_error', issues: [{ code: 'required' }] }, { index: 2, category: 'pending' }],
    });
    expect(JSON.stringify(result)).not.toContain('SYNTHETIC-LOCATION');
    expect(diagnose(200, { resourceType: 'Bundle', type: 'transaction-response', entry: [{}] })).toMatchObject({ category: 'bundle_incomplete' });
  });

  it('rejects absent and invalid input at the tool boundary', () => {
    const tool = OFFLINE_TOOLS.find(t => t.name === 'satusehat_diagnose_response')!;
    for (const args of [{}, { response_json: '[]' }, { response_json: '{bad' }, { http_status: 705 }]) {
      expect(tool.run(args)).toMatchObject({ isError: true });
    }
  });
});

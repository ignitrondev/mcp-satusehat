import { describe, expect, it } from 'vitest';
import { COLLECTIONS, OPERATIONS, PAGES } from '../src/knowledge/sources.js';
import { SATUSEHAT_RESOURCES as specs } from '../src/knowledge/resources.js';
import { SATUSEHAT_ENDPOINTS as endpoints, filterEndpoints } from '../src/knowledge/endpoints.js';
import { SATUSEHAT_WORKFLOWS as flows } from '../src/knowledge/workflows.js';
import { validateSatusehatPayload as validate, matchesWriteTarget } from '../src/services/payloadValidator.js';
import fixtures from './fixtures/official-examples.json' with { type: 'json' };

describe('public source coverage', () => {
  it('covers the union of Kemenkes and Postman without guessing methods for docs-only entries', () => {
    const targets = new Set(Object.values(COLLECTIONS).flatMap(c => c.resources));
    expect(targets.size).toBe(57);
    expect(Object.keys(PAGES)).toHaveLength(54);
    expect(new Set(Object.keys(specs))).toEqual(new Set([...targets, ...Object.keys(PAGES)]));
    for (const page of Object.values(PAGES)) {
      expect(page.fields.length).toBeGreaterThan(0);
      expect(page.fields).toEqual(expect.arrayContaining(page.marked));
    }
    for (const spec of Object.values(specs)) {
      expect(Boolean(spec.sources?.kemkes || spec.sources?.postman.length)).toBe(true);
      expect(spec.allowedMethods.length > 0).toBe(targets.has(spec.resourceType));
      expect(spec.mandatoryFields.length).toBeGreaterThan(0);
      expect(spec.commonPitfalls.length).toBeGreaterThan(0);
    }
    expect(matchesWriteTarget('POST', '/Substance', 'Substance')).toBe(false);
  });

  it('has a traceable guide per collection and preserves the independent SIMRS flows', () => {
    const mapped = Object.values(flows).flatMap(flow => flow.collection ? [flow.collection.key] : []);
    expect(mapped.sort()).toEqual(Object.keys(COLLECTIONS).sort());
    expect(mapped.filter(k => /^\d\d$/.test(k))).toHaveLength(39);
    expect(flows.birth_registration.resources).toEqual(expect.arrayContaining(['Task', 'DocumentReference']));
    expect(flows.outpatient.resources).toEqual(expect.arrayContaining(['Goal', 'DeviceDispense', 'RiskAssessment']));
    for (const [key, flow] of Object.entries(flows)) {
      expect(flow.id).toBe(key);
      expect(flow.steps.length).toBeGreaterThan(0);
      expect(flow.steps.map(s => s.stepNumber)).toEqual(flow.steps.map((_, i) => i + 1));
    }
  });

  it('retains every observed method, path, query key and collection association', () => {
    expect(OPERATIONS).toHaveLength(200);
    expect(new Set(endpoints.map(e => e.id)).size).toBe(endpoints.length);
    for (const op of OPERATIONS) {
      const match = endpoints.find(e => e.service === op.service && e.method === op.method && e.path.split('?')[0] === op.path);
      expect(match?.collections).toEqual(op.collections);
      expect(match?.observedQueryKeys).toEqual(op.params);
      expect(match?.sourceUrl).toMatch(/^https:\/\/www\.postman\.com\//);
    }
    expect(filterEndpoints({ method: 'PATCH', search: '/Patient' }).some(e => e.path === '/Patient/{id}')).toBe(true);
    expect(filterEndpoints({ collection: '49', search: 'transaction_number' }).length).toBeGreaterThan(0);
  });

  it('scopes query keys and links to the selected collection without changing the full catalog', () => {
    const task = (collection?: string) => filterEndpoints({ collection, method: 'GET' }).find(e => e.path === '/Task')!;
    expect(task('49').observedQueryKeys).toEqual(['identifier']);
    expect(task('49').sourceUrl).toContain(COLLECTIONS['49']!.id);
    expect(task('30').observedQueryKeys).toContain('owner');
    expect(task('30').observedQueryKeys).not.toContain('identifier');
    expect(task().observedQueryKeys).toEqual(expect.arrayContaining(['identifier', 'owner']));
    const patient = filterEndpoints({ collection: '08', method: 'GET' }).filter(e => e.path === '/Patient');
    expect(patient).toHaveLength(1);
    expect(patient[0]!.queryParams).toEqual(['birthdate={birthdate}', 'gender={gender}', 'name={name}']);
  });

  it('preserves every observed route when scoped to its collection', () => {
    for (const collection of Object.keys(COLLECTIONS)) {
      const scoped = filterEndpoints({ collection });
      const expected = OPERATIONS.filter(op => op.collections.includes(collection));
      expect(new Set(scoped.map(e => [e.service, e.method, e.path.split('?')[0]].join(' '))))
        .toEqual(new Set(expected.map(e => [e.service, e.method, e.path].join(' '))));
      expect(scoped.every(e => e.sourceUrl?.endsWith(COLLECTIONS[collection]!.id))).toBe(true);
    }
  });
});

describe('sanitized Postman payload and Kemenkes field examples', () => {
  it.each(fixtures)('validates $payload.resourceType from $source', ({ payload }) => {
    expect(validate(payload).errors).toEqual([]);
    expect(validate({ ...payload, resourceType: 'Unknown' }).valid).toBe(false);
  });

  it.each(['BillingStatus', 'ChargeItemResponse'])('separates %s from FHIR writes', type => {
    const spec = specs[type]!;
    expect(spec.format).toBe('SATUSEHAT JSON');
    expect(validate(spec.examplePayload, type).valid).toBe(true);
    expect(validate(spec.examplePayload).valid).toBe(false);
    expect(matchesWriteTarget('POST', '/' + type, type)).toBe(false);
    expect(validate({ resourceType: 'Observation' }, type).valid).toBe(false);
  });

  it.each([['DeviceRequest', 'code'], ['SupplyRequest', 'item']])('enforces %s choices', (type, key) => {
    const payload = { ...specs[type]!.examplePayload };
    delete payload[key + 'CodeableConcept'];
    delete payload[key + 'Reference'];
    expect(validate(payload).valid).toBe(false);
    payload[key + 'Reference'] = { reference: 'Device/demo' };
    expect(validate(payload).valid).toBe(true);
    payload[key + 'CodeableConcept'] = { text: 'demo' };
    expect(validate(payload).valid).toBe(false);
  });
});

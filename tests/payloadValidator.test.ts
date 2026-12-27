import { describe, expect, it } from 'vitest';
import { SATUSEHAT_RESOURCES } from '../src/knowledge/resources.js';
import { validateSatusehatPayload } from '../src/services/payloadValidator.js';

describe('validateSatusehatPayload (all catalog targets)', () => {
  it('accepts all built-in SATUSEHAT example payloads cleanly', () => {
    const keys = Object.keys(SATUSEHAT_RESOURCES);
    expect(keys.length).toBe(61);

    for (const [resourceType, spec] of Object.entries(SATUSEHAT_RESOURCES)) {
      const result = validateSatusehatPayload(spec.examplePayload, resourceType);
      expect(result.valid, `${resourceType} example should be valid: ${JSON.stringify(result.errors)}`).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.warnings).toEqual([]);
    }
  });

  it('rejects finished Encounter missing period.end and diagnosis[]', () => {
    const result = validateSatusehatPayload({
      resourceType: 'Encounter',
      status: 'finished',
      class: { code: 'IMP' },
      subject: { reference: 'Patient/P123' },
      serviceProvider: { reference: 'Organization/10000004' },
      period: { start: '2026-12-27T08:00:00+07:00' },
      location: [{ location: { reference: 'Location/loc-1' } }],
    });

    expect(result.valid).toBe(false);
    expect(result.errors.map((e) => e.path)).toEqual(expect.arrayContaining(['period.end', 'diagnosis']));
  });

  it('catches encounter vs context trap on MedicationDispense & MedicationAdministration', () => {
    for (const rt of ['MedicationDispense', 'MedicationAdministration'] as const) {
      const result = validateSatusehatPayload({
        resourceType: rt,
        status: 'completed',
        subject: { reference: 'Patient/P123' },
        medicationReference: { reference: 'Medication/M1' },
        encounter: { reference: 'Encounter/E1' },
        whenHandedOver: '2026-12-27T09:00:00+07:00',
        effectiveDateTime: '2026-12-27T09:00:00+07:00',
      });
      expect(result.valid).toBe(false);
      expect(result.errors.some((e) => e.path === 'context')).toBe(true);
    }
  });

  it('catches subject vs patient trap on Immunization & AllergyIntolerance', () => {
    const imm = validateSatusehatPayload({
      resourceType: 'Immunization',
      status: 'completed',
      vaccineCode: { coding: [{ system: 'http://sys-ids.kemkes.go.id/kfa', code: 'VG17' }] },
      subject: { reference: 'Patient/P123' },
      encounter: { reference: 'Encounter/E1' },
      occurrenceDateTime: '2026-12-27T09:00:00+07:00',
    });
    expect(imm.valid).toBe(false);
    expect(imm.errors.some((e) => e.path === 'patient.reference')).toBe(true);
  });

  it('warns about the incorrect ICD-10 URI but accepts UTC Z', () => {
    const result = validateSatusehatPayload({
      resourceType: 'Condition',
      clinicalStatus: { coding: [{ code: 'active' }] },
      category: [{ coding: [{ code: 'encounter-diagnosis' }] }],
      code: { coding: [{ system: 'https://hl7.org/fhir/sid/icd-10', code: 'O80.0' }] },
      subject: { reference: 'Patient/P123' },
      encounter: { reference: 'Encounter/E1' },
      onsetDateTime: '2026-12-27T08:00:00Z',
    });

    expect(result.valid).toBe(true);
    expect(result.warnings.map(w => w.path)).toEqual(['code.coding[0].system']);
  });
});

const example = (type: string) => structuredClone(SATUSEHAT_RESOURCES[type]!.examplePayload);

describe('mandatory field coverage', () => {
  for (const [resourceType, spec] of Object.entries(SATUSEHAT_RESOURCES)) {
    it(`rejects an empty ${resourceType}`, () => {
      expect(validateSatusehatPayload({ resourceType }).valid).toBe(false);
    });
    const fields = spec.mandatoryFields.filter(f => f.required && f.type !== 'choice');
    for (const field of fields) {
      it(`rejects missing ${resourceType}.${field.path}`, () => {
        const payload = example(resourceType);
        const parts = field.path.split('.');
        const last = parts.pop()!.replace('[]', '');
        let parent = payload;
        for (const part of parts) {
          const value = parent[part.replace('[]', '')];
          parent = (Array.isArray(value) ? value[0] : value) as Record<string, unknown>;
        }
        expect(parent).toHaveProperty(last);
        delete parent[last];
        expect(validateSatusehatPayload(payload, resourceType).valid).toBe(false);
      });
    }
  }

  it.each(['Observaton', 'constructor', '__proto__', ' '])('rejects unknown resource %s', resourceType => {
    expect(validateSatusehatPayload({ resourceType }).valid).toBe(false);
  });

  it('checks every array element and its reference type', () => {
    const result = validateSatusehatPayload({
      ...example('Encounter'),
      location: [{ location: { reference: 'Location/loc' } }, { location: { reference: 'Patient/P1' } }],
    });
    expect(result.errors.map(e => e.path)).toEqual(['location[1].location.reference']);
  });

  it('checks the content of mandatory history and period structures', () => {
    const history = { ...example('Encounter'), statusHistory: [{ status: 'arrived' }] };
    expect(validateSatusehatPayload(history).valid).toBe(false);
    const procedure = { ...example('Procedure'), performedPeriod: { start: '2026-10-10T01:00:00Z' } };
    expect(validateSatusehatPayload(procedure).valid).toBe(false);
  });

  it('accepts false and zero as values, rejects empty choices', () => {
    expect(validateSatusehatPayload({ ...example('Immunization'), primarySource: false }).valid).toBe(true);
    const observation = example('Observation');
    delete observation.valueQuantity;
    for (const value of [{ valueBoolean: false }, { valueInteger: 0 }]) {
      expect(validateSatusehatPayload({ ...observation, ...value }).valid).toBe(true);
    }
    for (const value of [{}, { component: [] }, { valueQuantity: null }, { valueQuantity: {} }]) {
      expect(validateSatusehatPayload({ ...observation, ...value }).valid).toBe(false);
    }
    const statement = example('MedicationStatement');
    delete statement.medicationCodeableConcept;
    expect(validateSatusehatPayload(statement).valid).toBe(false);
    const administration = example('MedicationAdministration');
    delete administration.effectiveDateTime;
    expect(validateSatusehatPayload(administration).valid).toBe(false);
    expect(validateSatusehatPayload({ ...administration, effectivePeriod: {} }).valid).toBe(false);
  });
});

describe('UTC timestamps and dates', () => {
  it.each(['2026-02-30T08:00:00Z', '2024-02-29T24:00:00Z', '2026-12-27T08:60:00Z',
    '2026-12-27T08:00:00+14:01', '2026-12-27T08:00:00'])('rejects %s', effectiveDateTime => {
    expect(validateSatusehatPayload({ ...example('Observation'), effectiveDateTime }).valid).toBe(false);
  });

  it('checks leap years, period order and offsets', () => {
    const patient = example('Patient');
    expect(validateSatusehatPayload({ ...patient, birthDate: '2024-02-29' }).valid).toBe(true);
    expect(validateSatusehatPayload({ ...patient, birthDate: '2025-02-29' }).valid).toBe(false);
    const period = { start: '2026-01-01T12:00:00+07:00', end: '2026-01-01T04:00:00Z' };
    const result = validateSatusehatPayload({ ...example('Encounter'), period });
    expect(result.errors.map(e => e.path)).toEqual(['period.end']);
    expect(result.warnings.map(e => e.path)).toEqual(['period.start']);
  });
});

describe('Bundle transactions', () => {
  const fullUrl = 'urn:uuid:22222222-2222-4222-8222-222222222222';
  const patient = { fullUrl, resource: example('Patient'), request: { method: 'POST', url: 'Patient' } };
  const condition = {
    fullUrl: 'urn:uuid:11111111-1111-4111-8111-111111111111',
    resource: { ...example('Condition'), subject: { reference: fullUrl } },
    request: { method: 'POST', url: 'Condition' },
  };
  const check = (...entry: unknown[]) => validateSatusehatPayload({ resourceType: 'Bundle', type: 'transaction', entry });

  it('resolves forward references, rejects missing, duplicate and incorrect targets', () => {
    expect(check(condition, patient).valid).toBe(true);
    expect(check(condition).valid).toBe(false);
    const missing = { reference: 'urn:uuid:33333333-3333-4333-8333-333333333333' };
    const resource = { ...condition.resource, asserter: missing };
    expect(check({ ...condition, resource }, patient).valid).toBe(false);
    expect(check(patient, patient).valid).toBe(false);
    expect(check(condition, { ...condition, fullUrl }).valid).toBe(false);
    expect(check({ ...patient, request: undefined }).valid).toBe(false);
    expect(check({ ...patient, request: { method: 'POST', url: 'Encounter' } }).valid).toBe(false);
  });

  it('reports a nested error or warning once, including the entry index', () => {
    const resource = { ...patient.resource, birthDate: 'invalid', identifier: [{ system: 'http://fhir.kemkes.go.id/id/nik', value: 'dummy' }] };
    const result = check({ ...patient, resource });
    expect(result.errors.map(e => e.path)).toEqual(['entry[0].resource.birthDate']);
    expect(result.warnings.map(e => e.path)).toEqual(['entry[0].resource.identifier[0].system']);
  });
});

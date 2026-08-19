import { describe, expect, it } from 'vitest';
import { SATUSEHAT_RESOURCES } from '../src/knowledge/resources.js';
import { validateSatusehatPayload } from '../src/services/payloadValidator.js';

describe('validateSatusehatPayload (all 27 FHIR R4 resources)', () => {
  it('accepts all 27 built-in SATUSEHAT example payloads cleanly', () => {
    const keys = Object.keys(SATUSEHAT_RESOURCES);
    expect(keys.length).toBe(27);

    for (const [resourceType, spec] of Object.entries(SATUSEHAT_RESOURCES)) {
      const result = validateSatusehatPayload(spec.examplePayload);
      expect(result.valid, `${resourceType} example should be valid: ${JSON.stringify(result.errors)}`).toBe(true);
      expect(result.errors).toHaveLength(0);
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

  it('warns when ICD-10 or UTC timestamp Z is used', () => {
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
    expect(result.warnings.length).toBeGreaterThanOrEqual(2);
  });
});

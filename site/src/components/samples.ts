export const SAMPLES: Record<string, Record<string, unknown>> = {
  dispense: {
    resourceType: 'MedicationDispense',
    status: 'completed',
    medicationReference: { reference: 'Medication/med-001' },
    subject: { reference: 'Patient/P00000000001' },
    encounter: { reference: 'Encounter/enc-001' },
    authorizingPrescription: [{ reference: 'MedicationRequest/rx-001' }],
    whenHandedOver: '2026-08-25T09:00:00Z',
  },
  encounter: {
    resourceType: 'Encounter',
    status: 'finished',
    class: { system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode', code: 'IMP' },
    subject: { reference: 'Patient/P00000000001' },
    serviceProvider: { reference: 'Organization/10000004' },
    participant: [{ individual: { reference: 'Practitioner/prac-001' } }],
    period: { start: '2026-08-25T01:00:00+00:00' },
    statusHistory: [{ status: 'in-progress', period: { start: '2026-08-25T01:00:00+00:00' } }],
    location: [{ location: { reference: 'Location/loc-01' } }],
  },
  immunization: {
    resourceType: 'Immunization',
    status: 'completed',
    vaccineCode: {
      coding: [
        { system: 'http://sys-ids.kemkes.go.id/kfa', code: 'VG17', display: 'Vaksin Hepatitis B (HB-0)' },
      ],
    },
    patient: { reference: 'Patient/P00000000999' },
    encounter: { reference: 'Encounter/enc-baby-001' },
    occurrenceDateTime: '2026-08-25T04:30:00+00:00',
    primarySource: true,
    protocolApplied: [{ doseNumberPositiveInt: 1 }],
  },
};

import { ADDITIONAL_RESOURCES } from './additionalResources.js';
import { OPERATIONS, resourceSources } from './sources.js';
import type { SatusehatResourceSpec } from '../types/satusehat.js';
import { EXTENDED_SATUSEHAT_RESOURCES } from './resourcesExtended.js';

const CORE_SATUSEHAT_RESOURCES: Record<string, SatusehatResourceSpec> = {
  Encounter: {
    resourceType: 'Encounter',
    indonesianName: 'Kunjungan Pasien (Rajal / IGD / Ranap)',
    category: 'Core Clinical',
    purpose: 'Anchor utama seluruh data klinis dalam satu episode kunjungan pasien.',
    endpoint: '/fhir-r4/v1/Encounter',
    allowedMethods: ['GET', 'POST', 'PUT'],
    satusehatIdentifiers: ['http://sys-ids.kemkes.go.id/encounter/{organizationId}'],
    mandatoryFields: [
      { path: 'resourceType', required: true, type: 'string', description: 'Harus "Encounter".' },
      { path: 'status', required: true, type: 'code', description: 'arrived | in-progress | finished | cancelled.' },
      { path: 'class', required: true, type: 'Coding', description: 'v3-ActCode: AMB (Rajal), EMER (IGD), IMP (Ranap).' },
      { path: 'subject.reference', required: true, type: 'Reference', description: 'Format: Patient/{patientIhsId}.' },
      { path: 'participant[].individual.reference', required: true, type: 'Reference', description: 'Format: Practitioner/{practitionerIhsId}.' },
      { path: 'period.start', required: true, type: 'dateTime', description: 'ISO-8601 dengan offset zona waktu (UTC +00:00).' },
      { path: 'location[].location.reference', required: true, type: 'Reference', description: 'Format: Location/{locationId}.' },
      { path: 'statusHistory[]', required: true, type: 'BackboneElement[]', description: 'Riwayat transisi status beserta period start/end.' },
      { path: 'serviceProvider.reference', required: true, type: 'Reference', description: 'Format: Organization/{organizationId}.' },
    ],
    commonPitfalls: [
      'Lupa menambahkan diagnosis[] saat mengubah status menjadi finished.',
      'Lupa mengonversi waktu lokal ke UTC +00:00.',
    ],
    examplePayload: {
      resourceType: 'Encounter',
      identifier: [{ system: 'http://sys-ids.kemkes.go.id/encounter/10000004', value: 'ENC-2026-000123' }],
      status: 'in-progress',
      class: { system: 'http://terminology.hl7.org/CodeSystem/v3-ActCode', code: 'IMP', display: 'inpatient encounter' },
      subject: { reference: 'Patient/P00000000001', display: 'Ny. Contoh Pasien' },
      participant: [
        {
          type: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v3-ParticipationType', code: 'ATND', display: 'attender' }] }],
          individual: { reference: 'Practitioner/N10000001', display: 'dr. Budi Santoso, Sp.OG' },
        },
      ],
      period: { start: '2026-12-27T01:00:00+00:00' },
      location: [{ location: { reference: 'Location/loc-ward-01', display: 'Kamar Rawat Inap 101' } }],
      statusHistory: [
        { status: 'arrived', period: { start: '2026-12-27T00:55:00+00:00', end: '2026-12-27T01:00:00+00:00' } },
        { status: 'in-progress', period: { start: '2026-12-27T01:00:00+00:00' } },
      ],
      serviceProvider: { reference: 'Organization/10000004' },
    },
  },

  Condition: {
    resourceType: 'Condition',
    indonesianName: 'Diagnosis / Keluhan Klinis',
    category: 'Core Clinical',
    purpose: 'Menyimpan diagnosis ICD-10 (masuk/kerja/pulang) atau keluhan utama SNOMED-CT.',
    endpoint: '/fhir-r4/v1/Condition',
    allowedMethods: ['GET', 'POST', 'PUT'],
    satusehatIdentifiers: [],
    mandatoryFields: [
      { path: 'clinicalStatus', required: true, type: 'CodeableConcept', description: 'active | recurrence | relapse | inactive | remission | resolved.' },
      { path: 'category[]', required: true, type: 'CodeableConcept[]', description: 'encounter-diagnosis atau problem-list-item.' },
      { path: 'code.coding[]', required: true, type: 'Coding[]', description: 'ICD-10 (http://hl7.org/fhir/sid/icd-10) atau SNOMED-CT.' },
      { path: 'subject.reference', required: true, type: 'Reference', description: 'Patient/{patientIhsId}.' },
      { path: 'encounter.reference', required: true, type: 'Reference', description: 'Encounter/{encounterId}.' },
    ],
    commonPitfalls: ['Menggunakan https:// alih-alih http:// pada URI http://hl7.org/fhir/sid/icd-10.'],
    examplePayload: {
      resourceType: 'Condition',
      clinicalStatus: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/condition-clinical', code: 'active', display: 'Active' }] },
      category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/condition-category', code: 'encounter-diagnosis', display: 'Encounter Diagnosis' }] }],
      code: { coding: [{ system: 'http://hl7.org/fhir/sid/icd-10', code: 'O80.0', display: 'Spontaneous vertex delivery' }] },
      subject: { reference: 'Patient/P00000000001' },
      encounter: { reference: 'Encounter/enc-uuid-001' },
      onsetDateTime: '2026-12-27T01:05:00+00:00',
      recordedDate: '2026-12-27T01:10:00+00:00',
    },
  },

  Observation: {
    resourceType: 'Observation',
    indonesianName: 'Observasi TTV / Pemeriksaan Fisik / Hasil Lab / Antropometri',
    category: 'Core Clinical',
    purpose: 'Mencatat hasil ukur klinis (TTV, obstetri, APGAR, antropometri stunting, parameter lab) memakai kode LOINC.',
    endpoint: '/fhir-r4/v1/Observation',
    allowedMethods: ['GET', 'POST', 'PUT'],
    satusehatIdentifiers: [],
    mandatoryFields: [
      { path: 'status', required: true, type: 'code', description: 'final | amended | corrected.' },
      { path: 'category[]', required: true, type: 'CodeableConcept[]', description: 'vital-signs | laboratory | exam | survey.' },
      { path: 'code.coding[]', required: true, type: 'Coding[]', description: 'LOINC (http://loinc.org).' },
      { path: 'subject.reference', required: true, type: 'Reference', description: 'Patient/{patientIhsId}.' },
      { path: 'encounter.reference', required: true, type: 'Reference', description: 'Encounter/{encounterId}.' },
      { path: 'effectiveDateTime', required: true, type: 'dateTime', description: 'Waktu pengukuran (UTC +00:00).' },
      { path: 'value[x] | component[]', required: true, type: 'choice', description: 'Nilai hasil beserta satuan UCUM.' },
    ],
    commonPitfalls: ['Memakai satuan non-UCUM seperti "°C" alih-alih "Cel" pada valueQuantity.code.'],
    examplePayload: {
      resourceType: 'Observation',
      status: 'final',
      category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'vital-signs', display: 'Vital Signs' }] }],
      code: { coding: [{ system: 'http://loinc.org', code: '8310-5', display: 'Body temperature' }] },
      subject: { reference: 'Patient/P00000000001' },
      encounter: { reference: 'Encounter/enc-uuid-001' },
      effectiveDateTime: '2026-12-27T01:15:00+00:00',
      issued: '2026-12-27T01:15:00+00:00',
      performer: [{ reference: 'Practitioner/N10000002' }],
      valueQuantity: { value: 36.8, unit: 'C', system: 'http://unitsofmeasure.org', code: 'Cel' },
    },
  },

  Procedure: {
    resourceType: 'Procedure',
    indonesianName: 'Tindakan Medis / Bedah / Persalinan',
    category: 'Core Clinical',
    purpose: 'Mendokumentasikan tindakan medis, operasi, atau persalinan berkode ICD-9-CM.',
    endpoint: '/fhir-r4/v1/Procedure',
    allowedMethods: ['GET', 'POST', 'PUT'],
    satusehatIdentifiers: [],
    mandatoryFields: [
      { path: 'status', required: true, type: 'code', description: 'completed | in-progress | not-done.' },
      { path: 'code.coding[]', required: true, type: 'Coding[]', description: 'ICD-9-CM (http://hl7.org/fhir/sid/icd-9-cm).' },
      { path: 'subject.reference', required: true, type: 'Reference', description: 'Patient/{patientIhsId}.' },
      { path: 'encounter.reference', required: true, type: 'Reference', description: 'Encounter/{encounterId}.' },
      { path: 'performedPeriod', required: true, type: 'Period', description: 'start & end waktu tindakan (UTC +00:00).' },
    ],
    commonPitfalls: ['Lupa mengisi performedPeriod.end saat status = completed.'],
    examplePayload: {
      resourceType: 'Procedure',
      status: 'completed',
      category: { coding: [{ system: 'http://snomed.info/sct', code: '387713003', display: 'Surgical procedure' }] },
      code: { coding: [{ system: 'http://hl7.org/fhir/sid/icd-9-cm', code: '74.1', display: 'Low cervical cesarean section' }] },
      subject: { reference: 'Patient/P00000000001' },
      encounter: { reference: 'Encounter/enc-uuid-001' },
      performedPeriod: { start: '2026-12-27T02:00:00+00:00', end: '2026-12-27T03:15:00+00:00' },
      performer: [{ actor: { reference: 'Practitioner/N10000001', display: 'dr. Budi Santoso, Sp.OG' } }],
    },
  },

  Medication: {
    resourceType: 'Medication',
    indonesianName: 'Definisi Obat (KFA)',
    category: 'Medication & Pharmacy',
    purpose: 'Mendefinisikan obat non-racikan (NC) atau racikan (SD) berbasis kode KFA sebelum dirujuk oleh MedicationRequest/Dispense/Administration.',
    endpoint: '/fhir-r4/v1/Medication',
    allowedMethods: ['GET', 'POST', 'PUT'],
    satusehatIdentifiers: ['http://sys-ids.kemkes.go.id/medication/{organizationId}'],
    mandatoryFields: [
      { path: 'code.coding[]', required: true, type: 'Coding[]', description: 'Kode KFA (system: http://sys-ids.kemkes.go.id/kfa).' },
      { path: 'status', required: true, type: 'code', description: 'active.' },
      { path: 'extension[]', required: true, type: 'Extension[]', description: 'MedicationType NC (non-compound) atau SD (compound/racikan).' },
    ],
    commonPitfalls: ['Lupa mengisi ingredient[] untuk obat racikan bertipe SD.'],
    examplePayload: {
      resourceType: 'Medication',
      meta: { profile: ['https://fhir.kemkes.go.id/r4/StructureDefinition/Medication'] },
      identifier: [{ system: 'http://sys-ids.kemkes.go.id/medication/10000004', use: 'official', value: 'MED-PCT-500' }],
      code: { coding: [{ system: 'http://sys-ids.kemkes.go.id/kfa', code: '93001019', display: 'Paracetamol 500 mg Tablet' }] },
      status: 'active',
      form: { coding: [{ system: 'http://terminology.kemkes.go.id/CodeSystem/medication-form', code: 'BS066', display: 'Tablet' }] },
      extension: [
        {
          url: 'https://fhir.kemkes.go.id/r4/StructureDefinition/MedicationType',
          valueCodeableConcept: {
            coding: [{ system: 'http://terminology.kemkes.go.id/CodeSystem/medication-type', code: 'NC', display: 'Non-compound' }],
          },
        },
      ],
    },
  },

  MedicationRequest: {
    resourceType: 'MedicationRequest',
    indonesianName: 'Permintaan / E-Resep Obat',
    category: 'Medication & Pharmacy',
    purpose: 'Mencatat resep dokter beserta dosis, rute, aturan pakai, dan jumlah obat.',
    endpoint: '/fhir-r4/v1/MedicationRequest',
    allowedMethods: ['GET', 'POST', 'PUT'],
    satusehatIdentifiers: ['http://sys-ids.kemkes.go.id/prescription/{organizationId}'],
    mandatoryFields: [
      { path: 'status', required: true, type: 'code', description: 'completed | active | cancelled.' },
      { path: 'intent', required: true, type: 'code', description: 'order.' },
      { path: 'medicationReference.reference', required: true, type: 'Reference', description: 'Medication/{medicationId}.' },
      { path: 'subject.reference', required: true, type: 'Reference', description: 'Patient/{patientIhsId}.' },
      { path: 'encounter.reference', required: true, type: 'Reference', description: 'Encounter/{encounterId}.' },
      { path: 'authoredOn', required: true, type: 'dateTime', description: 'Waktu resep ditulis (UTC +00:00).' },
      { path: 'requester.reference', required: true, type: 'Reference', description: 'Practitioner/{doctorIhsId}.' },
    ],
    commonPitfalls: ['Mengirim MedicationRequest tanpa kode KFA valid di resource Medication terkait.'],
    examplePayload: {
      resourceType: 'MedicationRequest',
      identifier: [{ system: 'http://sys-ids.kemkes.go.id/prescription/10000004', use: 'official', value: 'RX-20261227-001' }],
      status: 'completed',
      intent: 'order',
      category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/medicationrequest-category', code: 'inpatient', display: 'Inpatient' }] }],
      medicationReference: { reference: 'Medication/med-uuid-001', display: 'Paracetamol 500 mg Tablet' },
      subject: { reference: 'Patient/P00000000001' },
      encounter: { reference: 'Encounter/enc-uuid-001' },
      authoredOn: '2026-12-27T01:30:00+00:00',
      requester: { reference: 'Practitioner/N10000001', display: 'dr. Budi Santoso, Sp.OG' },
      dosageInstruction: [{ sequence: 1, text: '3x1 tablet sesudah makan', timing: { repeat: { frequency: 3, period: 1, periodUnit: 'd' } } }],
      dispenseRequest: {
        quantity: { value: 10, unit: 'TAB', system: 'http://terminology.hl7.org/CodeSystem/v3-orderableDrugForm', code: 'TAB' },
      },
    },
  },

  MedicationDispense: {
    resourceType: 'MedicationDispense',
    indonesianName: 'Penyerahan Obat Farmasi',
    category: 'Medication & Pharmacy',
    purpose: 'Mencatat realisasi obat yang disiapkan & diserahkan oleh instalasi farmasi.',
    endpoint: '/fhir-r4/v1/MedicationDispense',
    allowedMethods: ['GET', 'POST', 'PUT'],
    satusehatIdentifiers: ['http://sys-ids.kemkes.go.id/prescription/{organizationId}'],
    mandatoryFields: [
      { path: 'status', required: true, type: 'code', description: 'completed | in-progress.' },
      { path: 'medicationReference.reference', required: true, type: 'Reference', description: 'Medication/{medicationId}.' },
      { path: 'subject.reference', required: true, type: 'Reference', description: 'Patient/{patientIhsId}.' },
      { path: 'context.reference', required: true, type: 'Reference', description: 'Encounter/{encounterId} (bukan field encounter!).' },
      { path: 'authorizingPrescription[].reference', required: true, type: 'Reference[]', description: 'MedicationRequest/{medReqId}.' },
      { path: 'whenHandedOver', required: true, type: 'dateTime', description: 'Waktu penyerahan (UTC +00:00).' },
    ],
    commonPitfalls: ['Memakai field "encounter" alih-alih "context" — pada FHIR R4 MedicationDispense, referensi kunjungan menggunakan "context".'],
    examplePayload: {
      resourceType: 'MedicationDispense',
      status: 'completed',
      medicationReference: { reference: 'Medication/med-uuid-001' },
      subject: { reference: 'Patient/P00000000001' },
      context: { reference: 'Encounter/enc-uuid-001' },
      performer: [{ actor: { reference: 'Practitioner/N10000009', display: 'apt. Farmasi' } }],
      location: { reference: 'Location/loc-farmasi-01' },
      authorizingPrescription: [{ reference: 'MedicationRequest/mr-uuid-001' }],
      quantity: { value: 10, unit: 'TAB', system: 'http://terminology.hl7.org/CodeSystem/v3-orderableDrugForm', code: 'TAB' },
      whenPrepared: '2026-12-27T01:40:00+00:00',
      whenHandedOver: '2026-12-27T01:50:00+00:00',
    },
  },

  ServiceRequest: {
    resourceType: 'ServiceRequest',
    indonesianName: 'Order Penunjang (Lab / Radiologi / Rujukan)',
    category: 'Diagnostic & Imaging',
    purpose: 'Permintaan pemeriksaan laboratorium, radiologi, atau rujukan antar faskes berkode LOINC.',
    endpoint: '/fhir-r4/v1/ServiceRequest',
    allowedMethods: ['GET', 'POST', 'PUT'],
    satusehatIdentifiers: ['http://sys-ids.kemkes.go.id/servicerequest/{organizationId}'],
    mandatoryFields: [
      { path: 'status', required: true, type: 'code', description: 'active | completed | revoked.' },
      { path: 'intent', required: true, type: 'code', description: 'order.' },
      { path: 'code.coding[]', required: true, type: 'Coding[]', description: 'LOINC panel/tes.' },
      { path: 'subject.reference', required: true, type: 'Reference', description: 'Patient/{patientIhsId}.' },
      { path: 'encounter.reference', required: true, type: 'Reference', description: 'Encounter/{encounterId}.' },
    ],
    commonPitfalls: ['Lupa mengisi Accession Number untuk order radiologi yang terhubung PACS.'],
    examplePayload: {
      resourceType: 'ServiceRequest',
      status: 'active',
      intent: 'order',
      priority: 'routine',
      category: [{ coding: [{ system: 'http://snomed.info/sct', code: '108252007', display: 'Laboratory procedure' }] }],
      code: { coding: [{ system: 'http://loinc.org', code: '58410-2', display: 'CBC panel - Blood by Automated count' }] },
      subject: { reference: 'Patient/P00000000001' },
      encounter: { reference: 'Encounter/enc-uuid-001' },
      occurrenceDateTime: '2026-12-27T01:20:00+00:00',
      requester: { reference: 'Practitioner/N10000001' },
    },
  },

  Specimen: {
    resourceType: 'Specimen',
    indonesianName: 'Spesimen Laboratorium',
    category: 'Diagnostic & Imaging',
    purpose: 'Mencatat pengambilan dan penerimaan sampel lab (darah, urin, sputum TB, swab).',
    endpoint: '/fhir-r4/v1/Specimen',
    allowedMethods: ['GET', 'POST', 'PUT'],
    satusehatIdentifiers: ['http://sys-ids.kemkes.go.id/specimen/{organizationId}'],
    mandatoryFields: [
      { path: 'status', required: true, type: 'code', description: 'available.' },
      { path: 'type.coding[]', required: true, type: 'Coding[]', description: 'SNOMED-CT jenis spesimen.' },
      { path: 'subject.reference', required: true, type: 'Reference', description: 'Patient/{patientIhsId}.' },
      { path: 'request[].reference', required: true, type: 'Reference[]', description: 'ServiceRequest/{srId}.' },
    ],
    commonPitfalls: ['Lupa menautkan request[] ke ServiceRequest ID.'],
    examplePayload: {
      resourceType: 'Specimen',
      status: 'available',
      type: { coding: [{ system: 'http://snomed.info/sct', code: '122555007', display: 'Venous blood specimen' }] },
      subject: { reference: 'Patient/P00000000001' },
      request: [{ reference: 'ServiceRequest/sr-uuid-001' }],
      receivedTime: '2026-12-27T01:35:00+00:00',
      collection: { collectedDateTime: '2026-12-27T01:25:00+00:00' },
    },
  },

  DiagnosticReport: {
    resourceType: 'DiagnosticReport',
    indonesianName: 'Laporan Hasil Final Lab / Radiologi',
    category: 'Diagnostic & Imaging',
    purpose: 'Menggabungkan hasil Observation parameter lab atau ImagingStudy radiologi menjadi laporan final.',
    endpoint: '/fhir-r4/v1/DiagnosticReport',
    allowedMethods: ['GET', 'POST', 'PUT'],
    satusehatIdentifiers: ['http://sys-ids.kemkes.go.id/diagnostic/{organizationId}/lab'],
    mandatoryFields: [
      { path: 'status', required: true, type: 'code', description: 'final | preliminary.' },
      { path: 'category[]', required: true, type: 'CodeableConcept[]', description: 'v2-0074 (LAB / RAD).' },
      { path: 'code.coding[]', required: true, type: 'Coding[]', description: 'LOINC panel/pemeriksaan.' },
      { path: 'subject.reference', required: true, type: 'Reference', description: 'Patient/{patientIhsId}.' },
      { path: 'encounter.reference', required: true, type: 'Reference', description: 'Encounter/{encounterId}.' },
      { path: 'basedOn[].reference', required: true, type: 'Reference[]', description: 'ServiceRequest/{srId}.' },
      { path: 'result[].reference', required: true, type: 'Reference[]', description: 'Observation/{obsId}.' },
    ],
    commonPitfalls: ['Result array kosong saat status final.'],
    examplePayload: {
      resourceType: 'DiagnosticReport',
      status: 'final',
      category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/v2-0074', code: 'LAB', display: 'Laboratory' }] }],
      code: { coding: [{ system: 'http://loinc.org', code: '58410-2', display: 'CBC panel - Blood by Automated count' }] },
      subject: { reference: 'Patient/P00000000001' },
      encounter: { reference: 'Encounter/enc-uuid-001' },
      effectiveDateTime: '2026-12-27T02:10:00+00:00',
      issued: '2026-12-27T02:15:00+00:00',
      basedOn: [{ reference: 'ServiceRequest/sr-uuid-001' }],
      specimen: [{ reference: 'Specimen/spec-uuid-001' }],
      result: [{ reference: 'Observation/obs-hb-001' }],
    },
  },

  Composition: {
    resourceType: 'Composition',
    indonesianName: 'Resume Medis / Discharge Summary',
    category: 'Program & Document',
    purpose: 'Dokumen ringkasan pulang terstruktur (wajib untuk kepatuhan RME Rawat Inap).',
    endpoint: '/fhir-r4/v1/Composition',
    allowedMethods: ['GET', 'POST', 'PUT'],
    satusehatIdentifiers: ['http://sys-ids.kemkes.go.id/composition/{organizationId}'],
    mandatoryFields: [
      { path: 'status', required: true, type: 'code', description: 'final | preliminary.' },
      { path: 'type.coding[]', required: true, type: 'Coding[]', description: 'LOINC 18842-5 (Discharge summary).' },
      { path: 'subject.reference', required: true, type: 'Reference', description: 'Patient/{patientIhsId}.' },
      { path: 'encounter.reference', required: true, type: 'Reference', description: 'Encounter/{encounterId}.' },
      { path: 'date', required: true, type: 'dateTime', description: 'Waktu finalisasi resume (UTC +00:00).' },
      { path: 'author[].reference', required: true, type: 'Reference[]', description: 'Practitioner/{dpjpIhsId}.' },
      { path: 'title', required: true, type: 'string', description: 'Judul dokumen (mis. Resume Medis Rawat Inap).' },
      { path: 'custodian.reference', required: true, type: 'Reference', description: 'Organization/{orgId}.' },
      { path: 'section[]', required: true, type: 'BackboneElement[]', description: 'Bagian terstruktur (diagnosis, obat pulang, edukasi).' },
    ],
    commonPitfalls: ['Lupa mengisi custodian.reference ke Organization ID Fasyankes.'],
    examplePayload: {
      resourceType: 'Composition',
      status: 'final',
      type: { coding: [{ system: 'http://loinc.org', code: '18842-5', display: 'Discharge summary' }] },
      subject: { reference: 'Patient/P00000000001' },
      encounter: { reference: 'Encounter/enc-uuid-001' },
      date: '2026-12-29T04:00:00+00:00',
      author: [{ reference: 'Practitioner/N10000001', display: 'dr. Budi Santoso, Sp.OG' }],
      title: 'Resume Medis Rawat Inap',
      custodian: { reference: 'Organization/10000004' },
      section: [
        {
          code: { coding: [{ system: 'http://loinc.org', code: '11535-2', display: 'Hospital discharge Dx Document' }] },
          entry: [{ reference: 'Condition/cond-discharge-001' }],
        },
      ],
    },
  },
};

export const SATUSEHAT_RESOURCES: Record<string, SatusehatResourceSpec> = {
  ...CORE_SATUSEHAT_RESOURCES,
  ...EXTENDED_SATUSEHAT_RESOURCES,
  ...Object.fromEntries(ADDITIONAL_RESOURCES.map(spec => [spec.resourceType, spec])),
};

for (const spec of Object.values(SATUSEHAT_RESOURCES)) {
  const type = spec.resourceType;
  spec.format = ['BillingStatus', 'ChargeItemResponse'].includes(type) ? 'SATUSEHAT JSON' : 'FHIR';
  spec.sources = resourceSources(type);
  const routes = OPERATIONS.filter(op => op.resourceType === type);
  spec.allowedMethods = [...new Set(routes.map(r => r.method))];
  spec.endpoint = !routes.length ? '' : '/fhir-r4/v1/' + (type === 'Bundle' ? '' : type);
  if (!routes.length) spec.commonPitfalls.push('Belum ada operasi langsung pada koleksi Postman yang diaudit.');
  if (spec.format !== 'FHIR') {
    delete spec.examplePayload.resourceType;
  }
}

export function listSupportedResourceTypes(): string[] {
  return Object.keys(SATUSEHAT_RESOURCES);
}

export function listResourceSummaries(): Array<{
  resourceType: string;
  indonesianName: string;
  category: string;
  endpoint: string;
  format: SatusehatResourceSpec['format'];
  allowedMethods: SatusehatResourceSpec['allowedMethods'];
}> {
  return Object.values(SATUSEHAT_RESOURCES).map((res) => ({
    resourceType: res.resourceType,
    indonesianName: res.indonesianName,
    category: res.category,
    format: res.format,
    allowedMethods: res.allowedMethods,
    endpoint: res.endpoint,
  }));
}

import type { SimrsModuleBlueprint } from '../types/satusehat.js';

/**
 * Clean-room SIMRS / EMR Integration Blueprint (generic untuk semua SIMRS Indonesia:
 * Spring Boot, Laravel, Go, Node.js, dll) — tanpa data atau nama faskes tertentu.
 */
export const SIMRS_INTEGRATION_BLUEPRINTS: readonly SimrsModuleBlueprint[] = [
  {
    domain: 'Identitas Pasien & Bayi Baru Lahir',
    typicalTables: ['patients', 'patient_consents'],
    fhirResources: ['Patient', 'RelatedPerson', 'Consent'],
    requiredColumns: ['nik (16 digit)', 'ihs_number (unique, indexed)', 'mother_nik (untuk BBL)', 'satusehat_consent_status (OPTIN/OPTOUT)'],
    syncTrigger: 'Saat pendaftaran pasien baru / penandatanganan General Consent.',
    syncStrategy: 'Lookup GET /Patient?identifier=nik|{nik}; untuk BBL gunakan POST /Patient (nik-ibu) + RelatedPerson; kirim Consent OPTIN.',
  },
  {
    domain: 'Master Tenaga Kesehatan & Struktur Unit',
    typicalTables: ['employees / practitioners', 'departments / polyclinics', 'wards', 'rooms', 'beds'],
    fhirResources: ['Practitioner', 'Organization', 'Location'],
    requiredColumns: ['employee.nik', 'employee.ihs_number', 'unit.satusehat_organization_id', 'room_or_bed.satusehat_location_id'],
    syncTrigger: 'Sekali saat onboarding fasyankes & ketika ada penambahan nakes/poli/kamar baru.',
    syncStrategy: 'Lookup Practitioner by NIK; POST /Organization & POST /Location satu kali lalu simpan UUID permanen di DB master.',
  },
  {
    domain: 'Kunjungan (Rawat Jalan, IGD, Rawat Inap) & Episode Program',
    typicalTables: ['encounters', 'inpatient_admissions', 'program_episodes'],
    fhirResources: ['EpisodeOfCare', 'Encounter'],
    requiredColumns: ['satusehat_encounter_id', 'satusehat_episode_id', 'satusehat_sync_status', 'satusehat_last_error'],
    syncTrigger: 'POST /Encounter saat check-in/admisi; PUT /Encounter/{id} saat selesai/pulang.',
    syncStrategy: 'Pisahkan Encounter IGD (EMER) dan Rawat Inap (IMP); tautkan kunjungan ANC/PNC/TBC ke EpisodeOfCare yang sama.',
  },
  {
    domain: 'Klinis: Asesmen, Diagnosis, TTV, Tindakan & Resume Medis',
    typicalTables: ['vital_signs', 'diagnoses', 'procedures', 'allergies', 'cppt', 'medical_resumes'],
    fhirResources: ['Observation', 'AllergyIntolerance', 'Condition', 'Procedure', 'ClinicalImpression', 'CarePlan', 'Composition'],
    requiredColumns: ['icd10_code', 'icd9_code', 'loinc_code', 'snomed_code', 'is_strikethrough (audit koreksi)', 'satusehat_resource_id'],
    syncTrigger: 'Setelah Encounter ID tersedia; Composition dikirim saat Resume Medis final sebelum/bersamaan closing Encounter.',
    syncStrategy: 'Kirim hanya observasi aktif (abaikan baris koreksi/strikethrough). Gunakan Bundle transaction saat checkout/pulang bila ingin atomik.',
  },
  {
    domain: 'Farmasi & Imunisasi',
    typicalTables: ['medications', 'prescriptions', 'prescription_dispenses', 'medication_administrations', 'immunizations'],
    fhirResources: ['Medication', 'MedicationRequest', 'MedicationDispense', 'MedicationAdministration', 'MedicationStatement', 'Immunization'],
    requiredColumns: ['medication.kfa_code', 'medication.satusehat_medication_id', 'lot_number & expiration_date (vaksin)'],
    syncTrigger: 'Resep diterbitkan → Dispense farmasi → Administrasi perawat bangsal / penyuntikan vaksin.',
    syncStrategy: 'Sinkronkan kfa_code via KFA v2; bedakan Medication NC (non-racikan) vs SD (racikan); ingat field context pada MedicationDispense/Administration.',
  },
  {
    domain: 'Penunjang Diagnostik (Laboratorium & Radiologi)',
    typicalTables: ['lab_orders', 'lab_specimens', 'lab_results', 'radiology_orders', 'radiology_reports'],
    fhirResources: ['ServiceRequest', 'Specimen', 'ImagingStudy', 'Observation', 'DiagnosticReport'],
    requiredColumns: ['test_type.loinc_code', 'specimen.snomed_code', 'accession_number (radiologi)', 'study_instance_uid'],
    syncTrigger: 'Order → Sampling/DICOM → Verifikasi Hasil Final.',
    syncStrategy: 'Kirim berurutan sesuai dependency: ServiceRequest → Specimen/ImagingStudy → Observation → DiagnosticReport.',
  },
];

export const RECOMMENDED_OUTBOX_ARCHITECTURE = {
  pattern: 'Transactional Outbox + Async Worker + Redis OAuth2 Token Cache',
  rationale:
    'Jangan pernah panggil API SATUSEHAT secara sinkron di tengah request pelayanan klinis. Jika gateway SATUSEHAT melambat atau 5xx, pelayanan pasien di poli/IGD/bangsal tetap berjalan 100% normal.',
  recommendedTable: 'satusehat_sync_outbox',
  columns: [
    'id BIGSERIAL PRIMARY KEY',
    'entity_type VARCHAR(50) NOT NULL',
    'entity_id BIGINT NOT NULL',
    'fhir_resource_type VARCHAR(50) NOT NULL',
    'http_method VARCHAR(10) NOT NULL',
    'endpoint_path VARCHAR(255) NOT NULL',
    'payload_json TEXT NOT NULL',
    'status VARCHAR(20) NOT NULL (PENDING, IN_PROGRESS, SENT, FAILED_RETRYABLE, FAILED_PERMANENT)',
    'satusehat_resource_id VARCHAR(100)',
    'retry_count INT NOT NULL DEFAULT 0',
    'next_retry_at TIMESTAMP',
    'last_http_status INT',
    'last_error_body TEXT',
    'created_at TIMESTAMP NOT NULL',
    'updated_at TIMESTAMP NOT NULL',
  ],
  retryPolicy:
    'Exponential backoff (1m, 5m, 15m, 1h, 6h) untuk HTTP 429/5xx/timeout; hentikan retry (FAILED_PERMANENT) untuk HTTP 400/422 OperationOutcome agar tim RM/IT memperbaiki data master/mapping.',
};

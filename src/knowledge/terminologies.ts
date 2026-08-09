import type { TerminologyGroup } from '../types/satusehat.js';

export const SATUSEHAT_TERMINOLOGIES: readonly TerminologyGroup[] = [
  {
    id: 'encounter-class',
    name: 'Encounter Class (v3-ActCode)',
    systemUrl: 'http://terminology.hl7.org/CodeSystem/v3-ActCode',
    usedIn: ['Encounter.class'],
    description: 'Klasifikasi jenis layanan kunjungan fasyankes.',
    entries: [
      { code: 'AMB', display: 'ambulatory', indonesianMeaning: 'Rawat Jalan / Poliklinik / Puskesmas' },
      { code: 'EMER', display: 'emergency', indonesianMeaning: 'Instalasi Gawat Darurat (IGD)' },
      { code: 'IMP', display: 'inpatient encounter', indonesianMeaning: 'Rawat Inap (Bangsal / ICU / VK / Perinatologi)' },
    ],
  },
  {
    id: 'vital-signs-loinc',
    name: 'Vital Signs & Antropometri Umum (LOINC)',
    systemUrl: 'http://loinc.org',
    usedIn: ['Observation.code'],
    description: 'Kode LOINC standar untuk tanda-tanda vital & antropometri dengan satuan UCUM.',
    entries: [
      { code: '8480-6', display: 'Systolic blood pressure', indonesianMeaning: 'Tekanan Darah Sistolik (UCUM: mm[Hg])' },
      { code: '8462-4', display: 'Diastolic blood pressure', indonesianMeaning: 'Tekanan Darah Diastolik (UCUM: mm[Hg])' },
      { code: '8867-4', display: 'Heart rate', indonesianMeaning: 'Nadi / Heart Rate (UCUM: /min)' },
      { code: '9279-1', display: 'Respiratory rate', indonesianMeaning: 'Laju Pernapasan / RR (UCUM: /min)' },
      { code: '8310-5', display: 'Body temperature', indonesianMeaning: 'Suhu Tubuh (UCUM: Cel)' },
      { code: '59408-5', display: 'Oxygen saturation in Arterial blood by Pulse oximetry', indonesianMeaning: 'SpO2 Oksimetri (UCUM: %)' },
      { code: '29463-7', display: 'Body weight', indonesianMeaning: 'Berat Badan (UCUM: kg)' },
      { code: '8302-2', display: 'Body height', indonesianMeaning: 'Tinggi / Panjang Badan (UCUM: cm)' },
      { code: '39156-5', display: 'Body mass index (BMI)', indonesianMeaning: 'Indeks Massa Tubuh / IMT (UCUM: kg/m2)' },
      { code: '72514-3', display: 'Pain severity - 0-10 verbal numeric rating', indonesianMeaning: 'Skala Nyeri 0–10' },
      { code: '9269-2', display: 'Glasgow coma score total', indonesianMeaning: 'Skor GCS Total' },
    ],
  },
  {
    id: 'obstetry-newborn-loinc',
    name: 'Obstetri, ANC/INC/PNC & Bayi Baru Lahir (LOINC)',
    systemUrl: 'http://loinc.org',
    usedIn: ['Observation.code'],
    description: 'Kode LOINC Playbook KIA untuk ANC, persalinan, nifas, dan identifikasi BBL.',
    entries: [
      { code: '11996-6', display: '[#] Pregnancies', indonesianMeaning: 'Gravida (G)' },
      { code: '11977-6', display: '[#] Parity', indonesianMeaning: 'Para (P)' },
      { code: '69043-8', display: 'Other pregnancy outcomes #', indonesianMeaning: 'Abortus (A)' },
      { code: '8665-2', display: 'Last menstrual period start date', indonesianMeaning: 'HPHT (Hari Pertama Haid Terakhir)' },
      { code: '11778-8', display: 'Delivery date Estimated', indonesianMeaning: 'HPL / Taksiran Persalinan' },
      { code: '11881-0', display: 'Uterus Fundal height Tape measure', indonesianMeaning: 'TFU / Tinggi Fundus Uteri (UCUM: cm)' },
      { code: '55283-6', display: 'Fetal Heart rate', indonesianMeaning: 'DJJ / Denyut Jantung Janin (UCUM: /min)' },
      { code: '9272-6', display: '1 minute Apgar Score', indonesianMeaning: 'Skor APGAR Menit ke-1' },
      { code: '9274-2', display: '5 minute Apgar Score', indonesianMeaning: 'Skor APGAR Menit ke-5' },
      { code: '8339-4', display: 'Birth weight Measured', indonesianMeaning: 'Berat Badan Lahir (UCUM: g atau kg)' },
      { code: '89269-5', display: 'Body height Measured --at birth', indonesianMeaning: 'Panjang Badan Lahir (UCUM: cm)' },
    ],
  },
  {
    id: 'stunting-growth-loinc',
    name: 'Tumbuh Kembang Anak & Stunting (LOINC)',
    systemUrl: 'http://loinc.org',
    usedIn: ['Observation.code'],
    description: 'Kode LOINC antropometri balita & Z-score WHO untuk Playbook Gizi / Stunting.',
    entries: [
      { code: '9843-4', display: 'Head Occipital-frontal circumference', indonesianMeaning: 'Lingkar Kepala Anak (UCUM: cm)' },
      { code: '56072-2', display: 'Circumference Mid upper arm', indonesianMeaning: 'Lingkar Lengan Atas / LILA (UCUM: cm)' },
      { code: '77606-2', display: 'Weight-for-length Per age and sex', indonesianMeaning: 'Indeks BB/PB atau BB/TB (Wasting/Gizi Kurang)' },
      { code: '59576-9', display: 'Body mass index (BMI) [Percentile] Per age and sex', indonesianMeaning: 'IMT menurut Umur (IMT/U)' },
      { code: '8287-5', display: 'Head Occipital-frontal circumference by Tape measure', indonesianMeaning: 'Pengukuran Lingkar Kepala Pita Ukur' },
    ],
  },
  {
    id: 'lab-specimen-snomed',
    name: 'Jenis Spesimen Laboratorium (SNOMED-CT)',
    systemUrl: 'http://snomed.info/sct',
    usedIn: ['Specimen.type'],
    description: 'Kode SNOMED-CT untuk spesimen darah, urin, dahak TB, dan swab.',
    entries: [
      { code: '122555007', display: 'Venous blood specimen', indonesianMeaning: 'Sampel Darah Vena' },
      { code: '119297000', display: 'Blood specimen', indonesianMeaning: 'Sampel Darah Umum' },
      { code: '122575003', display: 'Urine specimen', indonesianMeaning: 'Sampel Urin' },
      { code: '119334006', display: 'Sputum specimen', indonesianMeaning: 'Sampel Dahak / Sputum (BTA / TCM TB)' },
      { code: '258500001', display: 'Nasopharyngeal swab', indonesianMeaning: 'Swab Nasofaring' },
      { code: '119339001', display: 'Stool specimen', indonesianMeaning: 'Sampel Feses' },
    ],
  },
  {
    id: 'radiology-modality-dicom',
    name: 'Modalitas Radiologi (DICOM Acquisition Modality)',
    systemUrl: 'http://dicom.nema.org/resources/ontology/DCM',
    usedIn: ['ImagingStudy.modality', 'ImagingStudy.series.modality'],
    description: 'Kode modalitas pencitraan standar DICOM untuk ImagingStudy.',
    entries: [
      { code: 'US', display: 'Ultrasound', indonesianMeaning: 'USG (Obstetri / Abdomen / Jantung)' },
      { code: 'CR', display: 'Computed Radiography', indonesianMeaning: 'Foto Rontgen CR' },
      { code: 'DX', display: 'Digital Radiography', indonesianMeaning: 'Foto Rontgen Digital (DR)' },
      { code: 'CT', display: 'Computed Tomography', indonesianMeaning: 'CT Scan' },
      { code: 'MR', display: 'Magnetic Resonance', indonesianMeaning: 'MRI' },
    ],
  },
  {
    id: 'immunization-vaccines',
    name: 'Vaksin Imunisasi Rutin (KFA / CVX)',
    systemUrl: 'http://sys-ids.kemkes.go.id/kfa',
    usedIn: ['Immunization.vaccineCode'],
    description: 'Contoh kelompok vaksin rutin nasional (gunakan kode KFA aktual dari KFA v2 untuk produksi).',
    entries: [
      { code: 'VG17', display: 'Hepatitis B (HB-0)', indonesianMeaning: 'Vaksin Hepatitis B bayi baru lahir (<24 jam)', notes: 'Cek kode KFA produk aktual via satusehat_kfa_search' },
      { code: 'VG01', display: 'BCG', indonesianMeaning: 'Vaksin BCG (usia 0–1 bulan)' },
      { code: 'VG11', display: 'Polio (OPV / IPV)', indonesianMeaning: 'Vaksin Polio Tetes / Suntik' },
      { code: 'VG04', display: 'DPT-HB-Hib (Pentabio)', indonesianMeaning: 'Vaksin Pentavalen (usia 2, 3, 4, 18 bulan)' },
      { code: 'VG09', display: 'MR (Measles Rubella)', indonesianMeaning: 'Vaksin Campak-Rubella (usia 9 & 18 bulan)' },
      { code: 'VG14', display: 'PCV', indonesianMeaning: 'Vaksin Pneumokokus (usia 2, 3, 12 bulan)' },
      { code: 'VG15', display: 'Rotavirus', indonesianMeaning: 'Vaksin Rotavirus (usia 2, 3, 4 bulan)' },
    ],
  },
  {
    id: 'discharge-disposition',
    name: 'Cara Pulang / Discharge Disposition',
    systemUrl: 'http://terminology.hl7.org/CodeSystem/discharge-disposition',
    usedIn: ['Encounter.hospitalization.dischargeDisposition'],
    description: 'Kode kondisi/cara pulang pasien dari Rawat Inap atau IGD.',
    entries: [
      { code: 'home', display: 'Home', indonesianMeaning: 'BLPL (Boleh Pulang / Atas Persetujuan Dokter)' },
      { code: 'aadvice', display: 'Left against advice', indonesianMeaning: 'APS (Atas Permintaan Sendiri / Pulang Paksa)' },
      { code: 'other-hcf', display: 'Other healthcare facility', indonesianMeaning: 'Dirujuk ke RS / Faskes Lain' },
      { code: 'exp', display: 'Expired', indonesianMeaning: 'Meninggal Dunia' },
    ],
  },
  {
    id: 'diagnosis-role',
    name: 'Peran Diagnosis pada Encounter',
    systemUrl: 'http://terminology.hl7.org/CodeSystem/diagnosis-role',
    usedIn: ['Encounter.diagnosis.use'],
    description: 'Pembeda diagnosis masuk, diagnosis pulang, keluhan utama, dan komorbid.',
    entries: [
      { code: 'AD', display: 'Admission diagnosis', indonesianMeaning: 'Diagnosis Masuk (Rawat Inap)' },
      { code: 'DD', display: 'Discharge diagnosis', indonesianMeaning: 'Diagnosis Pulang / Utama (Akhir)' },
      { code: 'CC', display: 'Chief complaint', indonesianMeaning: 'Keluhan Utama' },
      { code: 'CM', display: 'Comorbidity diagnosis', indonesianMeaning: 'Diagnosis Sekunder / Penyerta' },
    ],
  },
  {
    id: 'tb-ptm-icd10',
    name: 'Kode ICD-10 Program Nasional (TBC & PTM)',
    systemUrl: 'http://hl7.org/fhir/sid/icd-10',
    usedIn: ['Condition.code'],
    description: 'Contoh kode ICD-10 utama yang sering dipakai di Playbook TBC dan PTM (Hipertensi/DM).',
    entries: [
      { code: 'A15.0', display: 'Tuberculosis of lung, confirmed by sputum microscopy', indonesianMeaning: 'TB Paru terkonfirmasi bakteriologis' },
      { code: 'A16.2', display: 'Tuberculosis of lung, without mention of bacteriological confirmation', indonesianMeaning: 'TB Paru terdiagnosis klinis' },
      { code: 'I10', display: 'Essential (primary) hypertension', indonesianMeaning: 'Hipertensi esensial / primer (PTM)' },
      { code: 'E11.9', display: 'Type 2 diabetes mellitus without complications', indonesianMeaning: 'Diabetes Melitus Tipe 2 tanpa komplikasi (PTM)' },
      { code: 'E45', display: 'Retarded development following protein-energy malnutrition', indonesianMeaning: 'Stunting / gangguan pertumbuhan akibat malnutrisi' },
    ],
  },
  {
    id: 'kemkes-identifiers',
    name: 'System Identifier & Terminology URI Resmi SATUSEHAT',
    systemUrl: 'https://fhir.kemkes.go.id / http://sys-ids.kemkes.go.id',
    usedIn: ['identifier.system', 'code.coding.system'],
    description: 'Daftar URI namespace resmi — perhatikan ketat perbedaan http vs https!',
    entries: [
      { code: 'https://fhir.kemkes.go.id/id/nik', display: 'NIK Dukcapil', indonesianMeaning: 'Identifier Patient & Practitioner (HTTPS)' },
      { code: 'https://fhir.kemkes.go.id/id/nik-ibu', display: 'NIK Ibu (BBL)', indonesianMeaning: 'Identifier Bayi Baru Lahir sebelum punya NIK (HTTPS)' },
      { code: 'https://fhir.kemkes.go.id/id/ihs-number', display: 'IHS Number', indonesianMeaning: 'Nomor IHS SATUSEHAT (HTTPS)' },
      { code: 'http://sys-ids.kemkes.go.id/kfa', display: 'Kode KFA', indonesianMeaning: 'Kamus Farmasi & Alkes (HTTP)' },
      { code: 'http://hl7.org/fhir/sid/icd-10', display: 'ICD-10', indonesianMeaning: 'Diagnosis Penyakit (HTTP)' },
      { code: 'http://hl7.org/fhir/sid/icd-9-cm', display: 'ICD-9-CM', indonesianMeaning: 'Tindakan / Prosedur Medis (HTTP)' },
      { code: 'http://loinc.org', display: 'LOINC', indonesianMeaning: 'Observasi, TTV, Lab, & Dokumen Composition (HTTP)' },
      { code: 'http://snomed.info/sct', display: 'SNOMED-CT', indonesianMeaning: 'Keluhan, Alergi, Spesimen, & Kategori Klinis (HTTP)' },
    ],
  },
];

export function searchTerminologies(query?: string): TerminologyGroup[] {
  const needle = query?.trim().toLowerCase();
  if (!needle) {
    return [...SATUSEHAT_TERMINOLOGIES];
  }

  return SATUSEHAT_TERMINOLOGIES.map((group) => {
    const groupMatch =
      group.id.toLowerCase().includes(needle) ||
      group.name.toLowerCase().includes(needle) ||
      group.systemUrl.toLowerCase().includes(needle) ||
      group.description.toLowerCase().includes(needle);

    if (groupMatch) {
      return group;
    }

    const matchingEntries = group.entries.filter((entry) =>
      [entry.code, entry.display, entry.indonesianMeaning, entry.notes ?? '']
        .join(' ')
        .toLowerCase()
        .includes(needle),
    );

    if (matchingEntries.length === 0) {
      return null;
    }

    return { ...group, entries: matchingEntries };
  }).filter((group): group is TerminologyGroup => group !== null);
}

import type { CoreWorkflowId, SatusehatWorkflowSpec, WorkflowId, WorkflowStep } from '../types/satusehat.js';
import { COLLECTIONS, collectionSource, OPERATIONS } from './sources.js';
import { SATUSEHAT_RESOURCES } from './resources.js';

export const CORE_COLLECTIONS: Partial<Record<CoreWorkflowId, string>> = {
  outpatient: '01', inpatient: '02', emergency: '03', pharmacy: '04', anc_pregnancy: '06',
  inc_delivery: '07', pnc_postnatal: '08', immunization: '13', stunting_nutrition: '14',
  ptm_chronic: '19', tuberculosis: '34',
};

// Each sequence is one representative path through the module, not a list of required submissions.
type Flow = [collection: string, summary: string, sequence: string, pitfall: string];
export const ADDITIONAL_FLOWS = {
  fhir_examples: ['00', 'Contoh dasar pencarian identitas dan pencatatan kunjungan.', 'GET:Patient GET:Practitioner Encounter Observation Condition', 'Pilih contoh sesuai modul sebelum menyesuaikan payload.'],
  neonatus: ['09', 'Hubungkan episode neonatus dengan kunjungan dan hasil pemeriksaan bayi.', 'Patient EpisodeOfCare Encounter Observation QuestionnaireResponse Immunization', 'Gunakan IHS bayi untuk data bayi.'],
  congenital_hypothyroidism: ['10', 'Lacak pemeriksaan SHK dari permintaan sampai laporan laboratorium.', 'Encounter ServiceRequest Specimen Observation DiagnosticReport', 'Jangan menukar ID spesimen dengan ID permintaan.'],
  maternal_perinatal_death: ['11', 'Satukan riwayat kunjungan, hasil, dan laporan kematian maternal atau perinatal.', 'Encounter QuestionnaireResponse Observation Condition Composition', 'Pisahkan rekam ibu dan bayi.'],
  mtbs: ['12', 'Rekam penilaian balita dan tindak lanjut dalam episode MTBS.', 'EpisodeOfCare Encounter QuestionnaireResponse Observation Condition Procedure', 'Simpan ID episode untuk kunjungan berikutnya.'],
  child_development: ['15', 'Tautkan wawancara, pengukuran, dan asesmen tumbuh kembang.', 'Encounter QuestionnaireResponse Observation Condition ServiceRequest', 'Simpan usia dan waktu pengukuran yang sesuai.'],
  adolescent_health: ['16', 'Catat pelayanan remaja luar gedung mulai dari skrining sampai tindak lanjut.', 'Encounter QuestionnaireResponse Observation Condition ServiceRequest', 'Gunakan lokasi pelayanan yang sesuai.'],
  covid_immunization: ['18', 'Hubungkan skrining dan pencatatan imunisasi COVID-19.', 'Encounter QuestionnaireResponse Immunization Observation', 'Bedakan skrining dari pemberian aktual.'],
  cancer_registry: ['20', 'Hubungkan episode registrasi kanker dengan hasil penunjang dan resume.', 'EpisodeOfCare Encounter ServiceRequest DiagnosticReport Condition ClinicalImpression Composition', 'Pertahankan hubungan antar kunjungan dalam episode yang sama.'],
  cardiac_registry: ['21', 'Susun data registrasi jantung dari pemeriksaan sampai rencana perawatan.', 'EpisodeOfCare Encounter Observation Condition Procedure CarePlan Composition', 'Jangan menyamakan episode penyakit dan satu kunjungan.'],
  stroke_registry: ['22', 'Rekam kunjungan, pemeriksaan, dan tindakan pada episode stroke.', 'EpisodeOfCare Encounter Observation DiagnosticReport Condition Procedure Composition', 'Bedakan kunjungan terkait dari episode baru.'],
  uronephrology_registry: ['23', 'Tautkan episode uronefrologi dengan laporan penunjang dan tindak lanjut.', 'EpisodeOfCare Encounter Observation DiagnosticReport Condition CarePlan Composition', 'Jaga konsistensi waktu antar pemeriksaan.'],
  dental: ['24', 'Hubungkan odontogram dan temuan gigi dengan diagnosis serta tindakan.', 'Encounter QuestionnaireResponse Observation Condition Procedure', 'Pertahankan lokasi gigi pada temuan terkait.'],
  private_insurance: ['25', 'Contoh pertukaran data penjamin dan fasyankes untuk eligibilitas, biaya, klaim dan pembayaran.', 'Coverage CoverageEligibilityRequest CoverageEligibilityResponse Account ChargeItem ChargeItemResponse BillingStatus Invoice Claim ClaimResponse PaymentReconciliation PaymentNotice', 'Pisahkan peran pengirim klaim dan pemberi keputusan.'],
  bpjs_claims: ['26', 'Hubungkan penjamin dan akun dengan dokumentasi layanan dan faktur BPJS-K.', 'Coverage CoverageEligibilityResponse Account Encounter Condition ChargeItem Composition Invoice', 'Jangan mengasumsikan modul ini menggunakan semua operasi klaim swasta.'],
  patient_referral: ['30', 'Cari peran tujuan dan tautkan permintaan rujukan dengan tugas penerimaan.', 'Encounter GET:PractitionerRole ServiceRequest Task GET:Task', 'Status tugas penerima perlu dilacak terpisah dari Encounter pengirim.'],
  eye_registry: ['31', 'Rekam pemeriksaan mata dan resep lensa pada episode registrasi mata.', 'EpisodeOfCare Encounter Observation Condition VisionPrescription Composition', 'Periksa sisi mata untuk tiap spesifikasi lensa.'],
  ear_registry: ['32', 'Susun riwayat dan penilaian pendengaran sampai rencana perawatan.', 'EpisodeOfCare Encounter FamilyMemberHistory Observation Condition Goal CarePlan Composition', 'Jaga informasi lateralitas telinga.'],
  hiv: ['36', 'Hubungkan episode HIV dengan hasil pemeriksaan dan pencatatan kondisi.', 'EpisodeOfCare Encounter QuestionnaireResponse ServiceRequest Specimen Observation DiagnosticReport Condition', 'Batasi akses ke data pasien sesuai kewenangan.'],
  geriatrics: ['42', 'Catat skrining geriatri, risiko, dan tujuan perawatan.', 'Encounter QuestionnaireResponse Observation RiskAssessment Goal CarePlan Composition', 'Bedakan skor alat skrining dan kesimpulan asesmen.'],
  smoking_cessation: ['43', 'Rekam wawancara dan sasaran program berhenti merokok.', 'Encounter QuestionnaireResponse Observation Goal CarePlan', 'Perbarui sasaran yang sudah tersimpan saat tindak lanjut.'],
  rabies: ['46', 'Dokumentasikan riwayat pajanan dan layanan yang diberikan untuk GHPR.', 'Encounter QuestionnaireResponse Observation Condition Procedure Immunization', 'Kirim hanya tindakan yang benar-benar tercatat.'],
  anthrax: ['47', 'Tautkan skrining dan hasil laboratorium pada layanan antraks.', 'Encounter QuestionnaireResponse ServiceRequest Specimen Observation DiagnosticReport Condition', 'Bedakan permintaan tes dengan hasil yang telah diverifikasi.'],
  death_certificate: ['48', 'Hubungkan pencatatan kematian dan penyebab dengan sertifikat medis.', 'Encounter Observation Condition Composition', 'Jaga urutan penyebab sesuai dokumen sumber.'],
  birth_registration: ['49', 'Hubungkan bayi, keluarga, lampiran kelahiran, dan status tugas akta lahir.', 'Patient RelatedPerson EpisodeOfCare Encounter Observation DocumentReference Task GET:Task', 'Simpan nomor transaksi kelahiran terpisah dari ID Task.'],
  electronic_signature: ['51', 'Hubungkan persetujuan, dokumen, tugas tanda tangan dan bukti asal data.', 'Consent DocumentReference Task Provenance', 'Pastikan target Provenance merujuk versi dokumen yang ditandatangani.'],
  blood_services: ['52', 'Catat hasil layanan donor dan distribusi produk darah.', 'Encounter ServiceRequest Specimen Observation DiagnosticReport BiologicallyDerivedProduct SupplyRequest SupplyDelivery', 'Nomor kantong dan ID resource memiliki fungsi berbeda.'],
  medical_checkup: ['53', 'Rangkum riwayat dan pemeriksaan MCU dalam resume.', 'Encounter FamilyMemberHistory Observation DiagnosticReport Composition', 'Bedakan hasil per pemeriksaan dan kesimpulan MCU.'],
  master_data: ['Master Data API - APIGEE (v2.0) (PUBLIC)', 'Cari wilayah administratif secara bertingkat dan cek katalog produk.', 'GET:/masterdata/v2/provinces GET:/masterdata/v2/cities GET:/masterdata/v2/districts GET:/masterdata/v2/sub-districts GET:/products/all', 'Periksa versi API saat memetakan kode wilayah.'],
  kptl: ['Master Data API - KPTL', 'Pencarian kode tindakan dan modifier di KPTL.', '/base_code /modifier /modifier_value /base_code_combination', 'Gunakan base URL KPTL dari environment terkait.'],
  dicom_router: ['Additional: Set-up DICOM Router', 'Temukan distribusi dan installer DICOM Router.', 'GET:/dicom-router GET:/dicom-router-installer', 'Pisahkan konfigurasi router lokal dari endpoint publik.'],
  rme_exchange: ['SATUSEHAT RME', 'Lihat contoh pertukaran dokumen RME di staging.', '/ssrme/v2/ntl/chl /ssrme/v2/ntl/shl', 'Periksa environment staging sebelum memakai contoh.'],
} satisfies Record<string, Flow>;

function workflowStep(key: string, token: string, index: number): WorkflowStep {
  const [method, name] = token.includes(':') ? token.split(':') : ['POST', token];
  const operation = OPERATIONS.find(op => op.collections.includes(key) && op.method === method &&
    (op.resourceType ?? op.path) === name && !op.path.includes('{id}'));
  if (!operation) throw Error(`Unknown collection step ${key} ${token}`);
  const spec = SATUSEHAT_RESOURCES[name!];
  const label = spec?.indonesianName ?? operation.service;
  return {
    stepNumber: index + 1, stage: (method === 'GET' ? 'Cari ' : 'Kirim ') + label,
    simrsTrigger: label, fhirResource: operation.resourceType ?? operation.service, method: operation.method,
    endpointPath: (operation.resourceType ? '/fhir-r4/v1' : operation.service === 'kfa-v2' ? '/kfa-v2' : '') + operation.path,
    requiredReferences: method === 'GET' ? [] : spec?.mandatoryFields.filter(f => f.type.startsWith('Reference')).map(f => f.path) ?? [],
    terminologyUsed: [],
    keyRules: spec?.commonPitfalls ?? ['Periksa parameter dan environment dari koleksi terkait.'],
  };
}

export function collectionWorkflows(): SatusehatWorkflowSpec[] {
  return Object.entries(ADDITIONAL_FLOWS).map(([id, [key, summary, sequence, pitfall]]) => {
    const collection = collectionSource(key);
    const resources = COLLECTIONS[key]!.resources;
    return {
      id: id as WorkflowId, collection, resources, title: collection.name, summary,
      playbookGroup: !resources.length ? 'Platform' : ['25', '26'].includes(key) ? 'Pembiayaan' : key === '00' ? 'Foundation' : 'KIA & Program Nasional',
      usesEpisodeOfCare: resources.includes('EpisodeOfCare'),
      prerequisites: ['Pilih environment dan akses yang sesuai dengan modul.'],
      steps: sequence.split(' ').map((token, i) => workflowStep(key, token, i)), commonPitfalls: [pitfall],
    };
  });
}

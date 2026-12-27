import { collectionSource, OPERATIONS } from './sources.js';
import { SATUSEHAT_RESOURCES } from './resources.js';
import type { EndpointCategory, SatusehatEndpointSpec } from '../types/satusehat.js';

const curated: readonly SatusehatEndpointSpec[] = [
  // AUTH
  {
    id: 'oauth2-accesstoken',
    category: 'auth',
    name: 'Generate OAuth2 Access Token',
    method: 'POST',
    service: 'oauth2',
    path: '/accesstoken?grant_type=client_credentials',
    summary: 'Meminta Bearer access_token memakai client_id & client_secret dari Portal SATUSEHAT.',
    requiredHeaders: ['Content-Type: application/x-www-form-urlencoded'],
    notes: 'Body form-urlencoded: client_id=...&client_secret=... Token aktif ~1 jam (expires_in ~3599s). Wajib di-cache (Redis/memory) dengan margin refresh 5 menit.',
  },

  // MASTER DATA & IDENTITY
  {
    id: 'patient-search-nik',
    category: 'master',
    name: 'Search Patient by NIK',
    method: 'GET',
    service: 'fhir-r4',
    path: '/Patient',
    queryParams: ['identifier=https://fhir.kemkes.go.id/id/nik|{nik}'],
    summary: 'Mengambil IHS Number pasien berdasarkan NIK 16 digit (Dukcapil).',
    requiredHeaders: ['Authorization: Bearer <token>'],
    dependsOn: ['oauth2-accesstoken'],
  },
  {
    id: 'patient-search-nik-ibu',
    category: 'master',
    name: 'Search Newborn Patient by NIK Ibu',
    method: 'GET',
    service: 'fhir-r4',
    path: '/Patient',
    queryParams: ['identifier=https://fhir.kemkes.go.id/id/nik-ibu|{nikIbu}'],
    summary: 'Mencari IHS Number bayi baru lahir yang terdaftar dengan NIK Ibu.',
    requiredHeaders: ['Authorization: Bearer <token>'],
    dependsOn: ['oauth2-accesstoken'],
  },
  {
    id: 'patient-create-newborn',
    category: 'master',
    name: 'Create Patient (NIK / NIK Ibu untuk BBL)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/Patient',
    summary: 'Registrasi berdasarkan NIK pasien atau NIK ibu (nik-ibu) untuk bayi baru lahir sesuai alur.',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['oauth2-accesstoken'],
    notes: 'Sertakan birthDate, gender, dan multipleBirthInteger bila kembar.',
  },
  {
    id: 'practitioner-search-nik',
    category: 'master',
    name: 'Search Practitioner by NIK',
    method: 'GET',
    service: 'fhir-r4',
    path: '/Practitioner',
    queryParams: ['identifier=https://fhir.kemkes.go.id/id/nik|{nik}'],
    summary: 'Mengambil IHS Number tenaga kesehatan (dokter, perawat, bidan, apoteker, radiografer, analis lab).',
    requiredHeaders: ['Authorization: Bearer <token>'],
    dependsOn: ['oauth2-accesstoken'],
  },
  {
    id: 'relatedperson-create',
    category: 'master',
    name: 'Create RelatedPerson (Orang Tua / Wali / Keluarga)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/RelatedPerson',
    summary: 'Mencatat hubungan wali/ibu/ayah/kontak darurat pasien (khususnya anak/BBL dan KIA).',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['patient-search-nik'],
  },
  {
    id: 'organization-create',
    category: 'master',
    name: 'Create Sub-Organization (Instalasi / Unit / Poli / Bangsal)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/Organization',
    summary: 'Mendaftarkan struktur unit fasyankes di bawah Root Organization ID Kemenkes.',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['oauth2-accesstoken'],
  },
  {
    id: 'organization-search',
    category: 'master',
    name: 'Search Sub-Organization by Parent',
    method: 'GET',
    service: 'fhir-r4',
    path: '/Organization',
    queryParams: ['partof={orgId}'],
    summary: 'Mengambil daftar sub-organisasi yang sudah terdaftar di bawah organisasi induk.',
    requiredHeaders: ['Authorization: Bearer <token>'],
    dependsOn: ['oauth2-accesstoken'],
  },
  {
    id: 'location-create',
    category: 'master',
    name: 'Create Location (Ruang Poli / IGD / Kamar / Bed / VK / OK)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/Location',
    summary: 'Mendaftarkan lokasi fisik pelayanan (poliklinik, IGD, bangsal, kamar, bed, lab, radiologi, farmasi).',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['organization-create'],
  },
  {
    id: 'location-search',
    category: 'master',
    name: 'Search Location by Organization',
    method: 'GET',
    service: 'fhir-r4',
    path: '/Location',
    queryParams: ['organization={orgId}'],
    summary: 'Mencari Location ID yang sudah terdaftar di SATUSEHAT.',
    requiredHeaders: ['Authorization: Bearer <token>'],
    dependsOn: ['oauth2-accesstoken'],
  },

  // CONSENT & KYC
  {
    id: 'consent-get',
    category: 'consent',
    name: 'Get Patient Consent (OPTIN / OPTOUT)',
    method: 'GET',
    service: 'consent',
    path: '/Consent',
    queryParams: ['patient_id={patientIhsId}'],
    summary: 'Memeriksa status persetujuan (General Consent / OPTIN) pasien untuk berbagi data RME.',
    requiredHeaders: ['Authorization: Bearer <token>'],
    dependsOn: ['patient-search-nik'],
  },
  {
    id: 'consent-update',
    category: 'consent',
    name: 'Update Patient Consent (OPTIN / OPTOUT)',
    method: 'POST',
    service: 'consent',
    path: '/Consent',
    summary: 'Mengirimkan persetujuan akses data pasien (OPTIN/OPTOUT) sesuai General Consent.',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['patient-search-nik'],
  },
  {
    id: 'kyc-generate-url',
    category: 'kyc',
    name: 'Generate KYC Verification URL',
    method: 'POST',
    service: 'kyc',
    path: '/generate-url',
    summary: 'Membuat tautan verifikasi identitas (KYC) pasien untuk SATUSEHAT Mobile.',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['oauth2-accesstoken'],
  },

  // CLINICAL ENCOUNTER & EPISODE
  {
    id: 'episodeofcare-create',
    category: 'clinical',
    name: 'Create EpisodeOfCare (Program ANC / PNC / TBC / Kronis)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/EpisodeOfCare',
    summary: 'Mengelompokkan rangkaian kunjungan berkesinambungan (kehamilan ANC K1–K6, nifas PNC, pengobatan TBC 6–8 bulan).',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['patient-search-nik', 'organization-create'],
  },
  {
    id: 'episodeofcare-update',
    category: 'clinical',
    name: 'Update EpisodeOfCare (Selesai / Outcome)',
    method: 'PUT',
    service: 'fhir-r4',
    path: '/EpisodeOfCare/{id}',
    summary: 'Menutup EpisodeOfCare (status=finished, period.end, diagnosis akhir / outcome program).',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['episodeofcare-create'],
  },
  {
    id: 'encounter-create',
    category: 'clinical',
    name: 'Create Encounter (Rajal / IGD / Ranap)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/Encounter',
    summary: 'Membuat kunjungan baru (class: AMB, EMER, IMP) sebagai anchor semua resource klinis.',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['patient-search-nik', 'practitioner-search-nik', 'location-create'],
  },
  {
    id: 'encounter-update',
    category: 'clinical',
    name: 'Update Encounter (In-Progress / Finished / Discharge)',
    method: 'PUT',
    service: 'fhir-r4',
    path: '/Encounter/{id}',
    summary: 'Memperbarui status kunjungan (statusHistory, diagnosis[], hospitalization.dischargeDisposition, period.end).',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['encounter-create', 'condition-create'],
  },
  {
    id: 'condition-create',
    category: 'clinical',
    name: 'Create Condition (Diagnosis ICD-10 / Keluhan SNOMED)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/Condition',
    summary: 'Mengirimkan keluhan utama, riwayat penyakit, atau diagnosis masuk/kerja/pulang (ICD-10).',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['encounter-create'],
  },
  {
    id: 'observation-create',
    category: 'clinical',
    name: 'Create Observation (TTV / Fisik / Obstetri / Antropometri / Lab)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/Observation',
    summary: 'Mengirimkan hasil ukur klinis berkode LOINC (TTV, GCS, nyeri, GPA/DJJ/TFU, APGAR, BB/PB/stunting, hasil lab).',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['encounter-create'],
  },
  {
    id: 'procedure-create',
    category: 'clinical',
    name: 'Create Procedure (Tindakan Medis / Bedah / Persalinan)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/Procedure',
    summary: 'Mengirimkan tindakan medis, bedah, persalinan, atau keperawatan menggunakan kode ICD-9-CM.',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['encounter-create'],
  },
  {
    id: 'allergy-create',
    category: 'clinical',
    name: 'Create AllergyIntolerance (Riwayat Alergi)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/AllergyIntolerance',
    summary: 'Mengirimkan riwayat alergi obat, makanan, atau lingkungan (SNOMED-CT / KFA).',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['encounter-create'],
  },
  {
    id: 'clinical-impression-create',
    category: 'clinical',
    name: 'Create ClinicalImpression (Asesmen / Prognosis / CPPT)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/ClinicalImpression',
    summary: 'Mengirimkan ringkasan asesmen klinis, prognosis, atau evaluasi perkembangan pasien (CPPT).',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['encounter-create', 'condition-create'],
  },
  {
    id: 'careplan-create',
    category: 'clinical',
    name: 'Create CarePlan (Rencana Terapi / Kontrol / Intervensi Gizi)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/CarePlan',
    summary: 'Mengirimkan rencana terapi, rencana pemulangan, jadwal kontrol, atau rencana intervensi gizi/stunting.',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['encounter-create'],
  },
  {
    id: 'nutritionorder-create',
    category: 'clinical',
    name: 'Create NutritionOrder (Order Diet & Terapi Gizi)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/NutritionOrder',
    summary: 'Mengirimkan instruksi diet rawat inap, formula enteral/bayi, atau PMT gizi/stunting.',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['encounter-create'],
  },
  {
    id: 'questionnaire-response-create',
    category: 'clinical',
    name: 'Create QuestionnaireResponse (Skrining & Pengkajian Terstruktur)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/QuestionnaireResponse',
    summary: 'Mengirimkan hasil skrining terstruktur (risiko jatuh, gizi, skrining TB, pengkajian KIA/ANC).',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['encounter-create'],
  },
  {
    id: 'composition-create',
    category: 'clinical',
    name: 'Create Composition (Resume Medis / Discharge Summary / Edukasi)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/Composition',
    summary: 'Mengirimkan dokumen klinis terstruktur seperti Resume Medis Rawat Inap (LOINC 18842-5).',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['encounter-create', 'condition-create'],
  },

  // DIAGNOSTIC / LABORATORY
  {
    id: 'servicerequest-create',
    category: 'diagnostic',
    name: 'Create ServiceRequest (Order Lab / Radiologi / Rujukan)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/ServiceRequest',
    summary: 'Mengirimkan order pemeriksaan lab/radiologi (LOINC) atau surat rujukan antar faskes.',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['encounter-create'],
  },
  {
    id: 'specimen-create',
    category: 'diagnostic',
    name: 'Create Specimen (Sampel Laboratorium)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/Specimen',
    summary: 'Mencatat pengambilan & penerimaan spesimen (darah, urin, dahak/sputum TB, swab — SNOMED-CT).',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['servicerequest-create'],
  },
  {
    id: 'diagnosticreport-create',
    category: 'diagnostic',
    name: 'Create DiagnosticReport (Laporan Final Lab / Radiologi)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/DiagnosticReport',
    summary: 'Mengirimkan hasil final lab/radiologi yang menautkan basedOn, specimen/imagingStudy, dan result[].',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['servicerequest-create', 'observation-create'],
  },

  // RADIOLOGY
  {
    id: 'imagingstudy-create',
    category: 'radiology',
    name: 'Create ImagingStudy (Pencitraan Radiologi / USG / CT / MRI)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/ImagingStudy',
    summary: 'Mencatat metadata studi DICOM (StudyInstanceUID, modality US/CR/CT/MR, series) dari PACS/modalitas radiologi.',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['servicerequest-create'],
    notes: 'Di SATUSEHAT produksi, ImagingStudy sering terbentuk otomatis via DICOM Router Kemenkes atau dikirim manual sesuai konfigurasi PACS faskes.',
  },

  // IMMUNIZATION
  {
    id: 'immunization-create',
    category: 'immunization',
    name: 'Create Immunization (Pemberian Vaksin Anak / Dewasa / ASIK)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/Immunization',
    summary: 'Mencatat pemberian imunisasi/vaksinasi (BCG, Polio, DPT-HB-Hib, MR, Hepatitis B, TT ibu hamil, dll) berkode KFA/CVX.',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['encounter-create'],
  },

  // PHARMACY & KFA
  {
    id: 'medication-create',
    category: 'pharmacy',
    name: 'Create Medication (Definisi Obat Non-Racikan / Racikan KFA)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/Medication',
    summary: 'Mendaftarkan definisi obat dengan kode KFA + medicationType (NC non-compound / SD compound).',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['oauth2-accesstoken'],
  },
  {
    id: 'medicationrequest-create',
    category: 'pharmacy',
    name: 'Create MedicationRequest (E-Resep Dokter)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/MedicationRequest',
    summary: 'Mengirimkan instruksi resep obat, dosis, rute, aturan pakai, dan jumlah.',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['encounter-create', 'medication-create'],
  },
  {
    id: 'medicationdispense-create',
    category: 'pharmacy',
    name: 'Create MedicationDispense (Penyerahan Obat Farmasi)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/MedicationDispense',
    summary: 'Mengirimkan bukti penyerahan obat oleh apoteker/TTK (wajib pakai context.reference, bukan encounter).',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['medicationrequest-create', 'medication-create'],
  },
  {
    id: 'medicationadministration-create',
    category: 'pharmacy',
    name: 'Create MedicationAdministration (Pemberian Obat Bangsal / IGD)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/MedicationAdministration',
    summary: 'Mencatat eksekusi aktual pemberian obat (injeksi, infus, oral) oleh perawat/bidan di bangsal rawat inap atau IGD.',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['medicationrequest-create'],
  },
  {
    id: 'medicationstatement-create',
    category: 'pharmacy',
    name: 'Create MedicationStatement (Rekonsiliasi / Riwayat Obat Rumah)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/MedicationStatement',
    summary: 'Mengirimkan daftar obat yang sedang/pernah dikonsumsi pasien sebelum admisi (Rekonsiliasi Obat).',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['encounter-create'],
  },
  {
    id: 'kfa-products-search',
    category: 'kfa',
    name: 'Search KFA v2 Products',
    method: 'GET',
    service: 'kfa-v2',
    path: '/products/all',
    queryParams: ['page={page}', 'size={size}', 'product_type=farmasi|alkes', 'keyword={query}'],
    summary: 'Mencari produk farmasi atau alat kesehatan dari Kamus Farmasi & Alkes (KFA) v2.',
    requiredHeaders: ['Authorization: Bearer <token>'],
    dependsOn: ['oauth2-accesstoken'],
  },
  {
    id: 'kfa-product-detail',
    category: 'kfa',
    name: 'Get KFA v2 Product Detail by Code',
    method: 'GET',
    service: 'kfa-v2',
    path: '/products',
    queryParams: ['identifier=kfa', 'code={kfaCode}'],
    summary: 'Mengambil detail lengkap satu kode KFA (zat aktif, kekuatan, bentuk sediaan, NIE, POA/POV).',
    requiredHeaders: ['Authorization: Bearer <token>'],
    dependsOn: ['oauth2-accesstoken'],
  },

  // BUNDLE TRANSACTION
  {
    id: 'bundle-transaction',
    category: 'clinical',
    name: 'Submit FHIR Bundle (Transaction)',
    method: 'POST',
    service: 'fhir-r4',
    path: '/',
    summary: 'Mengirim banyak resource sekaligus secara atomik (type: transaction) menggunakan fullUrl urn:uuid.',
    requiredHeaders: ['Authorization: Bearer <token>', 'Content-Type: application/json'],
    dependsOn: ['oauth2-accesstoken'],
  },
];

function categoryFor(op: typeof OPERATIONS[number]): EndpointCategory {
  if (!op.resourceType) return op.service === 'kfa-v2' || op.path.includes('kfa') ? 'kfa' : 'platform';
  const known = curated.find(e => e.service === op.service && e.path === '/' + op.resourceType);
  if (known) return known.category;
  switch (SATUSEHAT_RESOURCES[op.resourceType]?.category) {
    case 'Billing & Claims': return 'billing';
    case 'Devices & Supply': return 'logistics';
    case 'Program & Document': return 'documents';
    case 'Master & Identity': return 'master';
    case 'Diagnostic & Imaging': return 'diagnostic';
    default: return 'clinical';
  }
}

function buildCatalog(collection?: string): SatusehatEndpointSpec[] {
  const catalog = curated.map(endpoint => ({ ...endpoint }));
  for (const op of OPERATIONS) {
    const { method, path, service, collections, resourceType } = op;
    if (collection && !collections.includes(collection)) continue;
    const overrides: Record<string, string[]> | undefined =
      'paramsByCollection' in op ? op.paramsByCollection : undefined;
    const params = collection ? overrides?.[collection] ?? op.params : op.params;
    const source = collectionSource(collection || collections[0]!);
    const observed = {
      collections: collection ? [collection] : collections, observedQueryKeys: params, sourceUrl: source.url,
    };
    const matching = catalog.filter(e => e.method === method && e.service === service &&
      e.path.split('?')[0] === path && (!collection || !e.queryParams ||
        e.queryParams.every(param => params.includes(param.split('=')[0]!))));
    if (matching.length) {
      for (const endpoint of matching) Object.assign(endpoint, observed);
      continue;
    }
    const resource = resourceType && SATUSEHAT_RESOURCES[resourceType];
    const headers = resource ? ['Authorization: Bearer <token>'] : [];
    if (resource && method !== 'GET') headers.push('Content-Type: ' + (method === 'PATCH' ? 'application/json-patch+json' : 'application/json'));
    catalog.push({
      id: [service, method, path].join('-').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, ''),
      name: method + ' ' + path, service, category: categoryFor(op), method, path,
      summary: resource ? resource.purpose : 'Operasi dari koleksi ' + source.name,
      requiredHeaders: headers,
      queryParams: params.filter(p => !['Organizatio', 'perfomer'].includes(p)).map(p => p + '={' + p + '}'),
      notes: 'Operasi teramati di Postman. Periksa parameter, header dan hak akses sesuai modul.',
      ...observed,
    });
  }
  return collection ? catalog.filter(ep => ep.collections) : catalog;
}
export const SATUSEHAT_ENDPOINTS: readonly SatusehatEndpointSpec[] = buildCatalog();

export function filterEndpoints(params: {
  collection?: string;
  method?: SatusehatEndpointSpec['method'];
  category?: EndpointCategory;
  search?: string;
}): SatusehatEndpointSpec[] {
  const needle = params.search?.trim().toLowerCase();

  const endpoints = params.collection ? buildCatalog(params.collection) : SATUSEHAT_ENDPOINTS;
  return endpoints.filter((ep) => {
    if (params.method && ep.method !== params.method) return false;
    if (params.category && ep.category !== params.category) {
      return false;
    }
    if (!needle) {
      return true;
    }
    const haystack = [ep.id, ep.name, ep.path, ep.summary, ep.service, ep.notes ?? '', ...(ep.queryParams ?? []), ...(ep.observedQueryKeys ?? [])].join(' ').toLowerCase();
    return haystack.includes(needle);
  });
}

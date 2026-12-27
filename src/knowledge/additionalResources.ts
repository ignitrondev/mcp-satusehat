import type { ResourceFieldRule, SatusehatResourceSpec } from '../types/satusehat.js';

type Category = SatusehatResourceSpec['category'];
type Rule = [path: string, type: string, description: string, target?: string];
const clinical = 'Core Clinical';
const documents = 'Program & Document';
const supplies = 'Devices & Supply';
const billing = 'Billing & Claims';
const timestamp = '2026-01-15T04:00:00+00:00';
const date = '2026-01-15';
const ref = (type: string) => ({ reference: type + '/demo-1' });
const patient = ref('Patient');
const encounter = ref('Encounter');
const practitioner = ref('Practitioner');
const organization = ref('Organization');
const coverage = ref('Coverage');
const money = { value: 10000, currency: 'IDR' };
const quantity = { value: 1, unit: 'unit' };
const identifier = [{ system: 'https://example.org/ids', value: 'demo-1' }];
const cc = (text: string) => ({ text });
const concept = (system: string, code: string) => ({ coding: [{ system, code }] });
const hl7 = (system: string, code: string) => concept('http://terminology.hl7.org/CodeSystem/' + system, code);
const status: Rule = ['status', 'code', 'Status sesuai tahap proses.'];
const created: Rule = ['created', 'dateTime', 'Waktu pembuatan.'];
const intent: Rule = ['intent', 'code', 'Maksud permintaan.'];
const id: Rule = ['identifier[]', 'Identifier', 'Sistem dan nilai pengenal penerbit.'];
const amount: Rule = ['amount', 'Money', 'Nilai dan mata uang.'];
const reference = (path: string, target?: string): Rule =>
  [path + '.reference', 'Reference', 'Referensi ' + (target ?? 'resource terkait') + '.', target];
const subject = reference('subject', 'Patient');
const person = reference('patient', 'Patient');
const visit = reference('encounter', 'Encounter');
const insurer = reference('insurer', 'Organization');
const purpose: Rule = ['purpose[]', 'code', 'Tujuan pemeriksaan eligibilitas.'];
const outcome: Rule = ['outcome', 'code', 'Hasil pemrosesan permintaan.'];
const claimType = hl7('claim-type', 'institutional');
const claimFields: Rule[] = [status, ['type.coding[]', 'Coding', 'Jenis klaim.'], ['use', 'code', 'Tujuan klaim.'], person, created];
const resource = (
  resourceType: string, indonesianName: string, category: Category, purpose: string,
  rules: Rule[], payload: Record<string, unknown>, pitfall: string,
): SatusehatResourceSpec => {
  const mandatoryFields: ResourceFieldRule[] = rules.map(([path, type, description, target]) =>
    ({ path, type, description, target, required: true }));
  return {
    resourceType, indonesianName, category, purpose, mandatoryFields, commonPitfalls: [pitfall],
    examplePayload: { resourceType, ...payload },
    satusehatIdentifiers: (payload.identifier as { system: string }[] | undefined)
      ?.map(item => item.system).filter(system => !system.includes('example.org')) ?? [], endpoint: '', allowedMethods: [],
  };
};

// Local structural checks. Kemenkes markers and module-specific requirements are tracked separately.
export const ADDITIONAL_RESOURCES = [
  resource('FamilyMemberHistory', 'Riwayat penyakit keluarga', clinical,
    'Catat hubungan anggota keluarga dengan pasien dan kondisi yang dilaporkan.',
    [status, person, ['relationship', 'CodeableConcept', 'Hubungan keluarga.']],
    { status: 'completed', patient, relationship: hl7('v3-RoleCode', 'FAMMEMB'),
      condition: [{ code: concept('http://hl7.org/fhir/sid/icd-10', 'C47.0') }] },
    'Jangan mencatat diagnosis keluarga sebagai Condition pasien.'),
  resource('Goal', 'Tujuan perawatan', clinical, 'Tetapkan sasaran yang dapat dirujuk dalam CarePlan.',
    [['lifecycleStatus', 'code', 'Tahap sasaran.'], ['description', 'CodeableConcept', 'Sasaran perawatan.'], subject],
    { lifecycleStatus: 'active', description: cc('Kontrol sesuai jadwal'), subject: patient, startDate: date },
    'Gunakan lifecycleStatus, terpisah dari achievementStatus.'),
  resource('RiskAssessment', 'Penilaian risiko', clinical, 'Hubungkan hasil penilaian risiko dengan pasien dan kunjungan.',
    [status, subject], { status: 'final', subject: patient, encounter, occurrenceDateTime: timestamp,
      prediction: [{ outcome: cc('Risiko jatuh'), qualitativeRisk: cc('Rendah') }] },
    'Jangan mengubah kategori kualitatif menjadi probabilitas tanpa dasar.'),
  resource('DocumentReference', 'Referensi dokumen', documents, 'Daftarkan metadata dan lokasi lampiran medis.',
    [id, status, ['content[].attachment', 'Attachment', 'Lampiran atau URL dokumen.']],
    { identifier, status: 'current', subject: patient, author: [practitioner],
      content: [{ attachment: { contentType: 'application/pdf', url: 'https://example.org/demo.pdf' } }] },
    'Pastikan akses dokumen dibatasi. Jangan memasukkan token ke URL.'),
  resource('Task', 'Tugas pelayanan', documents, 'Lacak pelaksana dan status tugas rujukan atau administrasi.',
    [status, intent, visit], { status: 'requested', intent: 'order', encounter, for: patient, owner: organization,
      code: cc('Pemeriksaan dokumen'), authoredOn: timestamp },
    'Ikuti profil modul untuk Task.input dan Task.output, terutama pada rujukan dan akta lahir.'),
  resource('PractitionerRole', 'Peran tenaga kesehatan', 'Master & Identity',
    'Cari hubungan praktisi dengan organisasi pelayanan.', [reference('practitioner', 'Practitioner'), reference('organization', 'Organization')],
    { active: true, practitioner, organization }, 'Bedakan ID peran dari ID Practitioner.'),
  resource('Consent', 'Persetujuan tindakan', documents, 'Rekam lingkup dan kategori persetujuan pada alur TTE.',
    [status, ['scope', 'CodeableConcept', 'Lingkup persetujuan.'], ['category[]', 'CodeableConcept', 'Kategori dokumen.'], person],
    { status: 'active', scope: hl7('consentscope', 'treatment'), category: [cc('Persetujuan tindakan')], patient, dateTime: timestamp },
    'Endpoint General Consent /consent/v1 terpisah dari Consent pada alur TTE.'),
  resource('Provenance', 'Riwayat asal data', documents, 'Hubungkan dokumen dengan pihak yang merekam atau menandatangani.',
    [reference('target[]'), ['recorded', 'dateTime', 'Waktu perekaman.'], reference('agent[].who')],
    { target: [ref('DocumentReference')], recorded: timestamp, agent: [{ who: practitioner }] },
    'Pencatatan agent tidak membuktikan tanda tangan sudah diverifikasi.'),
  resource('Device', 'Alat kesehatan', supplies, 'Identifikasi jenis dan nama alat yang dipakai.',
    [['deviceName[].name', 'string', 'Nama alat.'], ['deviceName[].type', 'code', 'Jenis nama.'], ['type', 'CodeableConcept', 'Jenis alat.']],
    { status: 'active', deviceName: [{ name: 'Alat contoh', type: 'user-friendly-name' }], type: cc('Alat pemantauan') },
    'Bedakan identitas unit alat, tipe alat dan kode produk.'),
  resource('DeviceRequest', 'Permintaan alat kesehatan', supplies, 'Catat alat yang diminta untuk kunjungan pasien.',
    [intent, ['code[x]', 'choice', 'Pilih codeReference atau codeCodeableConcept.'], subject, visit],
    { status: 'active', intent: 'order', subject: patient, encounter, codeReference: ref('Device') },
    'Permintaan alat belum membuktikan alat diserahkan.'),
  resource('DeviceDispense', 'Penyerahan alat kesehatan', supplies, 'Tautkan alat yang diserahkan ke permintaan awal.',
    [reference('basedOn[]', 'DeviceRequest'), status, reference('device', 'Device'), subject],
    { basedOn: [ref('DeviceRequest')], status: 'completed', device: ref('Device'), subject: patient, whenHandedOver: timestamp },
    'Ikuti pemetaan DeviceDispense SATUSEHAT untuk device dan basedOn.'),
  resource('DeviceUseStatement', 'Riwayat penggunaan alat', supplies, 'Laporkan penggunaan alat yang aktual.',
    [status, subject, reference('device', 'Device')],
    { status: 'active', subject: patient, device: ref('Device'), recordedOn: timestamp },
    'Pisahkan penggunaan aktual dari order dan penyerahan.'),
  resource('SupplyRequest', 'Permintaan persediaan', supplies, 'Nyatakan barang dan jumlah yang diminta.',
    [['item[x]', 'choice', 'Pilih itemReference atau itemCodeableConcept.'], ['quantity', 'Quantity', 'Jumlah persediaan.']],
    { status: 'active', itemCodeableConcept: cc('Persediaan contoh'), quantity, requester: organization },
    'Hanya satu bentuk item[x] yang boleh diisi.'),
  resource('SupplyDelivery', 'Penyerahan persediaan', supplies, 'Tautkan distribusi persediaan ke permintaan.',
    [reference('basedOn[]', 'SupplyRequest')], { basedOn: [ref('SupplyRequest')], status: 'completed',
      suppliedItem: { quantity, itemCodeableConcept: cc('Persediaan contoh') }, occurrenceDateTime: timestamp },
    'Bedakan jumlah yang diminta dari jumlah yang diterima.'),
  resource('BiologicallyDerivedProduct', 'Produk biologis', supplies, 'Lacak identitas dan asal produk darah di modul UPD.',
    [id, status, ['productCategory', 'code', 'Kategori produk.'], ['productCode', 'CodeableConcept', 'Produk.'],
      reference('collection.source', 'Patient'), ['collection.collectedDateTime', 'dateTime', 'Waktu pengambilan.'],
      ['processing[].timeDateTime', 'dateTime', 'Waktu pengolahan.']],
    { identifier: [{ system: 'http://sys-ids.kemkes.go.id/biologicallyderivedproduct/blood-bag-number', value: 'demo-1' }],
      status: 'available', productCategory: 'fluid', productCode: cc('Produk darah contoh'),
      collection: { source: patient, collectedDateTime: timestamp }, processing: [{ timeDateTime: timestamp }] },
    'Jaga keterlacakan nomor kantong dan satuan kuantitas sesuai profil UPD.'),
  resource('Account', 'Akun biaya pasien', billing, 'Kelompokkan biaya layanan berdasarkan akun dan penjamin.',
    [status], { status: 'active', subject: [patient], coverage: [{ coverage }], guarantor: [{ party: organization }] },
    'Gunakan akun biaya yang sesuai episode penagihan.'),
  resource('BillingStatus', 'Status tagihan', billing, 'Sampaikan status tagihan ke penjamin dengan JSON khusus SATUSEHAT.',
    [status, subject, insurer], { status: 'active', subject: patient, insurer: organization, recipient: ref('Organization') },
    'Ikuti kontrak modul klaim untuk kode dan struktur non-FHIR.'),
  resource('ChargeItem', 'Item biaya', billing, 'Rekam tindakan atau barang yang ditagihkan.',
    [status, ['code.coding[]', 'Coding', 'Kode biaya.'], subject],
    { status: 'billable', code: hl7('chargeitem-billingcodes', '1100'), subject: patient, context: encounter,
      performer: [{ actor: practitioner }], account: [ref('Account')] },
    'Cegah duplikasi item biaya pada pengiriman ulang.'),
  resource('ChargeItemResponse', 'Respons item biaya', billing, 'Catat keputusan penjamin atas item biaya dalam format khusus SATUSEHAT.',
    [['status', 'CodeableConcept', 'Status persetujuan.'], reference('chargeItem', 'ChargeItem'), subject],
    { status: cc('Contoh keputusan'), chargeItem: ref('ChargeItem'), subject: patient, coverage, encounter },
    'Status memakai CodeableConcept. Periksa ketentuan penjamin untuk selisih biaya.'),
  resource('Claim', 'Pengajuan klaim', billing, 'Susun pengajuan dari kepesertaan dan rincian layanan.',
    [...claimFields, reference('provider'), ['priority.coding[]', 'Coding', 'Prioritas klaim.'],
      ['insurance[].sequence', 'integer', 'Nomor urut penjamin.'], ['insurance[].focal', 'boolean', 'Penjamin fokus.'],
      reference('insurance[].coverage', 'Coverage')],
    { status: 'active', type: claimType, use: 'claim', patient, created: timestamp, provider: organization,
      priority: hl7('processpriority', 'normal'), insurance: [{ sequence: 1, focal: true, coverage }] },
    'Cocokkan sequence diagnosis dan tindakan dengan rincian layanan pada modul klaim.'),
  resource('ClaimResponse', 'Keputusan klaim', billing, 'Catat hasil pemrosesan klaim oleh penjamin.',
    [...claimFields, insurer, outcome], { status: 'active', type: claimType, use: 'claim', patient,
      created: timestamp, insurer: organization, request: ref('Claim'), outcome: 'complete' },
    'Outcome pemrosesan tidak menyatakan seluruh biaya disetujui.'),
  resource('Coverage', 'Kepesertaan jaminan', billing, 'Hubungkan penerima manfaat dengan penjamin.',
    [status, reference('beneficiary', 'Patient'), reference('payor[]')],
    { status: 'active', beneficiary: patient, payor: [organization] },
    'Gunakan beneficiary untuk pasien penerima manfaat.'),
  resource('CoverageEligibilityRequest', 'Permintaan eligibilitas', billing, 'Minta pemeriksaan status kepesertaan pada penjamin.',
    [status, purpose, person, created, insurer], { status: 'active', purpose: ['validation'], patient, created: timestamp,
      insurer: organization, insurance: [{ coverage }] }, 'Gunakan Coverage milik pasien yang diperiksa.'),
  resource('CoverageEligibilityResponse', 'Respons eligibilitas', billing, 'Simpan hasil pemeriksaan kepesertaan.',
    [status, purpose, person, created, reference('request', 'CoverageEligibilityRequest'), outcome, insurer],
    { status: 'active', purpose: ['validation'], patient, created: timestamp, request: ref('CoverageEligibilityRequest'),
      outcome: 'complete', insurer: organization, insurance: [{ coverage, inforce: true }] },
    'Periksa insurance.inforce dan rincian manfaat sebelum memakai hasil.'),
  resource('Invoice', 'Faktur layanan', billing, 'Kelompokkan item biaya dalam faktur.',
    [status], { status: 'issued', subject: patient, account: ref('Account'), date: timestamp,
      lineItem: [{ chargeItemReference: ref('ChargeItem') }], totalGross: money },
    'Hindari menghitung biaya yang sama pada beberapa baris.'),
  resource('PaymentNotice', 'Notifikasi pembayaran', billing, 'Beri tahu penerima mengenai pembayaran terkait.',
    [status, created, reference('payment', 'PaymentReconciliation'), reference('recipient', 'Organization'), amount],
    { status: 'active', created: timestamp, payment: ref('PaymentReconciliation'), recipient: organization, amount: money },
    'Tautkan ke data rekonsiliasi yang benar.'),
  resource('PaymentReconciliation', 'Rekonsiliasi pembayaran', billing, 'Padankan pembayaran penjamin dengan tagihan.',
    [status, ['type', 'CodeableConcept', 'Jenis rekonsiliasi.'], created, ['paymentDate', 'date', 'Tanggal pembayaran.'],
      ['paymentAmount', 'Money', 'Jumlah dibayar.']],
    { status: 'active', type: cc('Rekonsiliasi tagihan'), created: timestamp, paymentDate: date, paymentAmount: money },
    'Gunakan tanggal tanpa jam untuk paymentDate.'),
  resource('Communication', 'Komunikasi klaim', billing, 'Catat informasi yang sudah disampaikan terkait klaim.',
    [status, subject], { status: 'completed', subject: patient, about: [ref('Claim')], sent: timestamp,
      payload: [{ contentString: 'Dokumen contoh diterima.' }] }, 'Hindari menyalin data sensitif ke teks bebas.'),
  resource('CommunicationRequest', 'Permintaan informasi', billing, 'Minta dokumen atau informasi tambahan dari pihak terkait.',
    [status, subject], { status: 'active', subject: patient, about: [ref('Claim')], recipient: [organization],
      payload: [{ contentString: 'Mohon lengkapi dokumen contoh.' }] }, 'Pisahkan permintaan dan bukti komunikasi aktual.'),
  resource('VisionPrescription', 'Resep koreksi penglihatan', clinical, 'Dokumentasikan resep lensa per mata.',
    [status, created, person, ['dateWritten', 'dateTime', 'Waktu resep ditulis.'], reference('prescriber', 'Practitioner'),
      ['lensSpecification[].product', 'CodeableConcept', 'Produk lensa.'], ['lensSpecification[].eye', 'code', 'Sisi mata.']],
    { status: 'active', created: timestamp, patient, dateWritten: timestamp, prescriber: practitioner,
      lensSpecification: [{ product: cc('Lensa contoh'), eye: 'right' }] }, 'Pisahkan spesifikasi mata kanan dan kiri.'),
  resource('BodyStructure', 'Struktur anatomi', clinical, 'Identifikasi lokasi anatomi terkait pasien.',
    [person, ['location', 'CodeableConcept', 'Lokasi anatomi.']], { patient, location: cc('Lokasi contoh') },
    'Lokasi anatomi berbeda dari Location fasilitas.'),
  resource('ChargeItemDefinition', 'Definisi item biaya', billing, 'Definisikan aturan tarif dengan pengenal kanonis.',
    [['url', 'uri', 'URL kanonis.'], status], { url: 'https://example.org/tarif/demo', status: 'draft', title: 'Tarif contoh' },
    'Definisi tarif berbeda dari pencatatan biaya aktual.'),
  resource('Endpoint', 'Titik koneksi', 'Master & Identity', 'Deskripsikan layanan tujuan dan jenis data yang didukung.',
    [status, ['connectionType', 'Coding', 'Jenis koneksi.'], ['payloadType[]', 'CodeableConcept', 'Jenis payload.'],
      ['address', 'uri', 'Alamat layanan.']],
    { status: 'active', connectionType: { system: 'http://terminology.hl7.org/CodeSystem/endpoint-connection-type', code: 'hl7-fhir-rest' },
      payloadType: [cc('FHIR')], address: 'https://example.org/fhir' }, 'Jangan menyimpan secret di address.'),
  resource('Substance', 'Substansi', supplies, 'Identifikasi substansi untuk dipakai dalam referensi produk.',
    [status, ['code', 'CodeableConcept', 'Identitas substansi.']], { status: 'active', code: cc('Substansi contoh') },
    'Gunakan kode substansi sesuai konteks produk.'),
];

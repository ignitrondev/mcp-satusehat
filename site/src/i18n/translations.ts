export type Locale = 'en' | 'id';

export interface DemoScenario {
  id: string;
  label: string;
  prompt: string;
  toolName: string;
  toolArgs: string;
  status: 'error' | 'ok';
  statusText: string;
  responseLines: Array<{ key?: string; value: string; tone?: 'green' | 'red' | 'amber' | 'muted' }>;
}

export interface SiteCopy {
  lang: Locale;
  pageTitle: string;
  pageDesc: string;
  nav: {
    install: string;
    tools: string;
    playbooks: string;
    resources: string;
    validator: string;
  };
  hero: {
    badge: string;
    title: string;
    titleAccent: string;
    subtitle: string;
    addToCursor: string;
    addToVscode: string;
    copyCli: string;
    copied: string;
    worksWith: string;
  };
  preview: {
    header: string;
    promptLabel: string;
    toolCallLabel: string;
    responseLabel: string;
    scenarios: DemoScenario[];
  };
  bento: {
    archTitle: string;
    archDesc: string;
    archClient: string;
    archLocalTitle: string;
    archLocalSub: string;
    archRemoteTitle: string;
    archRemoteSub: string;
    archTarget: string;
    securityTitle: string;
    securityDesc: string;
    securityPoints: string[];
    coverageTitle: string;
    coverageDesc: string;
    metrics: Array<{ value: string; label: string }>;
  };
  install: {
    heading: string;
    lead: string;
    copy: string;
    copied: string;
    hints: {
      claude: string;
      cursor: string;
      vscode: string;
      bun: string;
      npx: string;
      remote: string;
    };
  };
  toolsSection: {
    heading: string;
    lead: string;
    filterAll: string;
    colTool: string;
    colMode: string;
    colDesc: string;
    descriptions: Record<string, string>;
  };
  playbooksSection: {
    heading: string;
    lead: string;
    stepsLabel: string;
    categories: {
      all: string;
      foundation: string;
      core: string;
      ancillary: string;
      kia: string;
    };
  };
  resourcesSection: {
    heading: string;
    lead: string;
    placeholder: string;
    emptyText: string;
  };
  validatorSection: {
    heading: string;
    lead: string;
    validateBtn: string;
    rawToggle: string;
    structuredToggle: string;
    validBadge: string;
    invalidBadge: string;
    errorsHeading: string;
    warningsHeading: string;
    noIssues: string;
    sampleDispense: string;
    sampleEncounter: string;
    sampleImmunization: string;
  };
  footer: {
    disclaimer: string;
    architecture: string;
    flows: string;
    health: string;
  };
}

export const COPY: Record<Locale, SiteCopy> = {
  en: {
    lang: 'en',
    pageTitle: '@ignitrondev/mcp-satusehat | SATUSEHAT FHIR R4 MCP Server',
    pageDesc:
      'Open-source Model Context Protocol (MCP) server for SATUSEHAT FHIR R4: 16 Kemenkes playbooks, 27 FHIR R4 schemas, terminology lookup, payload validator, and local sandbox/KFA v2 tools.',
    nav: {
      install: 'Install',
      tools: 'Tools',
      playbooks: 'Playbooks',
      resources: 'Resources',
      validator: 'Validator',
    },
    hero: {
      badge: 'MCP Server · Streamable HTTP & stdio · MIT',
      title: 'Accurate SATUSEHAT FHIR R4 context',
      titleAccent: 'for coding agents.',
      subtitle:
        'Stop LLMs from hallucinating Kemenkes URIs, LOINC codes, KFA v2 mappings, and Encounter rules. Connect via remote HTTP or run locally over stdio with zero telemetry.',
      addToCursor: 'Add to Cursor',
      addToVscode: 'Add to VS Code',
      copyCli: 'Copy',
      copied: 'Copied',
      worksWith: 'Works with',
    },
    preview: {
      header: 'mcp-session · @ignitrondev/mcp-satusehat',
      promptLabel: 'PROMPT',
      toolCallLabel: 'TOOL CALL',
      responseLabel: 'RESULT',
      scenarios: [
        {
          id: 'validate',
          label: 'Validate payload',
          prompt: 'Check my MedicationDispense JSON before pushing to SATUSEHAT staging.',
          toolName: 'satusehat_validate_payload',
          toolArgs: '{ "resourceType": "MedicationDispense", "encounter": { "reference": "Encounter/enc-01" }, "whenHandedOver": "2026-08-25T09:00:00Z" }',
          status: 'error',
          statusText: '1 error · 1 warning',
          responseLines: [
            { key: 'valid', value: 'false', tone: 'red' },
            { key: 'error[context]', value: '"Use context.reference, NOT encounter.reference"', tone: 'red' },
            { key: 'warn[whenHandedOver]', value: '"Use explicit +07:00 WIB offset instead of Z"', tone: 'amber' },
          ],
        },
        {
          id: 'workflow',
          label: 'Outpatient flow',
          prompt: 'What is the exact FHIR R4 call sequence for Outpatient (Rawat Jalan)?',
          toolName: 'satusehat_get_workflow',
          toolArgs: '{ "workflow_id": "outpatient" }',
          status: 'ok',
          statusText: '8 steps · AMB',
          responseLines: [
            { key: '1', value: 'POST /Encounter (class: AMB, status: arrived)', tone: 'green' },
            { key: '2', value: 'POST /Observation (Vital Signs · LOINC panel)', tone: 'muted' },
            { key: '3', value: 'POST /Condition (ICD-10 primary diagnosis)', tone: 'muted' },
            { key: '4', value: 'PUT  /Encounter/{id} (status: finished + diagnosis[])', tone: 'green' },
          ],
        },
        {
          id: 'terminology',
          label: 'LOINC & KFA',
          prompt: 'Give me the official SATUSEHAT coding systems for KFA and HbA1c.',
          toolName: 'satusehat_get_terminology',
          toolArgs: '{ "query": "kfa" }',
          status: 'ok',
          statusText: 'verified URIs',
          responseLines: [
            { key: 'kfa_system', value: '"http://sys-ids.kemkes.go.id/kfa"', tone: 'green' },
            { key: 'nik_system', value: '"https://fhir.kemkes.go.id/id/nik"', tone: 'muted' },
            { key: 'loinc_hba1c', value: '"4548-4" (Hemoglobin A1c/Hemoglobin.total)', tone: 'muted' },
          ],
        },
      ],
    },
    bento: {
      archTitle: 'Dual-transport architecture',
      archDesc: 'Use the public stateless HTTP endpoint for instant docs & validation, or run locally over stdio when querying your facility Sandbox / KFA v2.',
      archClient: 'AI Coding Client',
      archLocalTitle: 'Local stdio (bunx / npx)',
      archLocalSub: '13 tools · Live OAuth2, FHIR GET, KFA v2, Sandbox',
      archRemoteTitle: 'Remote HTTP (/mcp)',
      archRemoteSub: '6 offline tools · Stateless · Zero PHI',
      archTarget: 'SATUSEHAT FHIR R4',
      securityTitle: 'Zero-PHI & prod safety',
      securityDesc: 'Designed for Indonesian healthcare engineering teams with strict data boundaries.',
      securityPoints: [
        'Remote /mcp never accepts credentials or stores payloads',
        'Live NIK / IHS queries run strictly on your local machine',
        'satusehat_sandbox_write blocks production at code level',
      ],
      coverageTitle: 'Grounded Kemenkes specs',
      coverageDesc: 'Structured directly from SATUSEHAT RME playbooks so agents stop guessing.',
      metrics: [
        { value: '16', label: 'Clinical Playbooks' },
        { value: '27', label: 'FHIR R4 Schemas' },
        { value: '39', label: 'Official Endpoints' },
        { value: '13', label: 'MCP Tools' },
      ],
    },
    install: {
      heading: 'Connect your client',
      lead: 'Copy the snippet for your editor or CLI. Credentials are optional if you only need offline schemas, playbooks, and validation.',
      copy: 'Copy',
      copied: 'Copied',
      hints: {
        claude: 'Connect directly to the stateless remote HTTP MCP endpoint in one command.',
        cursor: 'Save in .cursor/mcp.json (project) or ~/.cursor/mcp.json (global).',
        vscode: 'Save in .vscode/mcp.json to enable MCP tools in VS Code Copilot Agent mode.',
        bun: 'Runs locally via bunx with all 13 tools. Leave env empty for offline mode.',
        npx: 'Runs locally via Node.js (>= 20) with all 13 tools. Leave env empty for offline mode.',
        remote: 'Streamable HTTP endpoint for clients supporting remote MCP URLs (6 offline tools, zero PHI).',
      },
    },
    toolsSection: {
      heading: 'Tools Manifest',
      lead: 'Every tool exposed by the server, grouped by runtime boundary.',
      filterAll: 'All',
      colTool: 'Tool',
      colMode: 'Mode',
      colDesc: 'Description',
      descriptions: {
        satusehat_get_workflow: 'FHIR R4 resource sequence for 16 Kemenkes clinical playbooks',
        satusehat_list_endpoints: 'Search 39 OAuth2, FHIR R4, KFA v2, Consent, and KYC endpoints',
        satusehat_get_resource_spec: 'Required fields, pitfalls, and valid JSON for 27 FHIR R4 resources',
        satusehat_get_terminology: 'LOINC, SNOMED-CT, ICD-10/9-CM, DICOM, vaccines, and Kemkes URIs',
        satusehat_validate_payload: 'Validate FHIR R4 JSON (+07:00, context/patient fields, Bundle)',
        satusehat_get_simrs_blueprint: 'Generic SIMRS table mapping and Transactional Outbox pattern',
        satusehat_check_config: 'Check active environment and OAuth2 credential readiness safely',
        satusehat_test_auth: 'Verify OAuth2 client_credentials token acquisition and expiry',
        satusehat_fhir_get: 'Read-only FHIR R4 GET lookup (Patient, Practitioner, Location)',
        satusehat_kfa_search: 'Search medication and medical device products from KFA v2',
        satusehat_kfa_detail: 'Fetch detailed attributes for a single KFA v2 code',
        satusehat_consent_get: 'Inspect patient OPTIN/OPTOUT status via Consent v1',
        satusehat_sandbox_write: 'Test POST/PUT in staging/dev (blocked permanently on production)',
      },
    },
    playbooksSection: {
      heading: 'Kemenkes Playbooks',
      lead: 'Filter by clinical domain and expand any playbook to inspect its exact FHIR R4 call sequence.',
      stepsLabel: 'steps',
      categories: {
        all: 'All (16)',
        foundation: 'Foundation',
        core: 'Core RME',
        ancillary: 'Ancillary & Pharmacy',
        kia: 'KIA & National',
      },
    },
    resourcesSection: {
      heading: 'FHIR R4 Resources',
      lead: 'All 27 resource specifications bundled offline inside the MCP server.',
      placeholder: 'Filter resource or category...',
      emptyText: 'No matching FHIR R4 resource found.',
    },
    validatorSection: {
      heading: 'Live Payload Validator',
      lead: 'Run the exact same validation engine used by satusehat_validate_payload directly in your browser. Dummy data only.',
      validateBtn: 'Validate JSON',
      rawToggle: 'Raw JSON',
      structuredToggle: 'Diagnostics',
      validBadge: 'VALID PAYLOAD',
      invalidBadge: 'VALIDATION FAILED',
      errorsHeading: 'Errors',
      warningsHeading: 'Warnings',
      noIssues: 'No errors or warnings detected. Ready for SATUSEHAT staging test.',
      sampleDispense: 'MedicationDispense (error)',
      sampleEncounter: 'Encounter finished (error)',
      sampleImmunization: 'Immunization (valid)',
    },
    footer: {
      disclaimer: 'Unofficial community project by IgnitronDev. Not affiliated with Kementerian Kesehatan RI / DTO Kemenkes.',
      architecture: 'Architecture',
      flows: 'Business Flows',
      health: 'Remote Health',
    },
  },
  id: {
    lang: 'id',
    pageTitle: '@ignitrondev/mcp-satusehat | Server MCP SATUSEHAT FHIR R4',
    pageDesc:
      'Server Model Context Protocol (MCP) open-source untuk SATUSEHAT FHIR R4: 16 playbook Kemenkes, 27 skema FHIR R4, terminologi LOINC/ICD/KFA, validator payload, dan lookup sandbox lokal.',
    nav: {
      install: 'Instalasi',
      tools: 'Tools',
      playbooks: 'Playbook',
      resources: 'Resource',
      validator: 'Validator',
    },
    hero: {
      badge: 'MCP Server · Streamable HTTP & stdio · MIT',
      title: 'Konteks SATUSEHAT FHIR R4 akurat',
      titleAccent: 'untuk coding agent.',
      subtitle:
        'Cegah AI mengarang URI Kemenkes, kode LOINC, mapping KFA v2, dan aturan Encounter. Sambungkan lewat remote HTTP atau jalankan lokal via stdio tanpa telemetri.',
      addToCursor: 'Pasang di Cursor',
      addToVscode: 'Pasang di VS Code',
      copyCli: 'Salin',
      copied: 'Tersalin',
      worksWith: 'Kompatibel dengan',
    },
    preview: {
      header: 'mcp-session · @ignitrondev/mcp-satusehat',
      promptLabel: 'PROMPT',
      toolCallLabel: 'TOOL CALL',
      responseLabel: 'HASIL',
      scenarios: [
        {
          id: 'validate',
          label: 'Validasi payload',
          prompt: 'Cek JSON MedicationDispense saya sebelum dikirim ke SATUSEHAT staging.',
          toolName: 'satusehat_validate_payload',
          toolArgs: '{ "resourceType": "MedicationDispense", "encounter": { "reference": "Encounter/enc-01" }, "whenHandedOver": "2026-08-25T09:00:00Z" }',
          status: 'error',
          statusText: '1 error · 1 warning',
          responseLines: [
            { key: 'valid', value: 'false', tone: 'red' },
            { key: 'error[context]', value: '"Gunakan context.reference, BUKAN encounter.reference"', tone: 'red' },
            { key: 'warn[whenHandedOver]', value: '"Gunakan offset +07:00 WIB eksplisit, bukan Z"', tone: 'amber' },
          ],
        },
        {
          id: 'workflow',
          label: 'Alur Rajal',
          prompt: 'Bagaimana urutan pemanggilan FHIR R4 untuk Rawat Jalan (Outpatient)?',
          toolName: 'satusehat_get_workflow',
          toolArgs: '{ "workflow_id": "outpatient" }',
          status: 'ok',
          statusText: '8 langkah · AMB',
          responseLines: [
            { key: '1', value: 'POST /Encounter (class: AMB, status: arrived)', tone: 'green' },
            { key: '2', value: 'POST /Observation (TTV · LOINC panel)', tone: 'muted' },
            { key: '3', value: 'POST /Condition (Diagnosis primer ICD-10)', tone: 'muted' },
            { key: '4', value: 'PUT  /Encounter/{id} (status: finished + diagnosis[])', tone: 'green' },
          ],
        },
        {
          id: 'terminology',
          label: 'LOINC & KFA',
          prompt: 'Berikan URI coding system resmi SATUSEHAT untuk KFA dan HbA1c.',
          toolName: 'satusehat_get_terminology',
          toolArgs: '{ "query": "kfa" }',
          status: 'ok',
          statusText: 'URI terverifikasi',
          responseLines: [
            { key: 'kfa_system', value: '"http://sys-ids.kemkes.go.id/kfa"', tone: 'green' },
            { key: 'nik_system', value: '"https://fhir.kemkes.go.id/id/nik"', tone: 'muted' },
            { key: 'loinc_hba1c', value: '"4548-4" (Hemoglobin A1c/Hemoglobin.total)', tone: 'muted' },
          ],
        },
      ],
    },
    bento: {
      archTitle: 'Arsitektur dual-transport',
      archDesc: 'Pakai endpoint remote HTTP stateless untuk dokumentasi & validasi instan, atau jalankan lokal lewat stdio saat akses Sandbox / KFA v2 fasyankes.',
      archClient: 'AI Coding Client',
      archLocalTitle: 'Lokal stdio (bunx / npx)',
      archLocalSub: '13 tools · OAuth2, FHIR GET, KFA v2, Sandbox',
      archRemoteTitle: 'Remote HTTP (/mcp)',
      archRemoteSub: '6 tools offline · Stateless · Nol PHI',
      archTarget: 'SATUSEHAT FHIR R4',
      securityTitle: 'Nol PHI & proteksi prod',
      securityDesc: 'Dirancang untuk tim engineering fasyankes dengan batas privasi yang ketat.',
      securityPoints: [
        'Endpoint remote /mcp tidak menerima kredensial atau menyimpan data',
        'Lookup NIK / IHS pasien hanya berjalan lokal di mesin Anda',
        'satusehat_sandbox_write memblokir production langsung di kode',
      ],
      coverageTitle: 'Spesifikasi resmi Kemenkes',
      coverageDesc: 'Terstruktur dari playbook RME SATUSEHAT agar AI tidak menebak-nebak schema.',
      metrics: [
        { value: '16', label: 'Playbook Klinis' },
        { value: '27', label: 'Skema FHIR R4' },
        { value: '39', label: 'Endpoint Resmi' },
        { value: '13', label: 'MCP Tools' },
      ],
    },
    install: {
      heading: 'Hubungkan ke client Anda',
      lead: 'Salin konfigurasi sesuai editor atau CLI. Kredensial opsional jika hanya butuh skema, playbook, dan validasi offline.',
      copy: 'Salin',
      copied: 'Tersalin',
      hints: {
        claude: 'Hubungkan langsung ke remote endpoint HTTP stateless dalam satu perintah.',
        cursor: 'Simpan di .cursor/mcp.json (proyek) atau ~/.cursor/mcp.json (global).',
        vscode: 'Simpan di .vscode/mcp.json untuk mengaktifkan MCP di VS Code Copilot Agent.',
        bun: 'Jalan lokal via bunx dengan 13 tools lengkap. Kosongkan env untuk mode offline.',
        npx: 'Jalan lokal via Node.js (>= 20) dengan 13 tools lengkap. Kosongkan env untuk mode offline.',
        remote: 'Endpoint Streamable HTTP untuk client yang mendukung remote MCP URL (6 tools offline, nol PHI).',
      },
    },
    toolsSection: {
      heading: 'Manifest Tools',
      lead: 'Seluruh tool yang disediakan server, dikelompokkan berdasarkan mode eksekusi.',
      filterAll: 'Semua',
      colTool: 'Tool',
      colMode: 'Mode',
      colDesc: 'Fungsi',
      descriptions: {
        satusehat_get_workflow: 'Urutan resource FHIR R4 untuk 16 playbook resmi Kemenkes',
        satusehat_list_endpoints: 'Cari 39 endpoint OAuth2, FHIR R4, KFA v2, Consent, dan KYC',
        satusehat_get_resource_spec: 'Field wajib, jebakan umum, dan contoh JSON valid 27 resource FHIR R4',
        satusehat_get_terminology: 'Lookup LOINC, SNOMED-CT, ICD-10/9-CM, DICOM, vaksin, dan URI Kemkes',
        satusehat_validate_payload: 'Validasi JSON FHIR R4 (+07:00, field context/patient, Bundle)',
        satusehat_get_simrs_blueprint: 'Blueprint tabel SIMRS generik dan pola Transactional Outbox',
        satusehat_check_config: 'Cek environment aktif dan kesiapan kredensial OAuth2 secara aman',
        satusehat_test_auth: 'Uji pengambilan token OAuth2 client_credentials dan masa berlakunya',
        satusehat_fhir_get: 'Query GET read-only FHIR R4 (Patient, Practitioner, Location)',
        satusehat_kfa_search: 'Cari produk obat dan alat kesehatan dari KFA v2',
        satusehat_kfa_detail: 'Ambil detail atribut lengkap satu kode KFA v2',
        satusehat_consent_get: 'Cek status General Consent (OPTIN/OPTOUT) lewat Consent v1',
        satusehat_sandbox_write: 'Uji POST/PUT di staging/dev (diblokir permanen di production)',
      },
    },
    playbooksSection: {
      heading: 'Playbook Kemenkes',
      lead: 'Filter berdasarkan domain layanan lalu klik playbook untuk melihat urutan pemanggilan FHIR R4.',
      stepsLabel: 'langkah',
      categories: {
        all: 'Semua (16)',
        foundation: 'Fondasi',
        core: 'RME Inti',
        ancillary: 'Penunjang & Farmasi',
        kia: 'KIA & Program Nasional',
      },
    },
    resourcesSection: {
      heading: 'Resource FHIR R4',
      lead: 'Seluruh 27 spesifikasi resource yang terbundel offline di dalam server MCP.',
      placeholder: 'Cari resource atau kategori...',
      emptyText: 'Resource FHIR R4 tidak ditemukan.',
    },
    validatorSection: {
      heading: 'Validator Payload Interaktif',
      lead: 'Jalankan mesin validator yang sama dengan satusehat_validate_payload langsung di browser Anda. Gunakan data dummy.',
      validateBtn: 'Validasi JSON',
      rawToggle: 'Raw JSON',
      structuredToggle: 'Diagnostik',
      validBadge: 'PAYLOAD VALID',
      invalidBadge: 'VALIDASI GAGAL',
      errorsHeading: 'Error',
      warningsHeading: 'Peringatan',
      noIssues: 'Tidak ada error atau peringatan. Siap diuji di SATUSEHAT staging.',
      sampleDispense: 'MedicationDispense (error)',
      sampleEncounter: 'Encounter finished (error)',
      sampleImmunization: 'Immunization (valid)',
    },
    footer: {
      disclaimer: 'Proyek komunitas tidak resmi oleh IgnitronDev. Tidak berafiliasi dengan Kementerian Kesehatan RI / DTO Kemenkes.',
      architecture: 'Arsitektur',
      flows: 'Alur Bisnis',
      health: 'Remote Health',
    },
  },
};

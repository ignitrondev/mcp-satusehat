export type Locale = 'en' | 'id';

export interface SiteCopy {
  lang: Locale;
  pageTitle: string;
  pageDesc: string;
  nav: {
    overview: string;
    install: string;
    validator: string;
    docs: string;
    signIn: string;
    theme: string;
    language: string;
  };
  hero: { subtitle: string; start: string; github: string; addToCursor: string };
  controls: {
    filter: string;
    all: string;
    next: string;
    previous: string;
    close: string;
    openValidator: string;
    clear: string;
  };
  explorer: {
    heading: string;
    searchPlaceholder: string;
    tabResources: string;
    tabPlaybooks: string;
    tabTools: string;
    emptyText: string;
    colsResource: {
      name: string;
      endpoint: string;
      category: string;
      methods: string;
      fields: string;
      spec: string;
    };
    colsPlaybook: {
      name: string;
      id: string;
      domain: string;
      steps: string;
      entry: string;
    };
    colsTool: {
      name: string;
      transport: string;
      mode: string;
      desc: string;
    };
    detail: {
      mandatoryFields: string;
      pitfalls: string;
      sampleJson: string;
      stepsUnit: string;
    };
    toolDescriptions: Record<string, string>;
  };
  install: {
    heading: string;
    lead: string;
    agentTab: string;
    agentHint: string;
    hints: {
      claude: string;
      cursor: string;
      vscode: string;
      bun: string;
      npx: string;
      remote: string;
    };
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
    pageTitle: 'SATUSEHAT MCP | SATUSEHAT integration guides for AI agents',
    pageDesc:
      'Source-available Model Context Protocol (MCP) server for SATUSEHAT FHIR R4: 61 API targets, 48 integration guides, terminology lookup, payload validator, and local sandbox tools.',
    nav: {
      overview: 'Overview',
      install: 'Installation',
      validator: 'Validator',
      docs: 'Docs',
      signIn: 'Sign in',
      theme: 'Toggle theme',
      language: 'Language',
    },
    hero: {
      subtitle:
        'Give your AI agents access to SATUSEHAT FHIR R4 resources, integration guides, and local payload validation.',
      start: 'Get started',
      github: 'View on GitHub',
      addToCursor: 'Add to Cursor',
    },
    controls: {
      filter: 'Filter',
      all: 'All',
      next: 'Next page',
      previous: 'Previous page',
      close: 'Close',
      openValidator: 'Open in validator',
      clear: 'Clear search',
    },
    explorer: {
      heading: 'Explore 61 API targets and 48 integration guides',
      searchPlaceholder: 'Search',
      tabResources: 'Resources',
      tabPlaybooks: 'Playbooks',
      tabTools: 'Tools',
      emptyText: 'No matching entries found.',
      colsResource: {
        name: 'Resource',
        endpoint: 'Endpoint',
        category: 'Category',
        methods: 'Methods',
        fields: 'Fields',
        spec: 'Format',
      },
      colsPlaybook: {
        name: 'Playbook',
        id: 'ID',
        domain: 'Domain',
        steps: 'Steps',
        entry: 'Entry',
      },
      colsTool: {
        name: 'Tool',
        transport: 'Transport',
        mode: 'Mode',
        desc: 'Description',
      },
      detail: {
        mandatoryFields: 'Local required fields',
        pitfalls: 'Common Pitfalls',
        sampleJson: 'Synthetic example',
        stepsUnit: 'steps',
      },
      toolDescriptions: {
        satusehat_get_workflow: '48 guides covering clinical, administrative and platform workflows',
        satusehat_list_endpoints: 'Search 204 endpoint entries by collection, method or query parameter',
        satusehat_get_resource_spec: 'Local checks, sources and JSON examples for 61 targets',
        satusehat_get_terminology: 'LOINC, SNOMED-CT, ICD-10/9-CM, DICOM, vaccines, and Kemkes URIs',
        satusehat_diagnose_response: 'Diagnose HTTP errors, empty FHIR searches, and Bundle entry failures',
        satusehat_validate_payload: 'Validate FHIR R4 JSON (UTC +00:00, context/patient fields, Bundle)',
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
    install: {
      heading: 'Connect to your agent',
      agentTab: 'AI prompt',
      agentHint: 'Copy this prompt into your coding agent. It reads the current documentation, selects the right configuration, and verifies the connection. Or use a manual setup tab.',
      lead: 'Use the stateless remote HTTP endpoint for instant docs & validation, or run locally via bunx/npx for live facility sandbox access.',
      hints: {
        claude: 'Connect directly to the stateless remote HTTP MCP endpoint in one command.',
        cursor: 'Save in .cursor/mcp.json (project) or ~/.cursor/mcp.json (global).',
        vscode: 'Save in .vscode/mcp.json to enable MCP tools in VS Code Copilot Agent mode.',
        bun: 'Runs locally via bunx with all 14 tools. Leave env empty for offline mode.',
        npx: 'Runs locally via Node.js (>= 22.12) with all 14 tools. Leave env empty for offline mode.',
        remote:
          'Streamable HTTP endpoint for clients supporting remote MCP URLs (7 offline tools, synthetic data only).',
      },
    },
    validatorSection: {
      heading: 'Payload Validator',
      lead: 'Run the exact same validation engine used by satusehat_validate_payload directly in your browser. Dummy data only.',
      validateBtn: 'Validate',
      rawToggle: 'Raw JSON',
      structuredToggle: 'Diagnostics',
      validBadge: 'LOCAL CHECKS PASSED',
      invalidBadge: 'VALIDATION FAILED',
      errorsHeading: 'Errors',
      warningsHeading: 'Warnings',
      noIssues: 'No errors or warnings detected. Check the use-case requirements before submission.',
      sampleDispense: 'MedicationDispense (error)',
      sampleEncounter: 'Encounter finished (error)',
      sampleImmunization: 'Immunization (valid)',
    },
    footer: {
      disclaimer:
        'Unofficial community project by IgnitronDev. Not affiliated with Kementerian Kesehatan RI / DTO Kemenkes.',
      architecture: 'Architecture',
      flows: 'Business Flows',
      health: 'Remote Health',
    },
  },
  id: {
    lang: 'id',
    pageTitle: 'SATUSEHAT MCP | Spesifikasi FHIR R4 untuk AI agent',
    pageDesc:
      'Server Model Context Protocol (MCP) source-available untuk SATUSEHAT FHIR R4: 61 target API, 48 panduan integrasi, terminologi LOINC/ICD/KFA, validator payload, dan lookup sandbox lokal.',
    nav: {
      overview: 'Ringkasan',
      install: 'Instalasi',
      validator: 'Validator',
      docs: 'Dokumentasi',
      signIn: 'Masuk',
      theme: 'Ubah tema',
      language: 'Bahasa',
    },
    hero: {
      subtitle:
        'Hubungkan agen AI ke referensi FHIR R4 SATUSEHAT, panduan integrasi, dan validasi payload lokal.',
      start: 'Mulai',
      github: 'Lihat di GitHub',
      addToCursor: 'Pasang di Cursor',
    },
    controls: {
      filter: 'Filter',
      all: 'Semua',
      next: 'Halaman berikutnya',
      previous: 'Halaman sebelumnya',
      close: 'Tutup',
      openValidator: 'Buka di validator',
      clear: 'Hapus pencarian',
    },
    explorer: {
      heading: 'Jelajahi 61 target API dan 48 panduan integrasi',
      searchPlaceholder: 'Cari',
      tabResources: 'Resources',
      tabPlaybooks: 'Playbooks',
      tabTools: 'Tools',
      emptyText: 'Tidak ada data yang cocok.',
      colsResource: {
        name: 'Resource',
        endpoint: 'Endpoint',
        category: 'Kategori',
        methods: 'Method',
        fields: 'Field',
        spec: 'Format',
      },
      colsPlaybook: {
        name: 'Playbook',
        id: 'ID',
        domain: 'Domain',
        steps: 'Langkah',
        entry: 'Entry',
      },
      colsTool: {
        name: 'Tool',
        transport: 'Transport',
        mode: 'Mode',
        desc: 'Fungsi',
      },
      detail: {
        mandatoryFields: 'Field wajib lokal',
        pitfalls: 'Jebakan Umum',
        sampleJson: 'Contoh sintetis',
        stepsUnit: 'langkah',
      },
      toolDescriptions: {
        satusehat_get_workflow: '48 panduan alur klinis, administrasi, dan platform',
        satusehat_list_endpoints: 'Cari 204 entri endpoint menurut koleksi, method atau parameter',
        satusehat_get_resource_spec: 'Aturan lokal, sumber, dan contoh JSON untuk 61 target',
        satusehat_get_terminology: 'Lookup LOINC, SNOMED-CT, ICD-10/9-CM, DICOM, vaksin, dan URI Kemkes',
        satusehat_diagnose_response: 'Diagnosis error HTTP, hasil lookup kosong, dan kegagalan entri Bundle',
        satusehat_validate_payload: 'Validasi JSON FHIR R4 (UTC +00:00, field context/patient, Bundle)',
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
    install: {
      heading: 'Hubungkan ke agent Anda',
      agentTab: 'Prompt AI',
      agentHint: 'Salin prompt ini ke agen coding. Agen membaca dokumentasi terbaru, memilih konfigurasi yang sesuai, dan menguji koneksi. Atau gunakan tab setup manual.',
      lead: 'Pakai remote HTTP endpoint stateless untuk dokumentasi & validasi instan, atau jalankan lokal via bunx/npx untuk akses sandbox fasyankes.',
      hints: {
        claude: 'Hubungkan langsung ke remote endpoint HTTP stateless dalam satu perintah.',
        cursor: 'Simpan di .cursor/mcp.json (proyek) atau ~/.cursor/mcp.json (global).',
        vscode: 'Simpan di .vscode/mcp.json untuk mengaktifkan MCP di VS Code Copilot Agent.',
        bun: 'Jalan lokal via bunx dengan 14 tools lengkap. Kosongkan env untuk mode offline.',
        npx: 'Jalan lokal via Node.js (>= 22.12) dengan 14 tools lengkap. Kosongkan env untuk mode offline.',
        remote:
          'Endpoint Streamable HTTP untuk client yang mendukung remote MCP URL (7 tools offline, khusus data dummy).',
      },
    },
    validatorSection: {
      heading: 'Validator Payload',
      lead: 'Jalankan mesin validator yang sama dengan satusehat_validate_payload langsung di browser Anda. Gunakan data dummy.',
      validateBtn: 'Validasi',
      rawToggle: 'Raw JSON',
      structuredToggle: 'Diagnostik',
      validBadge: 'LOLOS CEK LOKAL',
      invalidBadge: 'VALIDASI GAGAL',
      errorsHeading: 'Error',
      warningsHeading: 'Peringatan',
      noIssues: 'Tidak ada error atau peringatan. Cek persyaratan modul sebelum pengiriman.',
      sampleDispense: 'MedicationDispense (error)',
      sampleEncounter: 'Encounter finished (error)',
      sampleImmunization: 'Immunization (valid)',
    },
    footer: {
      disclaimer:
        'Proyek komunitas tidak resmi oleh IgnitronDev. Tidak berafiliasi dengan Kementerian Kesehatan RI / DTO Kemenkes.',
      architecture: 'Arsitektur',
      flows: 'Alur Bisnis',
      health: 'Remote Health',
    },
  },
};

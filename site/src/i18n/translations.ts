export type Locale = 'en' | 'id';

export interface SiteCopy {
  lang: Locale;
  pageTitle: string;
  pageDesc: string;
  banner: {
    tag: string;
    text: string;
  };
  nav: {
    install: string;
    validator: string;
    docs: string;
    installCta: string;
  };
  hero: {
    titleGreen: string;
    titleWhite: string;
    subtitle: string;
    copyCli: string;
    copied: string;
    installLink: string;
    addToCursor: string;
    githubLabel: string;
  };
  explorer: {
    heading: string;
    poweredBy: string;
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
      copyJson: string;
      copied: string;
      stepsUnit: string;
    };
    toolDescriptions: Record<string, string>;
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
    pageTitle: 'SATUSEHAT MCP | Up-to-date FHIR R4 specs for AI agents',
    pageDesc:
      'Open-source Model Context Protocol (MCP) server for SATUSEHAT FHIR R4: 27 FHIR R4 schemas, 16 Kemenkes playbooks, terminology lookup, payload validator, and local sandbox tools.',
    banner: {
      tag: 'New:',
      text: '@ignitrondev/mcp-satusehat v1.0.0 is live on npm (bunx / npx & remote /mcp)',
    },
    nav: {
      install: 'Install',
      validator: 'Validator',
      docs: 'Docs',
      installCta: '+ Install MCP',
    },
    hero: {
      titleGreen: 'SATUSEHAT FHIR R4',
      titleWhite: 'for AI agents',
      subtitle:
        'Get verified Kemenkes playbooks, FHIR R4 schemas, and payload validation into Claude, Codex, Cursor and other agents',
      copyCli: 'Copy CLI',
      copied: 'Copied',
      installLink: 'Install',
      addToCursor: 'Add to Cursor',
      githubLabel: 'GitHub · MIT',
    },
    explorer: {
      heading: 'Explore 27 FHIR R4 Resources & 16 Playbooks. Find Exactly What You Need.',
      poweredBy: 'Powered by IgnitronDev · Stateless /mcp',
      searchPlaceholder: 'Encounter, MedicationDispense, ANC, LOINC...',
      tabResources: 'Resources',
      tabPlaybooks: 'Playbooks',
      tabTools: 'Tools',
      emptyText: 'No matching entries found.',
      colsResource: {
        name: 'Name',
        endpoint: 'Endpoint',
        category: 'Category',
        methods: 'Methods',
        fields: 'Fields',
        spec: 'Spec',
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
        mandatoryFields: 'Mandatory Fields',
        pitfalls: 'Common Pitfalls',
        sampleJson: 'Valid JSON Sample',
        copyJson: 'Copy JSON',
        copied: 'Copied',
        stepsUnit: 'steps',
      },
      toolDescriptions: {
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
    install: {
      heading: 'Connect to your agent',
      lead: 'Use the stateless remote HTTP endpoint for instant docs & validation, or run locally via bunx/npx for live facility sandbox access.',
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
    validatorSection: {
      heading: 'Payload Validator',
      lead: 'Run the exact same validation engine used by satusehat_validate_payload directly in your browser. Dummy data only.',
      validateBtn: 'Validate',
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
    pageTitle: 'SATUSEHAT MCP | Spesifikasi FHIR R4 untuk AI agent',
    pageDesc:
      'Server Model Context Protocol (MCP) open-source untuk SATUSEHAT FHIR R4: 27 skema FHIR R4, 16 playbook Kemenkes, terminologi LOINC/ICD/KFA, validator payload, dan lookup sandbox lokal.',
    banner: {
      tag: 'Baru:',
      text: '@ignitrondev/mcp-satusehat v1.0.0 sudah live di npm (bunx / npx & remote /mcp)',
    },
    nav: {
      install: 'Instalasi',
      validator: 'Validator',
      docs: 'Dokumentasi',
      installCta: '+ Pasang MCP',
    },
    hero: {
      titleGreen: 'SATUSEHAT FHIR R4',
      titleWhite: 'untuk AI agent',
      subtitle:
        'Bawa playbook resmi Kemenkes, skema FHIR R4, dan validator payload langsung ke Claude, Codex, Cursor dan agent lainnya',
      copyCli: 'Salin CLI',
      copied: 'Tersalin',
      installLink: 'Instalasi',
      addToCursor: 'Pasang di Cursor',
      githubLabel: 'GitHub · MIT',
    },
    explorer: {
      heading: 'Jelajahi 27 Resource FHIR R4 & 16 Playbook. Temukan Yang Anda Butuhkan.',
      poweredBy: 'Didukung IgnitronDev · Stateless /mcp',
      searchPlaceholder: 'Encounter, MedicationDispense, ANC, LOINC...',
      tabResources: 'Resources',
      tabPlaybooks: 'Playbooks',
      tabTools: 'Tools',
      emptyText: 'Tidak ada data yang cocok.',
      colsResource: {
        name: 'Nama',
        endpoint: 'Endpoint',
        category: 'Kategori',
        methods: 'Method',
        fields: 'Field',
        spec: 'Spec',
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
        mandatoryFields: 'Field Wajib',
        pitfalls: 'Jebakan Umum',
        sampleJson: 'Contoh JSON Valid',
        copyJson: 'Salin JSON',
        copied: 'Tersalin',
        stepsUnit: 'langkah',
      },
      toolDescriptions: {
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
    install: {
      heading: 'Hubungkan ke agent Anda',
      lead: 'Pakai remote HTTP endpoint stateless untuk dokumentasi & validasi instan, atau jalankan lokal via bunx/npx untuk akses sandbox fasyankes.',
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
    validatorSection: {
      heading: 'Validator Payload',
      lead: 'Jalankan mesin validator yang sama dengan satusehat_validate_payload langsung di browser Anda. Gunakan data dummy.',
      validateBtn: 'Validasi',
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

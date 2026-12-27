export type Locale = 'en' | 'id';

export interface SiteCopy {
  lang: Locale;
  pageTitle: string;
  pageDesc: string;
  nav: {
    tools: string;
    playbooks: string;
    resources: string;
    validator: string;
  };
  hero: {
    title: string;
    subtitle: string;
  };
  install: {
    copy: string;
    copied: string;
    hints: {
      bun: string;
      npx: string;
      claude: string;
      remote: string;
    };
  };
  toolsSection: {
    heading: string;
    lead: string;
    colTool: string;
    colMode: string;
    colDesc: string;
    descriptions: Record<string, string>;
  };
  playbooksSection: {
    heading: string;
    lead: string;
    stepsLabel: string;
  };
  resourcesSection: {
    heading: string;
    lead: string;
    placeholder: string;
  };
  validatorSection: {
    heading: string;
    lead: string;
    validateBtn: string;
    sampleDispense: string;
    sampleEncounter: string;
    sampleImmunization: string;
  };
  footer: {
    disclaimer: string;
  };
}

export const COPY: Record<Locale, SiteCopy> = {
  en: {
    lang: 'en',
    pageTitle: '@ignitrondev/mcp-satusehat | SATUSEHAT FHIR R4 MCP Server',
    pageDesc:
      'Open-source Model Context Protocol (MCP) server for SATUSEHAT FHIR R4: 16 Kemenkes playbooks, 27 FHIR R4 schemas, terminology lookup, payload validator, and local sandbox/KFA v2 tools.',
    nav: {
      tools: 'Tools',
      playbooks: 'Playbooks',
      resources: 'Resources',
      validator: 'Validator',
    },
    hero: {
      title: 'SATUSEHAT FHIR R4 for coding agents.',
      subtitle:
        'Open-source Model Context Protocol server with 16 Kemenkes clinical playbooks, 27 FHIR R4 schemas, LOINC/ICD/KFA terminologies, payload validation, and local sandbox lookups.',
    },
    install: {
      copy: 'Copy',
      copied: 'Copied',
      hints: {
        bun: '~/.gemini/config/mcp_config.json or .cursor/mcp.json (credentials optional for offline tools)',
        npx: '~/.cursor/mcp.json or claude_desktop_config.json (Node.js >= 20)',
        claude: 'Run in terminal to connect the stateless remote endpoint',
        remote: 'Stateless Streamable HTTP endpoint (offline knowledge & payload validator only, zero PHI)',
      },
    },
    toolsSection: {
      heading: 'Tools',
      lead: 'Offline knowledge tools run without credentials. Live API tools run locally via stdio using your own SATUSEHAT credentials.',
      colTool: 'Tool',
      colMode: 'Mode',
      colDesc: 'Description',
      descriptions: {
        satusehat_get_workflow: 'FHIR R4 resource sequence for 16 Kemenkes playbooks',
        satusehat_list_endpoints: 'Search 35+ OAuth2, FHIR R4, KFA v2, Consent, and KYC endpoints',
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
      heading: 'Playbooks',
      lead: 'Expand a playbook to inspect its exact FHIR R4 call order.',
      stepsLabel: 'steps',
    },
    resourcesSection: {
      heading: 'FHIR R4 Resources',
      lead: 'Schemas, mandatory fields, and example payloads bundled in the server.',
      placeholder: 'Filter resource...',
    },
    validatorSection: {
      heading: 'Payload Validator',
      lead: 'Test the built-in FHIR R4 validator directly in your browser. Use dummy data only; nothing is sent or stored.',
      validateBtn: 'Validate',
      sampleDispense: 'MedicationDispense (error)',
      sampleEncounter: 'Encounter finished (error)',
      sampleImmunization: 'Immunization (valid)',
    },
    footer: {
      disclaimer: 'Unofficial community project. Not affiliated with Kementerian Kesehatan RI / DTO Kemenkes.',
    },
  },
  id: {
    lang: 'id',
    pageTitle: '@ignitrondev/mcp-satusehat | Server MCP SATUSEHAT FHIR R4',
    pageDesc:
      'Server Model Context Protocol (MCP) open-source untuk SATUSEHAT FHIR R4: 16 playbook Kemenkes, 27 skema FHIR R4, terminologi LOINC/ICD/KFA, validator payload, dan lookup sandbox lokal.',
    nav: {
      tools: 'Tools',
      playbooks: 'Playbook',
      resources: 'Resource',
      validator: 'Validator',
    },
    hero: {
      title: 'SATUSEHAT FHIR R4 untuk coding agent.',
      subtitle:
        'Server Model Context Protocol open-source berisi 16 playbook klinis Kemenkes, 27 skema FHIR R4, terminologi LOINC/ICD/KFA, validator payload, dan lookup sandbox lokal.',
    },
    install: {
      copy: 'Salin',
      copied: 'Tersalin',
      hints: {
        bun: '~/.gemini/config/mcp_config.json atau .cursor/mcp.json (kredensial opsional untuk tools offline)',
        npx: '~/.cursor/mcp.json atau claude_desktop_config.json (Node.js >= 20)',
        claude: 'Jalankan di terminal untuk menghubungkan endpoint remote stateless',
        remote: 'Endpoint Streamable HTTP stateless (khusus dokumentasi & validator payload, nol PHI)',
      },
    },
    toolsSection: {
      heading: 'Daftar Tools',
      lead: 'Tools knowledge berjalan offline tanpa kredensial. Tools live API berjalan lokal lewat stdio menggunakan kredensial SATUSEHAT fasyankes Anda.',
      colTool: 'Tool',
      colMode: 'Mode',
      colDesc: 'Fungsi',
      descriptions: {
        satusehat_get_workflow: 'Urutan resource FHIR R4 untuk 16 playbook resmi Kemenkes',
        satusehat_list_endpoints: 'Cari 35+ endpoint OAuth2, FHIR R4, KFA v2, Consent, dan KYC',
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
      lead: 'Klik playbook untuk melihat urutan pemanggilan resource FHIR R4 secara lengkap.',
      stepsLabel: 'langkah',
    },
    resourcesSection: {
      heading: 'Resource FHIR R4',
      lead: 'Skema, field wajib, dan contoh payload valid yang tersedia di dalam server.',
      placeholder: 'Cari resource...',
    },
    validatorSection: {
      heading: 'Validator Payload',
      lead: 'Uji validator FHIR R4 langsung di browser Anda. Gunakan data dummy; tidak ada data yang dikirim atau disimpan.',
      validateBtn: 'Validasi',
      sampleDispense: 'MedicationDispense (error)',
      sampleEncounter: 'Encounter finished (error)',
      sampleImmunization: 'Immunization (valid)',
    },
    footer: {
      disclaimer: 'Proyek komunitas tidak resmi. Tidak berafiliasi dengan Kementerian Kesehatan RI / DTO Kemenkes.',
    },
  },
};

export const TOOLS: Array<{
  name: string;
  transport: string;
  mode: 'offline' | 'local' | 'live' | 'sandbox';
}> = [
  { name: 'satusehat_get_workflow', transport: 'stdio + HTTP', mode: 'offline' },
  { name: 'satusehat_list_endpoints', transport: 'stdio + HTTP', mode: 'offline' },
  { name: 'satusehat_get_resource_spec', transport: 'stdio + HTTP', mode: 'offline' },
  { name: 'satusehat_get_terminology', transport: 'stdio + HTTP', mode: 'offline' },
  { name: 'satusehat_diagnose_response', transport: 'stdio + HTTP', mode: 'offline' },
  { name: 'satusehat_validate_payload', transport: 'stdio + HTTP', mode: 'offline' },
  { name: 'satusehat_get_simrs_blueprint', transport: 'stdio + HTTP', mode: 'offline' },
  { name: 'satusehat_check_config', transport: 'stdio', mode: 'local' },
  { name: 'satusehat_test_auth', transport: 'stdio', mode: 'live' },
  { name: 'satusehat_fhir_get', transport: 'stdio', mode: 'live' },
  { name: 'satusehat_kfa_search', transport: 'stdio', mode: 'live' },
  { name: 'satusehat_kfa_detail', transport: 'stdio', mode: 'live' },
  { name: 'satusehat_consent_get', transport: 'stdio', mode: 'live' },
  { name: 'satusehat_sandbox_write', transport: 'stdio', mode: 'sandbox' },
];

export type SatusehatEnvironment = 'development' | 'staging' | 'production';

export type EndpointCategory =
  | 'auth'
  | 'master'
  | 'clinical'
  | 'diagnostic'
  | 'radiology'
  | 'pharmacy'
  | 'immunization'
  | 'kfa'
  | 'consent'
  | 'kyc'
  | 'billing'
  | 'logistics'
  | 'documents'
  | 'platform';

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH';

export interface SatusehatEndpointSpec {
  id: string;
  category: EndpointCategory;
  name: string;
  method: HttpMethod;
  service: 'oauth2' | 'fhir-r4' | 'kfa-v2' | 'consent' | 'kyc' | 'kptl' | 'platform' | 'dicom-router' | 'webhook';
  collections?: string[];
  observedQueryKeys?: string[];
  sourceUrl?: string;
  path: string;
  summary: string;
  queryParams?: string[];
  requiredHeaders: string[];
  dependsOn?: string[];
  notes?: string;
}

export type CoreWorkflowId =
  | 'master_org_location'
  | 'patient_practitioner_lookup'
  | 'consent_kyc'
  | 'outpatient'
  | 'emergency'
  | 'inpatient'
  | 'laboratory'
  | 'radiology'
  | 'pharmacy'
  | 'anc_pregnancy'
  | 'inc_delivery'
  | 'pnc_postnatal'
  | 'immunization'
  | 'tuberculosis'
  | 'stunting_nutrition'
  | 'ptm_chronic';

export type WorkflowId = CoreWorkflowId | keyof typeof import('../knowledge/collectionWorkflows.js').ADDITIONAL_FLOWS;

export interface WorkflowStep {
  stepNumber: number;
  stage: string;
  simrsTrigger: string;
  fhirResource: string;
  method: HttpMethod;
  endpointPath: string;
  requiredReferences: string[];
  terminologyUsed: string[];
  keyRules: string[];
}

export interface SatusehatWorkflowSpec {
  id: WorkflowId;
  collection?: ReturnType<typeof import('../knowledge/sources.js').collectionSource>;
  resources?: string[];
  title: string;
  playbookGroup: 'Foundation' | 'Core RME' | 'Penunjang & Farmasi' | 'KIA & Program Nasional' | 'Pembiayaan' | 'Platform';
  encounterClass?: 'AMB' | 'EMER' | 'IMP';
  usesEpisodeOfCare?: boolean;
  summary: string;
  prerequisites: string[];
  steps: WorkflowStep[];
  commonPitfalls: string[];
}

export interface ResourceFieldRule {
  target?: string;
  path: string;
  required: boolean;
  type: string;
  description: string;
  example?: string;
}

export interface SatusehatResourceSpec {
  resourceType: string;
  format?: 'FHIR' | 'SATUSEHAT JSON';
  sources?: ReturnType<typeof import('../knowledge/sources.js').resourceSources>;
  indonesianName: string;
  category: 'Master & Identity' | 'Core Clinical' | 'Diagnostic & Imaging' | 'Medication & Pharmacy' | 'Program & Document' | 'Billing & Claims' | 'Devices & Supply';
  purpose: string;
  endpoint: string;
  allowedMethods: HttpMethod[];
  satusehatIdentifiers: string[];
  mandatoryFields: ResourceFieldRule[];
  commonPitfalls: string[];
  examplePayload: Record<string, unknown>;
}

export interface TerminologyEntry {
  code: string;
  display: string;
  indonesianMeaning: string;
  notes?: string;
}

export interface TerminologyGroup {
  id: string;
  name: string;
  systemUrl: string;
  usedIn: string[];
  description: string;
  entries: TerminologyEntry[];
}

export interface SimrsModuleBlueprint {
  domain: string;
  typicalTables: string[];
  fhirResources: string[];
  requiredColumns: string[];
  syncTrigger: string;
  syncStrategy: string;
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  path: string;
  message: string;
}

export interface PayloadValidationResult {
  valid: boolean;
  resourceType: string | null;
  errors: ValidationIssue[];
  warnings: ValidationIssue[];
}

export interface SatusehatEnvConfig {
  environment: SatusehatEnvironment;
  organizationId: string | null;
  clientId: string | null;
  clientSecret: string | null;
  allowSandboxWrite: boolean;
  timeoutMs: number;
  baseUrls: {
    oauth2: string;
    fhirR4: string;
    kfaV2: string;
    consent: string;
    kyc: string;
  };
}

import type { PayloadValidationResult, ValidationIssue } from '../types/satusehat.js';

const ISO_WITH_TZ_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:[+-]\d{2}:\d{2}|Z)$/;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const WIB_OFFSET_REGEX = /[+-]\d{2}:\d{2}$/;
const REFERENCE_REGEX = /^(?:[A-Z][A-Za-z]+\/[A-Za-z0-9._-]+|urn:uuid:[0-9a-fA-F-]+)$/;

type JsonObject = Record<string, unknown>;

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function getNested(obj: JsonObject, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (!isJsonObject(acc)) {
      return undefined;
    }
    return acc[key];
  }, obj);
}

function checkReferenceField(
  obj: JsonObject,
  path: string,
  expectedPrefix: string,
  errors: ValidationIssue[],
): void {
  const value = getNested(obj, path);
  if (typeof value !== 'string' || value.trim().length === 0) {
    errors.push({ severity: 'error', path, message: `Field wajib diisi (format ${expectedPrefix}/<id>).` });
    return;
  }
  const isUrnUuid = value.startsWith('urn:uuid:');
  if (!REFERENCE_REGEX.test(value) || (!isUrnUuid && !value.startsWith(`${expectedPrefix}/`))) {
    errors.push({
      severity: 'error',
      path,
      message: `Format referensi tidak valid: "${value}". Harus diawali "${expectedPrefix}/" atau "urn:uuid:".`,
    });
  }
}

function checkDateTimeField(
  obj: JsonObject,
  path: string,
  required: boolean,
  errors: ValidationIssue[],
  warnings: ValidationIssue[],
): void {
  const value = getNested(obj, path);
  if (value === undefined || value === null || value === '') {
    if (required) {
      errors.push({ severity: 'error', path, message: 'Timestamp ISO-8601 (+07:00) wajib diisi.' });
    }
    return;
  }
  if (typeof value !== 'string' || !ISO_WITH_TZ_REGEX.test(value)) {
    errors.push({
      severity: 'error',
      path,
      message: `Format timestamp tidak valid: "${String(value)}". Gunakan ISO-8601 seperti 2026-12-27T08:00:00+07:00.`,
    });
    return;
  }
  if (!WIB_OFFSET_REGEX.test(value)) {
    warnings.push({
      severity: 'warning',
      path,
      message: 'Timestamp memakai akhiran Z (UTC). SATUSEHAT menyarankan offset zona waktu eksplisit (+07:00 WIB).',
    });
  }
}

function validateCodingSystemsRecursive(
  node: unknown,
  currentPath: string,
  warnings: ValidationIssue[],
): void {
  if (Array.isArray(node)) {
    node.forEach((item, index) => validateCodingSystemsRecursive(item, `${currentPath}[${index}]`, warnings));
    return;
  }
  if (!isJsonObject(node)) {
    return;
  }
  if (typeof node.system === 'string') {
    const sys = node.system;
    if (sys.startsWith('https://hl7.org/fhir/sid/icd-10') || sys.startsWith('https://hl7.org/fhir/sid/icd-9-cm')) {
      warnings.push({
        severity: 'warning',
        path: `${currentPath}.system`,
        message: `System URI ICD memakai https ("${sys}"). Standar FHIR/SATUSEHAT memakai "http://hl7.org/fhir/sid/...".`,
      });
    }
    if (sys.startsWith('https://loinc.org') || sys.startsWith('https://snomed.info/sct')) {
      warnings.push({
        severity: 'warning',
        path: `${currentPath}.system`,
        message: `System URI LOINC/SNOMED memakai https ("${sys}"). Standar FHIR/SATUSEHAT memakai "http://...".`,
      });
    }
    if (sys === 'http://fhir.kemkes.go.id/id/nik' || sys === 'http://fhir.kemkes.go.id/id/nik-ibu') {
      warnings.push({
        severity: 'warning',
        path: `${currentPath}.system`,
        message: `Identifier NIK Kemkes memakai http ("${sys}"). Seharusnya "https://fhir.kemkes.go.id/id/...".`,
      });
    }
  }
  for (const [key, value] of Object.entries(node)) {
    validateCodingSystemsRecursive(value, currentPath ? `${currentPath}.${key}` : key, warnings);
  }
}

function validateEncounter(payload: JsonObject, errors: ValidationIssue[], warnings: ValidationIssue[]): void {
  const status = payload.status;
  if (typeof status !== 'string' || !['planned', 'arrived', 'triaged', 'in-progress', 'onleave', 'finished', 'cancelled'].includes(status)) {
    errors.push({ severity: 'error', path: 'status', message: 'Encounter.status wajib valid (arrived, in-progress, finished, dll).' });
  }
  const classCode = getNested(payload, 'class.code');
  if (typeof classCode !== 'string' || !['AMB', 'EMER', 'IMP'].includes(classCode)) {
    warnings.push({ severity: 'warning', path: 'class.code', message: 'Encounter.class.code umumnya AMB (Rajal), EMER (IGD), atau IMP (Ranap).' });
  }
  checkReferenceField(payload, 'subject.reference', 'Patient', errors);
  checkReferenceField(payload, 'serviceProvider.reference', 'Organization', errors);
  checkDateTimeField(payload, 'period.start', true, errors, warnings);

  if (!Array.isArray(payload.location) || payload.location.length === 0) {
    errors.push({ severity: 'error', path: 'location', message: 'Encounter.location minimal berisi 1 referensi Location/{id}.' });
  }
  if (!Array.isArray(payload.statusHistory) || payload.statusHistory.length === 0) {
    warnings.push({ severity: 'warning', path: 'statusHistory', message: 'SATUSEHAT mewajibkan Encounter.statusHistory mencatat transisi status.' });
  }
  if (status === 'finished') {
    checkDateTimeField(payload, 'period.end', true, errors, warnings);
    if (!Array.isArray(payload.diagnosis) || payload.diagnosis.length === 0) {
      errors.push({
        severity: 'error',
        path: 'diagnosis',
        message: 'Encounter berstatus finished wajib menyertakan diagnosis[] yang merujuk Condition/{id}.',
      });
    }
  }
}

function validateCondition(payload: JsonObject, errors: ValidationIssue[], warnings: ValidationIssue[]): void {
  if (!isJsonObject(payload.clinicalStatus)) {
    errors.push({ severity: 'error', path: 'clinicalStatus', message: 'Condition.clinicalStatus wajib diisi.' });
  }
  if (!Array.isArray(payload.category) || payload.category.length === 0) {
    errors.push({ severity: 'error', path: 'category', message: 'Condition.category wajib diisi (encounter-diagnosis / problem-list-item).' });
  }
  if (!isJsonObject(payload.code)) {
    errors.push({ severity: 'error', path: 'code', message: 'Condition.code (ICD-10 / SNOMED-CT) wajib diisi.' });
  }
  checkReferenceField(payload, 'subject.reference', 'Patient', errors);
  checkReferenceField(payload, 'encounter.reference', 'Encounter', errors);
  checkDateTimeField(payload, 'onsetDateTime', false, errors, warnings);
}

function validateObservation(payload: JsonObject, errors: ValidationIssue[], warnings: ValidationIssue[]): void {
  if (typeof payload.status !== 'string') {
    errors.push({ severity: 'error', path: 'status', message: 'Observation.status wajib diisi (biasanya "final").' });
  }
  if (!Array.isArray(payload.category) || payload.category.length === 0) {
    errors.push({ severity: 'error', path: 'category', message: 'Observation.category wajib diisi (vital-signs, laboratory, exam).' });
  }
  if (!isJsonObject(payload.code)) {
    errors.push({ severity: 'error', path: 'code', message: 'Observation.code (LOINC) wajib diisi.' });
  }
  checkReferenceField(payload, 'subject.reference', 'Patient', errors);
  checkReferenceField(payload, 'encounter.reference', 'Encounter', errors);
  checkDateTimeField(payload, 'effectiveDateTime', true, errors, warnings);

  const hasValue =
    payload.valueQuantity !== undefined ||
    payload.valueCodeableConcept !== undefined ||
    payload.valueString !== undefined ||
    payload.valueInteger !== undefined ||
    payload.valueBoolean !== undefined ||
    Array.isArray(payload.component);
  if (!hasValue) {
    errors.push({ severity: 'error', path: 'value[x]', message: 'Observation harus memiliki valueQuantity, valueCodeableConcept, valueString, atau component[].' });
  }
}

function validateContextMedicationResource(
  payload: JsonObject,
  resourceType: 'MedicationDispense' | 'MedicationAdministration' | 'MedicationStatement',
  errors: ValidationIssue[],
  warnings: ValidationIssue[],
): void {
  checkReferenceField(payload, 'subject.reference', 'Patient', errors);
  if (payload.encounter !== undefined && payload.context === undefined) {
    errors.push({
      severity: 'error',
      path: 'context',
      message: `${resourceType} FHIR R4 memakai field "context.reference", BUKAN "encounter.reference".`,
    });
  } else {
    checkReferenceField(payload, 'context.reference', 'Encounter', errors);
  }

  if (resourceType === 'MedicationDispense') {
    checkReferenceField(payload, 'medicationReference.reference', 'Medication', errors);
    checkDateTimeField(payload, 'whenHandedOver', true, errors, warnings);
    if (!Array.isArray(payload.authorizingPrescription) || payload.authorizingPrescription.length === 0) {
      warnings.push({ severity: 'warning', path: 'authorizingPrescription', message: 'Disarankan menautkan authorizingPrescription ke MedicationRequest/{id}.' });
    }
  } else if (resourceType === 'MedicationAdministration') {
    checkReferenceField(payload, 'medicationReference.reference', 'Medication', errors);
    if (payload.effectivePeriod === undefined) {
      checkDateTimeField(payload, 'effectiveDateTime', true, errors, warnings);
    }
  } else {
    if (payload.medicationReference === undefined && payload.medicationCodeableConcept === undefined) {
      errors.push({ severity: 'error', path: 'medication[x]', message: 'MedicationStatement wajib memiliki medicationReference atau medicationCodeableConcept.' });
    }
  }
}

function validatePatientReferenceResource(
  payload: JsonObject,
  resourceType: 'AllergyIntolerance' | 'Immunization' | 'NutritionOrder' | 'EpisodeOfCare' | 'RelatedPerson',
  errors: ValidationIssue[],
  warnings: ValidationIssue[],
): void {
  if (payload.subject !== undefined && payload.patient === undefined) {
    errors.push({
      severity: 'error',
      path: 'patient.reference',
      message: `${resourceType} FHIR R4 memakai field "patient.reference", BUKAN "subject.reference".`,
    });
  } else {
    checkReferenceField(payload, 'patient.reference', 'Patient', errors);
  }

  if (resourceType === 'Immunization') {
    if (!isJsonObject(payload.vaccineCode)) {
      errors.push({ severity: 'error', path: 'vaccineCode', message: 'Immunization.vaccineCode (kode vaksin KFA/CVX) wajib diisi.' });
    }
    checkReferenceField(payload, 'encounter.reference', 'Encounter', errors);
    checkDateTimeField(payload, 'occurrenceDateTime', true, errors, warnings);
    if (!Array.isArray(payload.protocolApplied) || payload.protocolApplied.length === 0) {
      warnings.push({ severity: 'warning', path: 'protocolApplied', message: 'Disarankan mengisi protocolApplied[].doseNumberPositiveInt.' });
    }
  } else if (resourceType === 'EpisodeOfCare') {
    checkReferenceField(payload, 'managingOrganization.reference', 'Organization', errors);
    checkDateTimeField(payload, 'period.start', true, errors, warnings);
  } else if (resourceType === 'NutritionOrder') {
    checkReferenceField(payload, 'encounter.reference', 'Encounter', errors);
    checkDateTimeField(payload, 'dateTime', true, errors, warnings);
  } else if (resourceType === 'AllergyIntolerance') {
    checkReferenceField(payload, 'encounter.reference', 'Encounter', errors);
    if (!isJsonObject(payload.code)) {
      errors.push({ severity: 'error', path: 'code', message: 'AllergyIntolerance.code wajib diisi.' });
    }
  }
}

function validateMasterAndBundle(payload: JsonObject, errors: ValidationIssue[], warnings: ValidationIssue[]): void {
  const resourceType = String(payload.resourceType);

  if (resourceType === 'Patient') {
    if (!Array.isArray(payload.identifier) || payload.identifier.length === 0) {
      errors.push({ severity: 'error', path: 'identifier', message: 'Patient wajib memiliki identifier (nik atau nik-ibu).' });
    }
    if (typeof payload.birthDate !== 'string' || !DATE_ONLY_REGEX.test(payload.birthDate)) {
      errors.push({ severity: 'error', path: 'birthDate', message: 'Patient.birthDate wajib berformat YYYY-MM-DD.' });
    }
  } else if (resourceType === 'Organization') {
    checkReferenceField(payload, 'partOf.reference', 'Organization', errors);
    if (typeof payload.name !== 'string' || !payload.name.trim()) {
      errors.push({ severity: 'error', path: 'name', message: 'Organization.name wajib diisi.' });
    }
  } else if (resourceType === 'Location') {
    checkReferenceField(payload, 'managingOrganization.reference', 'Organization', errors);
    if (typeof payload.name !== 'string' || !payload.name.trim()) {
      errors.push({ severity: 'error', path: 'name', message: 'Location.name wajib diisi.' });
    }
  } else if (resourceType === 'Bundle') {
    if (payload.type !== 'transaction' && payload.type !== 'batch') {
      warnings.push({ severity: 'warning', path: 'type', message: 'Untuk submit SATUSEHAT, Bundle.type umumnya "transaction".' });
    }
    if (!Array.isArray(payload.entry) || payload.entry.length === 0) {
      errors.push({ severity: 'error', path: 'entry', message: 'Bundle.entry wajib berisi minimal 1 resource.' });
    } else {
      payload.entry.forEach((entry, idx) => {
        if (!isJsonObject(entry) || !isJsonObject(entry.resource)) {
          errors.push({ severity: 'error', path: `entry[${idx}].resource`, message: 'Setiap Bundle entry wajib memiliki resource object.' });
          return;
        }
        const subResult = validateSatusehatPayload(entry.resource);
        subResult.errors.forEach((err) =>
          errors.push({ ...err, path: `entry[${idx}].resource.${err.path}` }),
        );
        subResult.warnings.forEach((warn) =>
          warnings.push({ ...warn, path: `entry[${idx}].resource.${warn.path}` }),
        );
      });
    }
  }
}

function validateGenericClinical(payload: JsonObject, errors: ValidationIssue[], warnings: ValidationIssue[]): void {
  const resourceType = String(payload.resourceType);
  if (
    ['Procedure', 'MedicationRequest', 'ServiceRequest', 'DiagnosticReport', 'Composition', 'ImagingStudy', 'ClinicalImpression', 'CarePlan', 'QuestionnaireResponse'].includes(
      resourceType,
    )
  ) {
    checkReferenceField(payload, 'subject.reference', 'Patient', errors);
    checkReferenceField(payload, 'encounter.reference', 'Encounter', errors);
  }
  if (resourceType === 'MedicationRequest') {
    checkReferenceField(payload, 'medicationReference.reference', 'Medication', errors);
    checkReferenceField(payload, 'requester.reference', 'Practitioner', errors);
    checkDateTimeField(payload, 'authoredOn', true, errors, warnings);
  }
  if (resourceType === 'Composition') {
    checkReferenceField(payload, 'custodian.reference', 'Organization', errors);
    checkDateTimeField(payload, 'date', true, errors, warnings);
    if (!Array.isArray(payload.section) || payload.section.length === 0) {
      errors.push({ severity: 'error', path: 'section', message: 'Composition (Resume Medis) wajib memiliki minimal 1 section.' });
    }
  }
  if (resourceType === 'ImagingStudy') {
    if (!Array.isArray(payload.series) || payload.series.length === 0) {
      errors.push({ severity: 'error', path: 'series', message: 'ImagingStudy wajib memiliki minimal 1 series DICOM.' });
    }
  }
  if (resourceType === 'DiagnosticReport') {
    if (!Array.isArray(payload.result) || payload.result.length === 0) {
      warnings.push({ severity: 'warning', path: 'result', message: 'DiagnosticReport final biasanya berisi result[] merujuk Observation/{id}.' });
    }
  }
}

export function validateSatusehatPayload(rawPayload: unknown): PayloadValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  if (!isJsonObject(rawPayload)) {
    errors.push({ severity: 'error', path: '$', message: 'Payload harus berupa JSON object FHIR R4.' });
    return { valid: false, resourceType: null, errors, warnings };
  }

  const resourceType = typeof rawPayload.resourceType === 'string' ? rawPayload.resourceType : null;
  if (!resourceType) {
    errors.push({ severity: 'error', path: 'resourceType', message: 'Field resourceType wajib ada (mis. Encounter, Condition, Observation).' });
    return { valid: false, resourceType: null, errors, warnings };
  }

  validateCodingSystemsRecursive(rawPayload, '', warnings);

  switch (resourceType) {
    case 'Encounter':
      validateEncounter(rawPayload, errors, warnings);
      break;
    case 'Condition':
      validateCondition(rawPayload, errors, warnings);
      break;
    case 'Observation':
      validateObservation(rawPayload, errors, warnings);
      break;
    case 'MedicationDispense':
    case 'MedicationAdministration':
    case 'MedicationStatement':
      validateContextMedicationResource(rawPayload, resourceType, errors, warnings);
      break;
    case 'AllergyIntolerance':
    case 'Immunization':
    case 'NutritionOrder':
    case 'EpisodeOfCare':
    case 'RelatedPerson':
      validatePatientReferenceResource(rawPayload, resourceType, errors, warnings);
      break;
    case 'Patient':
    case 'Organization':
    case 'Location':
    case 'Bundle':
      validateMasterAndBundle(rawPayload, errors, warnings);
      break;
    default:
      validateGenericClinical(rawPayload, errors, warnings);
      break;
  }

  return {
    valid: errors.length === 0,
    resourceType,
    errors,
    warnings,
  };
}

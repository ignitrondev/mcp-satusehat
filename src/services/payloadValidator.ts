import { SATUSEHAT_RESOURCES } from '../knowledge/resources.js';
import type { PayloadValidationResult, ResourceFieldRule, ValidationIssue } from '../types/satusehat.js';

type JsonObject = Record<string, unknown>;
type Report = (path: string, message: string) => void;

const UUID = /^urn:uuid:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const REFERENCE = /^([A-Z][A-Za-z]+)\/[A-Za-z0-9._-]+$/;
const TARGETS: Record<string, string> = {
  subject: 'Patient', patient: 'Patient', encounter: 'Encounter', context: 'Encounter',
  serviceProvider: 'Organization', partOf: 'Organization', managingOrganization: 'Organization',
  custodian: 'Organization', participant: 'Practitioner', requester: 'Practitioner',
  location: 'Location', medicationReference: 'Medication', authorizingPrescription: 'MedicationRequest',
  result: 'Observation', basedOn: 'ServiceRequest', author: 'Practitioner',
};

function object(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function text(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function nonempty(value: unknown): value is unknown[] {
  return Array.isArray(value) && value.length > 0;
}

function validDate(value: unknown): value is string {
  if (!text(value) || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith('0000')) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const TIMESTAMP = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00))$/;

function validTimestamp(value: unknown): value is string {
  return text(value) && TIMESTAMP.test(value) && validDate(value.slice(0, 10));
}

function coding(value: unknown): boolean {
  return object(value) && text(value.code);
}

function concept(value: unknown): boolean {
  return object(value) && (text(value.text) || (nonempty(value.coding) && value.coding.every(coding)));
}

function validField(type: string, value: unknown): boolean {
  switch (type) {
    case 'Money': return object(value) && Number.isFinite(value.value) && text(value.currency);
    case 'Quantity': return object(value) && Number.isFinite(value.value);
    case 'Attachment': return object(value) && (text(value.url) || text(value.data));
    case 'uri': return text(value) && /^[a-z][a-z0-9+.-]*:\S+$/i.test(value);
    case 'code':
    case 'string': return text(value);
    case 'boolean': return typeof value === 'boolean';
    case 'integer': return typeof value === 'number' && Number.isInteger(value) && value > 0;
    case 'Identifier': return object(value) && text(value.system) && text(value.value);
    case 'Coding': return coding(value);
    case 'CodeableConcept': return concept(value);
    case 'date': return validDate(value);
    case 'dateTime': return validTimestamp(value);
    case 'Period': return object(value) && validTimestamp(value.start);
    case 'Extension': return object(value) && text(value.url);
    case 'BackboneElement': return object(value) && Object.keys(value).length > 0;
    default: return false;
  }
}

function reference(value: unknown, target?: string, bundleTypes?: Map<string, string>): boolean {
  if (!text(value)) return false;
  const actual = UUID.test(value) ? bundleTypes?.get(value) : REFERENCE.exec(value)?.[1];
  return Boolean(actual && (!target || actual === target));
}

// Walk every item in paths such as participant[].individual.reference.
function checkRequired(payload: JsonObject, rule: ResourceFieldRule, error: Report, bundleTypes?: Map<string, string>): void {
  const parts = rule.path.split('.');
  const type = rule.type.replace(/\[\]$/, '');
  function visit(node: unknown, index: number, path: string): void {
    const part = parts[index];
    if (!part) {
      if (type === 'Reference') {
        const key = parts[0]!.replace(/\[\]$/, '');
        const target = rule.target ?? (key === 'request'
          ? (payload.resourceType === 'Specimen' ? 'ServiceRequest' : 'MedicationRequest')
          : TARGETS[key]);
        if (!reference(node, target, bundleTypes)) {
          error(path, `Referensi wajib valid (${target ?? 'Resource'}/<id> atau urn:uuid dalam Bundle).`);
        }
      } else if (!validField(type, node)) {
        error(path, `Field wajib bertipe ${type}. ${rule.description}`);
      }
      return;
    }
    const key = part.replace(/\[\]$/, '');
    const next = path ? `${path}.${key}` : key;
    const value = object(node) ? node[key] : undefined;
    if (part.endsWith('[]')) {
      if (!nonempty(value)) error(next, 'Array wajib berisi minimal satu elemen.');
      else value.forEach((item, i) => visit(item, index + 1, `${next}[${i}]`));
    } else {
      visit(value, index + 1, next);
    }
  }
  visit(payload, 0, '');
}

const TIME_KEYS = new Set([
  'effectiveDateTime', 'occurrenceDateTime', 'onsetDateTime', 'collectedDateTime', 'authoredOn',
  'authored', 'whenHandedOver', 'whenPrepared', 'dateAsserted', 'date', 'dateTime', 'issued',
  'recordedDate', 'receivedTime', 'started', 'created', 'start', 'end', 'valueDateTime',
]);

function inspect(
  node: unknown, path: string, error: Report, warn: Report, bundleTypes?: Map<string, string>, depth = 0,
): void {
  if (depth > 64) return error(path, 'Struktur JSON terlalu dalam.');
  if (Array.isArray(node)) {
    node.forEach((v, i) => inspect(v, `${path}[${i}]`, error, warn, bundleTypes, depth + 1));
    return;
  }
  if (!object(node)) return;
  if (validTimestamp(node.start) && validTimestamp(node.end) && Date.parse(node.end) < Date.parse(node.start)) {
    error(`${path}.end`, 'Waktu akhir mendahului waktu mulai.');
  }
  for (const [key, value] of Object.entries(node)) {
    const field = path ? `${path}.${key}` : key;
    if (key === 'system' && text(value)) {
      if (/^https:\/\/(hl7\.org\/fhir\/sid\/icd-(10|9-cm)|loinc\.org|snomed\.info\/sct)/.test(value)) {
        warn(field, 'Gunakan URI http untuk ICD, LOINC, dan SNOMED.');
      }
      if (/^http:\/\/fhir\.kemkes\.go\.id\/id\/nik(-ibu)?$/.test(value)) {
        warn(field, 'Gunakan URI https untuk identifier NIK Kemkes.');
      }
    }
    if (key === 'reference' && text(value) && value.startsWith('urn:uuid:') && !bundleTypes?.has(value)) {
      error(field, 'Referensi urn:uuid tidak ditemukan dalam Bundle.');
    }
    // Optional FHIR dateTime fields can have date-only precision.
    if (TIME_KEYS.has(key) && !validDate(value)) {
      if (!validTimestamp(value)) error(field, 'Gunakan timestamp yang valid, misalnya 2026-12-27T01:00:00+00:00.');
      else if (!/(Z|[+-]00:00)$/.test(value)) warn(field, 'Konversi waktu ke UTC +00:00 sebelum pengiriman ke SATUSEHAT.');
    }
    inspect(value, field, error, warn, bundleTypes, depth + 1);
  }
}

function checkObservation(payload: JsonObject, error: Report): void {
  const values = Object.keys(payload).filter(key => /^value[A-Z]/.test(key));
  if (values.length > 1) error('value[x]', 'Pilih satu jenis value[x].');
  if (!values.length && !nonempty(payload.component)) error('value[x]', 'Isi value[x] atau component[].');
  if (payload.component !== undefined && (!nonempty(payload.component) ||
    !payload.component.every(item => object(item) && concept(item.code)))) {
    error('component', 'Setiap komponen memerlukan code.');
  }
  for (const key of values) {
    const value = payload[key];
    let valid: boolean;
    switch (key) {
      case 'valueQuantity': valid = object(value) && Number.isFinite(value.value); break;
      case 'valueCodeableConcept': valid = concept(value); break;
      case 'valueString': valid = text(value); break;
      case 'valueInteger': valid = Number.isInteger(value); break;
      case 'valueBoolean': valid = typeof value === 'boolean'; break;
      case 'valueDateTime': valid = validTimestamp(value); break;
      case 'valueTime': valid = text(value) && /^(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?$/.test(value); break;
      case 'valuePeriod': valid = validField('Period', value); break;
      case 'valueRange':
      case 'valueRatio':
      case 'valueSampledData': valid = validField('BackboneElement', value); break;
      default: valid = false;
    }
    if (!valid) error(key, 'Nilai Observation tidak valid.');
  }
}

function checkClinical(payload: JsonObject, error: Report, warn: Report, bundleTypes?: Map<string, string>): void {
  const type = String(payload.resourceType);
  if (['MedicationDispense', 'MedicationAdministration', 'MedicationStatement'].includes(type) && 'encounter' in payload) {
    error('context', `${type} memakai context.reference sebagai pengganti encounter.reference.`);
  }
  if (['AllergyIntolerance', 'Immunization', 'NutritionOrder', 'EpisodeOfCare', 'RelatedPerson'].includes(type) && 'subject' in payload) {
    error('patient.reference', `${type} memakai patient.reference sebagai pengganti subject.reference.`);
  }
  switch (type) {
    case 'Encounter':
      if (!text(payload.status) || !['planned', 'arrived', 'triaged', 'in-progress', 'onleave', 'finished', 'cancelled'].includes(payload.status)) {
        error('status', 'Status Encounter tidak valid.');
      }
      if (object(payload.class) && (!text(payload.class.code) || !['AMB', 'EMER', 'IMP'].includes(payload.class.code))) {
        warn('class.code', 'Kelas yang umum adalah AMB, EMER, dan IMP.');
      }
      if (nonempty(payload.statusHistory)) {
        payload.statusHistory.forEach((item, i) => {
          if (!object(item) || !text(item.status) || !validField('Period', item.period)) {
            error(`statusHistory[${i}]`, 'Isi status dan waktu mulai transisi.');
          }
        });
      }
      if (payload.status === 'finished') {
        if (!object(payload.period) || !validTimestamp(payload.period.end)) error('period.end', 'Waktu selesai wajib diisi.');
        if (!nonempty(payload.diagnosis)) error('diagnosis', 'Diagnosis wajib diisi saat selesai.');
        else payload.diagnosis.forEach((d, i) => {
          if (!object(d) || !object(d.condition) || !reference(d.condition.reference, 'Condition', bundleTypes)) {
            error(`diagnosis[${i}].condition.reference`, 'Referensi Condition tidak valid.');
          }
        });
      }
      break;
    case 'DeviceRequest':
    case 'SupplyRequest': {
      const field = type === 'DeviceRequest' ? 'code' : 'item';
      const ref = payload[field + 'Reference'];
      const code = payload[field + 'CodeableConcept'];
      if ((ref !== undefined) === (code !== undefined) ||
        (ref !== undefined ? !object(ref) || !reference(ref.reference, field === 'code' ? 'Device' : undefined, bundleTypes) : !concept(code))) {
        error(field + '[x]', 'Pilih tepat satu Reference atau CodeableConcept yang valid.');
      }
      break;
    }
    case 'Procedure':
      if (object(payload.performedPeriod) && !validTimestamp(payload.performedPeriod.end)) {
        error('performedPeriod.end', 'Waktu selesai tindakan wajib diisi.');
      }
      break;
    case 'Observation':
      checkObservation(payload, error);
      break;
    case 'Medication':
      if (!nonempty(payload.extension) || !payload.extension.some(ext =>
        object(ext) && ext.url === 'https://fhir.kemkes.go.id/r4/StructureDefinition/MedicationType' &&
        concept(ext.valueCodeableConcept))) {
        error('extension', 'Extension MedicationType wajib diisi.');
      }
      break;
    case 'MedicationAdministration':
      if (('effectiveDateTime' in payload) === ('effectivePeriod' in payload) ||
        ('effectivePeriod' in payload && !validField('Period', payload.effectivePeriod)) ||
        ('effectiveDateTime' in payload && !validTimestamp(payload.effectiveDateTime))) {
        error('effectiveDateTime', 'Pilih effectiveDateTime atau effectivePeriod dengan start yang valid.');
      }
      break;
    case 'MedicationStatement':
      if (('medicationReference' in payload) === ('medicationCodeableConcept' in payload) ||
        ('medicationReference' in payload
          ? !object(payload.medicationReference) || !reference(payload.medicationReference.reference, 'Medication', bundleTypes)
          : !concept(payload.medicationCodeableConcept))) {
        error('medication[x]', 'Pilih satu medicationReference atau medicationCodeableConcept yang valid.');
      }
      break;
  }
}

export function matchesWriteTarget(method: string, path: string, type: string): boolean {
  const spec = Object.hasOwn(SATUSEHAT_RESOURCES, type) ? SATUSEHAT_RESOURCES[type] : undefined;
  if (!spec || spec.format !== 'FHIR' || (method !== 'POST' && method !== 'PUT') || !spec.allowedMethods.includes(method)) return false;
  if (type === 'Bundle') return path === '/';
  const relative = path.replace(/^\//, '');
  if (method === 'POST') return relative === type;
  const [name, id, extra] = relative.split('/');
  return name === type && extra === undefined && !!id && /^[A-Za-z0-9.-]{1,64}$/.test(id) && id !== '.' && id !== '..';
}

function checkBundle(payload: JsonObject, error: Report, warn: Report): void {
  if (payload.type !== 'transaction' && payload.type !== 'batch') {
    error('type', 'Validator mendukung Bundle transaction atau batch.');
  }
  if (!nonempty(payload.entry)) return;
  const types = new Map<string, string>();
  payload.entry.forEach((entry, i) => {
    if (!object(entry)) return;
    if (!text(entry.fullUrl) || !UUID.test(entry.fullUrl) || types.has(entry.fullUrl)) {
      error(`entry[${i}].fullUrl`, 'Gunakan urn:uuid yang valid dan unik.');
    } else if (object(entry.resource) && text(entry.resource.resourceType)) {
      types.set(entry.fullUrl, entry.resource.resourceType);
    }
  });
  payload.entry.forEach((entry, i) => {
    const prefix = `entry[${i}]`;
    if (!object(entry) || !object(entry.resource) || entry.resource.resourceType === 'Bundle') {
      return error(`${prefix}.resource`, 'Isi resource yang didukung. Bundle bersarang tidak didukung.');
    }
    const request = entry.request;
    if (!object(request) || !text(request.method) || !text(request.url) ||
      !text(entry.resource.resourceType) || !matchesWriteTarget(request.method, request.url, entry.resource.resourceType)) {
      error(`${prefix}.request`, 'Method POST/PUT dan URL harus sesuai dengan resource.');
    }
    const result = validateResource(entry.resource, types);
    for (const issue of result.errors) error(`${prefix}.resource.${issue.path}`, issue.message);
    for (const issue of result.warnings) warn(`${prefix}.resource.${issue.path}`, issue.message);
  });
}

function validateResource(payload: JsonObject, bundleTypes?: Map<string, string>, hint?: string): PayloadValidationResult {
  const errors: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];
  const invalidPaths = new Set<string>();
  const error: Report = (path, message) => {
    if (invalidPaths.has(path)) return;
    invalidPaths.add(path);
    errors.push({ severity: 'error', path, message });
  };
  const warn: Report = (path, message) => warnings.push({ severity: 'warning', path, message });
  const resourceType = text(payload.resourceType) ? payload.resourceType : hint ?? null;
  const spec = resourceType && Object.hasOwn(SATUSEHAT_RESOURCES, resourceType) ? SATUSEHAT_RESOURCES[resourceType] : undefined;
  if (!spec) {
    error('resourceType', 'resourceType wajib diisi dan harus tersedia dalam katalog SATUSEHAT.');
  } else if (hint && hint !== resourceType) {
    error('resourceType', 'Tipe payload berbeda dari tipe yang dipilih.');
  } else if (spec.format === 'FHIR' && !text(payload.resourceType)) {
    error('resourceType', 'resourceType wajib diisi pada resource FHIR.');
  } else {
    for (const rule of spec.mandatoryFields) {
      if (rule.required && rule.type !== 'choice') checkRequired(payload, rule, error, bundleTypes);
    }
    if (resourceType === 'Bundle') checkBundle(payload, error, warn);
    else {
      inspect(payload, '', error, warn, bundleTypes);
      checkClinical(payload, error, warn, bundleTypes);
    }
  }
  return { valid: errors.length === 0, resourceType, errors, warnings };
}

export function validateSatusehatPayload(rawPayload: unknown, resourceType?: string): PayloadValidationResult {
  if (object(rawPayload)) return validateResource(rawPayload, undefined, resourceType);
  return {
    valid: false, resourceType: null, warnings: [],
    errors: [{ severity: 'error', path: '$', message: 'Payload harus berupa JSON object FHIR R4.' }],
  };
}

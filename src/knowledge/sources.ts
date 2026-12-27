import snapshot from './upstream.json' with { type: 'json' };
import type { HttpMethod, SatusehatEndpointSpec } from '../types/satusehat.js';

interface Collection {
  id: string;
  name: string;
  updatedAt: string;
  resources: string[];
}
interface Page { path: string; revision: string; fields: string[]; marked: string[] }

export const COLLECTIONS: Record<string, Collection> = snapshot.collections;
export const PAGES: Record<string, Page> = snapshot.pages;
export const COLLECTION_KEYS = Object.keys(COLLECTIONS).sort();
export const POSTMAN = 'https://www.postman.com/satusehat/satusehat-public/collection/';
export const KEMKES = 'https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/';

export function collectionSource(key: string) {
  const { id, name, updatedAt } = COLLECTIONS[key]!;
  return { key, name, updatedAt, url: POSTMAN + id };
}

export const OPERATIONS = Object.entries(snapshot.routes).map(([key, details]) => {
  const [service, method, path] = key.split(' ') as [SatusehatEndpointSpec['service'], HttpMethod, string];
  const resourceType = service === 'fhir-r4' ? path.split('/')[1] || 'Bundle' : undefined;
  return { service, method, path, resourceType, ...details };
});

export function resourceSources(type: string) {
  const page = PAGES[type];
  const postman = COLLECTION_KEYS.filter(key => COLLECTIONS[key]!.resources.includes(type)).map(collectionSource);
  return {
    kemkes: page && { url: KEMKES + page.path, revision: page.revision, fieldPaths: page.fields, markedPaths: page.marked },
    postman,
  };
}

// Read only public documentation. Never execute a collection or store a request body.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const docs = 'https://satusehat.kemkes.go.id/platform/docs/id/fhir/resources/';
const workspace = 'https://www.postman.com/satusehat/satusehat-public/documentation/u2k8uiz/00-fhir-resource-contoh-penggunaan';
const target = new URL('../src/knowledge/upstream.json', import.meta.url);
const unique = list => [...new Set(list)].sort();
const sorted = obj => Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b, 'en')));
const cache = process.env.SNAPSHOT_DIR;

async function postman() {
  if (cache) {
    const read = async name => JSON.parse(await readFile(cache + '/' + name + '.json', 'utf8'));
    const collections = await read('collections');
    return Promise.all(collections.map(async c => ({ ...c, rows: await read('requests-' + c.id) })));
  }
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    const page = await browser.newPage();
    let collections;
    const requests = new Map();
    page.on('response', async response => {
      if (new URL(response.url()).hostname !== 'www.postman.com' ||
          !response.headers()['content-type']?.includes('json')) return;
      const body = await response.json().catch(() => null);
      if (!Array.isArray(body?.data)) return;
      if (body.data.some(row => row?.name?.startsWith('00. FHIR Resource'))) collections = body.data;
      const id = response.request().postData()?.match(/\d+-[0-9a-f-]{36}/i)?.[0];
      if (!id) return;
      const rows = body.data.filter(row => row?.$kind === 'http-request' && row.url).map(row => {
        const [path, query] = row.url.split('?');
        return { path, method: row.descriptor, kind: row.$kind, params: [...new URLSearchParams(query).keys()] };
      });
      if (rows.length) requests.set(id, rows);
    });
    await page.goto(workspace, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 90; i++) {
      if (collections?.length && collections.every(c => requests.has(c.id))) {
        return collections.map(c => ({ ...c, rows: requests.get(c.id) }));
      }
      await page.waitForTimeout(1000);
    }
    throw Error(`Incomplete public workspace: loaded ${requests.size} of ${collections?.length ?? '?'} collections`);
  } finally {
    await browser.close();
  }
}

async function kemkes() {
  async function html(file, path) {
    if (cache) return readFile(cache + '/' + file + '.html', 'utf8');
    const response = await fetch(docs + path, { signal: AbortSignal.timeout(30000) });
    if (!response.ok) throw Error(`HTTP ${response.status} for ${path}`);
    return response.text();
  }
  const index = await html('k', '');
  const links = new Map([...index.matchAll(/href="([\w-]+\/)#[^"]+"[^>]*><code>([A-Za-z]+)<\/code>/g)]
    .map(([, path, name]) => [name, path]));
  if (!links.has('Patient')) throw Error('Kemenkes directory unavailable');
  const pages = {};
  const pending = [...links.entries()];
  async function next() {
    while (pending.length) {
      const [name, path] = pending.shift();
      const article = (await html(name, path)).split('<article').at(-1);
      const revision = article.match(/data-revision="([^"]+)"/)?.[1];
      if (!revision) throw Error('Missing revision for ' + name);
      const fields = [];
      const marked = [];
      for (const [, heading] of article.matchAll(/<h[2-5][^>]*>(.*?)<\/h[2-5]>/gs)) {
        const label = heading.replace(/<[^>]*>/g, '').trim().replaceAll('&lt;?&gt;', '[x]');
        const field = label.replace(/^\*/, '');
        if (!field.startsWith(name + '.') && !field.startsWith(name + '-')) continue;
        const part = field.slice(name.length + 1);
        if (!/^[a-zA-Z0-9.\[\]_-]+$/.test(part)) continue;
        fields.push(part);
        if (label.startsWith('*')) marked.push(part);
      }
      pages[name] = { path, revision, fields: unique(fields), marked: unique(marked) };
    }
  }
  await Promise.all([next(), next(), next()]);
  return sorted(pages);
}

function operation(raw, numbered) {
  const path = raw.trim().replace(/\/+$/, '');
  if (path === 'see_example') return;
  const auth = /^\{\{auth_url(_staging)?\}\}/;
  if (auth.test(path)) return ['oauth2', '/accesstoken'];
  if (path.startsWith('{{privateHost}}')) return ['dicom-router', path.slice('{{privateHost}}'.length)];
  if (path === '{{webhook_url}}') return ['webhook', '/'];
  if (path.startsWith('{{base_url_kptl}}/')) return ['kptl', path.split('}}')[1]];
  if (path.startsWith('https://api-satusehat')) return ['platform', new URL(path).pathname];
  const relative = path.replace(/^\{\{base_url(_staging)?\}\}/, '') || '/';
  if (!numbered) {
    if (!/^\/[a-z0-9-]+(\/[a-z0-9-]+)*$/.test(relative)) throw Error('Review new platform path');
    return relative.startsWith('/kfa-v2/') ? ['kfa-v2', relative.slice(7)] : ['platform', relative];
  }
  if (relative === '/') return ['fhir-r4', '/'];
  const [, resource, id, op, extra] = relative.split('/');
  if (!/^[A-Z][A-Za-z]+$/.test(resource) || extra || (op && op !== '$everything')) throw Error('Review new FHIR path');
  return ['fhir-r4', '/' + resource + (id ? '/{id}' : '') + (op ? '/' + op : '')];
}

const [pages, data] = await Promise.all([kemkes(), postman()]);
const collections = {};
const routes = {};
for (const { id, name, updatedAt, rows } of data) {
  const number = name.match(/^([0-9]{2})\./)?.[1];
  const key = number ?? name;
  if (collections[key]) throw Error('Duplicate collection ' + key);
  const resources = [];
  for (const row of rows) {
    if (row.kind !== 'http-request') continue;
    const route = operation(row.path, number);
    if (!route) continue;
    const [service, path] = route;
    if (service === 'fhir-r4') resources.push(path.split('/')[1] || 'Bundle');
    const routeKey = [service, row.method, path].join(' ');
    const meta = routes[routeKey] ??= { collections: [], params: [], paramsByCollection: {} };
    meta.collections = unique([...meta.collections, key]);
    const keys = row.params.filter(p => /^[A-Za-z_][\w-]*$/.test(p));
    meta.params = unique([...meta.params, ...keys]);
    meta.paramsByCollection[key] = unique([...(meta.paramsByCollection[key] ?? []), ...keys]);
  }
  collections[key] = { name, id, updatedAt, resources: unique(resources) };
}
// Store overrides only when the collection uses a subset of the route's query keys.
for (const meta of Object.values(routes)) {
  const overrides = Object.entries(meta.paramsByCollection).filter(([, keys]) => keys.length < meta.params.length);
  if (overrides.length) meta.paramsByCollection = sorted(Object.fromEntries(overrides));
  else delete meta.paramsByCollection;
}
const snapshot = { pages, collections: sorted(collections), routes: sorted(routes) };
const json = JSON.stringify(snapshot, null, 2) + '\n';
console.log(`${data.length} collections, ${Object.keys(pages).length} Kemenkes pages, ${Object.keys(routes).length} operations`);
if (process.argv.includes('--write')) await writeFile(target, json);
else {
  const current = JSON.parse(await readFile(target, 'utf8'));
  for (const [section, items] of Object.entries(snapshot)) {
    for (const key of unique([...Object.keys(items), ...Object.keys(current[section])])) {
      if (JSON.stringify(items[key]) === JSON.stringify(current[section][key])) continue;
      console.error(`Changed: ${section} / ${key}`);
      process.exitCode = 1;
    }
  }
}

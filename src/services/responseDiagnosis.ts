const authentication = {
  summary: 'Autentikasi ditolak.',
  nextSteps: ['Cocokkan environment dan Organization ID dengan kredensial di Portal SATUSEHAT. Periksa konfigurasi secara lokal.'],
};
const access = {
  summary: 'Server menolak akses.',
  nextSteps: ['Periksa cakupan akses fasyankes dan operasi yang diizinkan untuk kredensial tersebut.'],
};
const notFound = {
  summary: 'Endpoint atau resource tidak ditemukan.',
  nextSteps: ['Periksa base URL, method, path, dan environment. Untuk lookup berdasarkan ID, pastikan ID server berasal dari environment yang sama.'],
};
const validation = {
  summary: 'Server melaporkan masalah pada request.',
  nextSteps: ['Cocokkan kode issue dengan profil modul dan periksa payload sintetis dengan satusehat_validate_payload sebelum mencoba lagi.'],
};
const transient = {
  summary: 'Server membatasi request atau sedang mengalami gangguan.',
  nextSteps: ['Cek Retry-After jika tersedia. Pastikan status transaksi tulis sebelum mengirim ulang agar tidak membuat data duplikat.'],
};
const emptySearch = {
  summary: 'Pencarian tidak menemukan data yang cocok.',
  nextSteps: ['Periksa environment, jenis dan sistem identifier, serta filter lainnya sesuai dokumentasi resource. Cek status registrasi master data jika relevan.'],
};
const inspect = {
  summary: 'Respons belum cukup untuk menyimpulkan hasil akhir.',
  nextSteps: ['Periksa status HTTP, tipe respons, dan dokumentasi operasi yang dipanggil.'],
};
const success = { summary: 'Respons menunjukkan operasi selesai tanpa error yang terdeteksi.', nextSteps: [] };
const pending = { summary: 'Request diterima dan masih bisa diproses secara asinkron.', nextSteps: ['Periksa status pekerjaan melalui mekanisme yang ditentukan endpoint.'] };

type Finding = typeof inspect & { category: string };
const finding = (category: string, guidance: typeof inspect): Finding => ({ category, ...guidance });

function object(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
}

function array(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

const severities = new Set(['fatal', 'error', 'warning', 'information']);
const issueCodes = [
  'invalid', 'structure', 'required', 'value', 'invariant', 'security', 'login', 'unknown',
  'expired', 'forbidden', 'suppressed', 'processing', 'not-supported', 'duplicate', 'multiple-matches',
  'not-found', 'deleted', 'too-long', 'code-invalid', 'extension', 'too-costly', 'business-rule',
  'conflict', 'transient', 'lock-error', 'no-store', 'exception', 'timeout', 'incomplete',
  'throttled', 'informational',
];
const codes = new Set(issueCodes);

function issues(outcome: Record<string, unknown>) {
  if (outcome.resourceType !== 'OperationOutcome') return [];
  return array(outcome.issue).map((item, index) => {
    const issue = object(item);
    return {
      index,
      severity: typeof issue.severity === 'string' && severities.has(issue.severity) ? issue.severity : null,
      code: typeof issue.code === 'string' && codes.has(issue.code) ? issue.code : null,
    };
  });
}

function classify(status: number | undefined, body: Record<string, unknown>): Finding {
  if (status === 401) return finding('authentication', authentication);
  if (status === 403) return finding('access_denied', access);
  if (status === 404 || status === 410) return finding('not_found', notFound);
  if (status === 429 || (status !== undefined && status >= 500)) return finding('temporary_failure', transient);
  if (body.resourceType === 'OperationOutcome') {
    const errors = array(body.issue).map(object).filter(i => i.severity === 'error' || i.severity === 'fatal');
    if (errors.some(i => (i.code === 'login' || i.code === 'expired') ||
      /not able to be authenticated|client_id or client_secret combination/i.test(
        [object(i.details).text, i.diagnostics].filter(v => typeof v === 'string').join(' '),
      ))) return finding('authentication', authentication);
    if (errors.some(i => i.code === 'forbidden' || i.code === 'security')) return finding('access_denied', access);
    if (errors.some(i => i.code === 'not-found')) return finding('not_found', notFound);
    if (errors.some(i => i.code === 'throttled' || i.code === 'timeout' || i.code === 'transient')) {
      return finding('temporary_failure', transient);
    }
    if (errors.length) return finding('request_error', validation);
    if (status === undefined || status < 300) return finding('inspect', inspect);
  }
  if (status === 400 || status === 422) return finding('request_error', validation);
  if (status === 202) return finding('pending', pending);
  if (status !== undefined && status >= 200 && status < 300) return finding('success', success);
  return finding('inspect', inspect);
}

export function diagnoseSatusehatResponse(status: number | undefined, response: unknown) {
  const body = object(response);
  const overall = classify(status, body);
  const base = { httpStatus: status ?? null, issues: issues(body) };
  if (status !== undefined && (status < 200 || status >= 300 || status === 202)) return { ...base, ...overall };
  if (body.resourceType !== 'Bundle') return { ...base, ...overall };

  if (body.type === 'searchset') {
    const entries = array(body.entry).map(object);
    const searchIssues = entries.flatMap((entry, entryIndex) => issues(object(entry.resource))
      .map(issue => ({ ...issue, entryIndex })));
    if (searchIssues.some(i => i.severity === 'fatal' || i.severity === 'error')) {
      return { ...base, ...finding('search_error', validation), searchIssues };
    }
    const hasMatch = entries.some(entry => {
      const mode = object(entry.search).mode;
      const resource = object(entry.resource);
      return typeof resource.resourceType === 'string' && resource.resourceType !== 'OperationOutcome' &&
        (mode === undefined || mode === 'match');
    });
    const hasNext = array(body.link).some(link => object(link).relation === 'next');
    if (body.total === 0 && !hasMatch && !hasNext) {
      return { ...base, ...finding('no_match', emptySearch), searchIssues };
    }
    if (hasMatch) return { ...base, ...finding('search_match', success), searchIssues };
    return { ...base, ...finding('search_page_without_matches', {
      summary: 'Halaman ini tidak berisi kecocokan. Jumlah hasil keseluruhan bisa berbeda.',
      nextSteps: ['Periksa total dan tautan next pada respons lokal sebelum menyimpulkan pencarian kosong.'],
    }), searchIssues };
  }

  if (body.type === 'batch-response' || body.type === 'transaction-response') {
    const entries = array(body.entry).map((entry, index) => {
      const result = object(object(entry).response);
      const statusMatch = typeof result.status === 'string' && /^([1-5][0-9]{2})(?:\s|$)/.exec(result.status);
      const code = statusMatch ? Number(statusMatch[1]) : undefined;
      const outcome = object(result.outcome);
      return { index, httpStatus: code ?? null, ...classify(code, outcome), issues: issues(outcome) };
    });
    const failed = entries.filter(entry => (entry.httpStatus ?? 0) >= 400 ||
      !['success', 'pending', 'inspect'].includes(entry.category)).length;
    const unresolved = entries.filter(entry => entry.category === 'pending' || entry.category === 'inspect').length;
    const assessment = failed ? finding('bundle_errors', {
      summary: 'Ada entri Bundle yang gagal.',
      nextSteps: ['Lihat indeks entri yang gagal dan cocokkan dengan request asal. Verifikasi entri yang sudah berhasil sebelum mengulang pengiriman.'],
    }) : !entries.length || unresolved ? finding('bundle_incomplete', inspect) : finding('bundle_success', success);
    return { ...base, ...assessment, entries, failed, unresolved };
  }
  return { ...base, ...finding('inspect', inspect) };
}

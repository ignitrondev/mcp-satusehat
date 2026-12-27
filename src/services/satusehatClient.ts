import { matchesWriteTarget, validateSatusehatPayload } from './payloadValidator.js';
import type { SatusehatEnvConfig } from '../types/satusehat.js';

interface CachedToken {
  accessToken: string;
  expiresAtMs: number;
  organizationName?: string;
}

interface OAuthTokenResponse {
  access_token?: string;
  expires_in?: string | number;
  organization_name?: string;
}

export interface SatusehatApiResult {
  status: number;
  url: string;
  data: unknown;
}

const TOKEN_REFRESH_MARGIN_MS = 5 * 60 * 1_000;

// Keep IHS resource IDs usable, but avoid echoing lookup identifiers or search links.
function redactIdentifiers(key: string, value: unknown): unknown {
  if (/^(nik|nik[-_]ibu|access_token|client_secret)$/i.test(key)) return '[REDACTED]';
  if (typeof value === 'object' && value !== null && 'system' in value &&
      typeof value.system === 'string' && /\/id\/nik(-ibu)?$/.test(value.system)) {
    return { ...value, value: '[REDACTED]' };
  }
  if (typeof value !== 'string') return value;
  const clean = /^(url|fullUrl)$/i.test(key) ? value.split('?')[0]! : value;
  return clean.replace(/\b\d{16}\b/g, '[REDACTED]');
}

export class SatusehatClient {
  private readonly config: SatusehatEnvConfig;
  private cachedToken: CachedToken | null = null;

  constructor(config: SatusehatEnvConfig) {
    this.config = config;
  }

  public getConfig(): SatusehatEnvConfig {
    return this.config;
  }

  public isConfigured(): boolean {
    return Boolean(this.config.clientId && this.config.clientSecret);
  }

  private async request(url: URL, init: RequestInit, reviver?: typeof redactIdentifiers): Promise<{ status: number; data: unknown }> {
    const signal = AbortSignal.timeout(this.config.timeoutMs);
    let response: Response;
    let body: string;
    try {
      response = await fetch(url.toString(), { ...init, signal, redirect: 'error' });
      body = await response.text();
    } catch {
      throw new Error(signal.aborted ? 'Request SATUSEHAT timeout.' : 'Koneksi ke SATUSEHAT gagal.');
    }
    // Error bodies and parser exceptions may include credentials, NIK, or clinical data.
    if (!response.ok) {
      if (response.status === 401) this.cachedToken = null;
      throw new Error(`Request SATUSEHAT gagal (HTTP ${response.status}).`);
    }
    try {
      return { status: response.status, data: body ? JSON.parse(body, reviver) : null };
    } catch {
      throw new Error('Respons SATUSEHAT bukan JSON yang valid.');
    }
  }

  private async apiRequest(url: URL, method = 'GET', payload?: Record<string, unknown>): Promise<SatusehatApiResult> {
    const { accessToken } = await this.getAccessToken();
    const { status, data } = await this.request(url, {
      method,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/fhir+json, application/json',
        ...(payload && { 'Content-Type': 'application/json' }),
      },
      body: payload ? JSON.stringify(payload) : undefined,
    }, redactIdentifiers);
    const safePath = url.pathname.replace(/(\/fhir-r4\/v1\/[^/]+)\/.+$/, '$1/[id]');
    return { status, url: url.origin + safePath, data };
  }

  public async getAccessToken(forceRefresh = false): Promise<CachedToken> {
    if (!this.config.clientId || !this.config.clientSecret) {
      throw new Error(
        'Kredensial SATUSEHAT belum diset. Isi SATUSEHAT_CLIENT_ID & SATUSEHAT_CLIENT_SECRET di environment MCP (default SATUSEHAT_ENV=staging).',
      );
    }

    const now = Date.now();
    if (!forceRefresh && this.cachedToken && this.cachedToken.expiresAtMs - TOKEN_REFRESH_MARGIN_MS > now) {
      return this.cachedToken;
    }

    const url = `${this.config.baseUrls.oauth2}/accesstoken?grant_type=client_credentials`;
    const body = new URLSearchParams({
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
    });

    const { data } = await this.request(new URL(url), {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    const payload = data as OAuthTokenResponse | null;
    if (typeof payload?.access_token !== 'string' || !payload.access_token.trim()) {
      throw new Error('Respons OAuth2 SATUSEHAT tidak memuat access token.');
    }

    const expiresInSeconds = Number(payload.expires_in ?? 3599);
    this.cachedToken = {
      accessToken: payload.access_token,
      expiresAtMs: now + (Number.isFinite(expiresInSeconds) ? expiresInSeconds * 1000 : 3599_000),
      organizationName: payload.organization_name,
    };

    return this.cachedToken;
  }

  public async fhirGet(resourcePath: string, query?: Record<string, string>): Promise<SatusehatApiResult> {
    const sanitizedPath = resourcePath.startsWith('/') ? resourcePath : `/${resourcePath}`;
    if (!/^\/[A-Z][A-Za-z]+(?:\/[A-Za-z0-9.-]{1,64})?(?:\?[^#]*)?$/.test(sanitizedPath) ||
        /\/\.{1,2}(?:\?|$)/.test(sanitizedPath)) {
      throw new Error('resourcePath harus path relatif FHIR R4 seperti "/Patient" atau "/Encounter/123".');
    }

    const urlObj = new URL(`${this.config.baseUrls.fhirR4}${sanitizedPath}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        urlObj.searchParams.set(key, value);
      }
    }

    return this.apiRequest(urlObj);
  }

  public async fhirSandboxWrite(
    method: 'POST' | 'PUT',
    resourcePath: string,
    payload: Record<string, unknown>,
  ): Promise<SatusehatApiResult> {
    if (this.config.environment === 'production') {
      throw new Error('Operasi POST/PUT lewat MCP diblokir permanen di environment production demi keamanan data klinis.');
    }
    if (!this.config.allowSandboxWrite) {
      throw new Error('Write ke sandbox dinonaktifkan secara default. Set SATUSEHAT_ALLOW_SANDBOX_WRITE=true (hanya di staging/development) untuk menguji POST/PUT.');
    }

    const validation = validateSatusehatPayload(payload);
    if (!validation.valid || !validation.resourceType) {
      throw new Error(`Payload gagal validasi sebelum kirim:\n${JSON.stringify(validation.errors, null, 2)}`);
    }
    if (!matchesWriteTarget(method, resourcePath, validation.resourceType)) {
      throw new Error('Method dan resourcePath harus sesuai dengan resourceType. Gunakan POST / untuk Bundle.');
    }
    const path = resourcePath.startsWith('/') ? resourcePath : `/${resourcePath}`;
    return this.apiRequest(new URL(this.config.baseUrls.fhirR4 + path), method, payload);
  }

  public async searchKfa(params: {
    keyword?: string;
    productType: 'farmasi' | 'alkes';
    page: number;
    size: number;
  }): Promise<SatusehatApiResult> {
    const urlObj = new URL(`${this.config.baseUrls.kfaV2}/products/all`);
    urlObj.searchParams.set('page', String(params.page));
    urlObj.searchParams.set('size', String(params.size));
    urlObj.searchParams.set('product_type', params.productType);
    if (params.keyword?.trim()) {
      urlObj.searchParams.set('keyword', params.keyword.trim());
    }

    return this.apiRequest(urlObj);
  }

  public async getKfaDetail(kfaCode: string): Promise<SatusehatApiResult> {
    const code = kfaCode.trim();
    if (!code) {
      throw new Error('Kode KFA wajib diisi.');
    }
    const urlObj = new URL(`${this.config.baseUrls.kfaV2}/products`);
    urlObj.searchParams.set('identifier', 'kfa');
    urlObj.searchParams.set('code', code);

    return this.apiRequest(urlObj);
  }

  public async getConsent(patientIhsId: string): Promise<SatusehatApiResult> {
    const ihs = patientIhsId.trim();
    if (!ihs) {
      throw new Error('patient_ihs_id wajib diisi.');
    }
    const urlObj = new URL(`${this.config.baseUrls.consent}/Consent`);
    urlObj.searchParams.set('patient_id', ihs);

    return this.apiRequest(urlObj);
  }
}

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

  private async fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.config.timeoutMs);

    try {
      return await fetch(url, { ...init, signal: controller.signal });
    } catch (error: unknown) {
      const detail = error instanceof Error ? error.message : String(error);
      throw new Error(`HTTP request ke SATUSEHAT gagal (${url}): ${detail}`);
    } finally {
      clearTimeout(timer);
    }
  }

  private async parseResponseBody(response: Response): Promise<unknown> {
    const text = await response.text();
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return text;
    }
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

    const response = await this.fetchWithTimeout(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    });

    const payload = (await response.json()) as OAuthTokenResponse;
    if (!response.ok || !payload.access_token) {
      throw new Error(`Gagal mengambil OAuth2 token SATUSEHAT (HTTP ${response.status}): ${JSON.stringify(payload)}`);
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
    if (sanitizedPath.includes('..') || sanitizedPath.includes('://')) {
      throw new Error('resourcePath harus path relatif FHIR R4 seperti "/Patient" atau "/Encounter/123".');
    }

    const token = await this.getAccessToken();
    const urlObj = new URL(`${this.config.baseUrls.fhirR4}${sanitizedPath}`);
    if (query) {
      for (const [key, value] of Object.entries(query)) {
        urlObj.searchParams.set(key, value);
      }
    }

    const response = await this.fetchWithTimeout(urlObj.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token.accessToken}`,
        Accept: 'application/fhir+json, application/json',
      },
    });

    return {
      status: response.status,
      url: urlObj.toString(),
      data: await this.parseResponseBody(response),
    };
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

    const sanitizedPath = resourcePath.startsWith('/') ? resourcePath : `/${resourcePath}`;
    if (sanitizedPath.includes('..') || sanitizedPath.includes('://')) {
      throw new Error('resourcePath harus path relatif FHIR R4.');
    }

    const token = await this.getAccessToken();
    const url = `${this.config.baseUrls.fhirR4}${sanitizedPath}`;
    const response = await this.fetchWithTimeout(url, {
      method,
      headers: {
        Authorization: `Bearer ${token.accessToken}`,
        'Content-Type': 'application/json',
        Accept: 'application/fhir+json, application/json',
      },
      body: JSON.stringify(payload),
    });

    return {
      status: response.status,
      url,
      data: await this.parseResponseBody(response),
    };
  }

  public async searchKfa(params: {
    keyword?: string;
    productType: 'farmasi' | 'alkes';
    page: number;
    size: number;
  }): Promise<SatusehatApiResult> {
    const token = await this.getAccessToken();
    const urlObj = new URL(`${this.config.baseUrls.kfaV2}/products/all`);
    urlObj.searchParams.set('page', String(params.page));
    urlObj.searchParams.set('size', String(params.size));
    urlObj.searchParams.set('product_type', params.productType);
    if (params.keyword?.trim()) {
      urlObj.searchParams.set('keyword', params.keyword.trim());
    }

    const response = await this.fetchWithTimeout(urlObj.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token.accessToken}`,
        Accept: 'application/json',
      },
    });

    return {
      status: response.status,
      url: urlObj.toString(),
      data: await this.parseResponseBody(response),
    };
  }

  public async getKfaDetail(kfaCode: string): Promise<SatusehatApiResult> {
    const code = kfaCode.trim();
    if (!code) {
      throw new Error('Kode KFA wajib diisi.');
    }
    const token = await this.getAccessToken();
    const urlObj = new URL(`${this.config.baseUrls.kfaV2}/products`);
    urlObj.searchParams.set('identifier', 'kfa');
    urlObj.searchParams.set('code', code);

    const response = await this.fetchWithTimeout(urlObj.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token.accessToken}`,
        Accept: 'application/json',
      },
    });

    return {
      status: response.status,
      url: urlObj.toString(),
      data: await this.parseResponseBody(response),
    };
  }

  public async getConsent(patientIhsId: string): Promise<SatusehatApiResult> {
    const ihs = patientIhsId.trim();
    if (!ihs) {
      throw new Error('patient_ihs_id wajib diisi.');
    }
    const token = await this.getAccessToken();
    const urlObj = new URL(`${this.config.baseUrls.consent}/Consent`);
    urlObj.searchParams.set('patient_id', ihs);

    const response = await this.fetchWithTimeout(urlObj.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token.accessToken}`,
        Accept: 'application/json',
      },
    });

    return {
      status: response.status,
      url: urlObj.toString(),
      data: await this.parseResponseBody(response),
    };
  }
}

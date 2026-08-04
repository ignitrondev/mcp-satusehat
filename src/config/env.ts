import type { SatusehatEnvConfig, SatusehatEnvironment } from '../types/satusehat.js';

const BASE_DOMAINS: Record<SatusehatEnvironment, string> = {
  development: 'https://api-satusehat-dev.dto.kemkes.go.id',
  staging: 'https://api-satusehat-stg.dto.kemkes.go.id',
  production: 'https://api-satusehat.kemkes.go.id',
};

const DEFAULT_TIMEOUT_MS = 15_000;

function resolveEnvironment(raw: string | undefined): SatusehatEnvironment {
  const normalized = raw?.trim().toLowerCase();
  if (normalized === 'production' || normalized === 'prod') {
    return 'production';
  }
  if (normalized === 'development' || normalized === 'dev') {
    return 'development';
  }
  return 'staging';
}

function parseTimeoutMs(raw: string | undefined): number {
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 1_000 || parsed > 120_000) {
    return DEFAULT_TIMEOUT_MS;
  }
  return Math.floor(parsed);
}

function normalizeOptional(raw: string | undefined): string | null {
  const trimmed = raw?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : null;
}

export function loadSatusehatConfig(env: NodeJS.ProcessEnv = process.env): SatusehatEnvConfig {
  const environment = resolveEnvironment(env.SATUSEHAT_ENV);
  const host = BASE_DOMAINS[environment];
  const allowSandboxWrite =
    environment !== 'production' && env.SATUSEHAT_ALLOW_SANDBOX_WRITE?.trim().toLowerCase() === 'true';

  return {
    environment,
    organizationId: normalizeOptional(env.SATUSEHAT_ORG_ID),
    clientId: normalizeOptional(env.SATUSEHAT_CLIENT_ID),
    clientSecret: normalizeOptional(env.SATUSEHAT_CLIENT_SECRET),
    allowSandboxWrite,
    timeoutMs: parseTimeoutMs(env.SATUSEHAT_TIMEOUT_MS),
    baseUrls: {
      oauth2: `${host}/oauth2/v1`,
      fhirR4: `${host}/fhir-r4/v1`,
      kfaV2: `${host}/kfa-v2`,
      consent: `${host}/consent/v1`,
      kyc: `${host}/kyc/v1`,
    },
  };
}

export function summarizeConfigSafely(config: SatusehatEnvConfig): Record<string, unknown> {
  return {
    environment: config.environment,
    organizationIdConfigured: Boolean(config.organizationId),
    organizationIdPreview: config.organizationId ? `${config.organizationId.slice(0, 6)}***` : null,
    clientIdConfigured: Boolean(config.clientId),
    clientSecretConfigured: Boolean(config.clientSecret),
    liveApiReady: Boolean(config.clientId && config.clientSecret),
    sandboxWriteEnabled: config.allowSandboxWrite,
    timeoutMs: config.timeoutMs,
    baseUrls: config.baseUrls,
  };
}

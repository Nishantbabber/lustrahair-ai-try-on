import type { TenantConfig, TenantCurrency, TenantShade } from "@/types/tenant";
import type { Database } from "@/types/database";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isValidTenantIdentifier } from "./constants";

export { isKnownTenant, isValidTenantIdentifier, KNOWN_TENANTS } from "./constants";

export const DEFAULT_CONSENT_CHECKBOX_TEXT =
  "I consent to my photo being processed by AI to generate this preview. My photo is processed in memory, is not stored on our servers, and is not used by us to train any model.";

export const DEFAULT_PER_IP_PER_HOUR = 5;

export const DEFAULT_TENANT_CURRENCY: TenantCurrency = {
  symbol: "$",
  code: "USD",
  locale: "en-US",
};

export const DEFAULT_TENANT_SHADES: TenantShade[] = [
  { id: "natural-black", name: "Natural Black", hex: "#1a1410" },
  { id: "espresso", name: "Espresso", hex: "#3d2314" },
  { id: "chestnut", name: "Chestnut", hex: "#6b3a2a" },
  { id: "honey-blonde", name: "Honey Blonde", hex: "#c9a66b" },
];

/**
 * Maximum in-memory cache TTL (60 seconds).
 * Note: This cache is per server process/instance and is NOT a distributed cache.
 */
export const TENANT_CACHE_TTL_MS = 60_000;

/**
 * Maximum number of tenant entries retained in the per-process cache.
 */
export const MAX_TENANT_CACHE_ENTRIES = 100;

export type TenantSupabaseClient = Pick<SupabaseClient<Database>, "from">;

export class TenantDatabaseError extends Error {
  readonly code = "TENANT_DATABASE_ERROR" as const;

  constructor(message = "Failed to load tenant configuration.", options?: ErrorOptions) {
    super(message, options);
    this.name = "TenantDatabaseError";
  }
}

export function isTenantDatabaseError(err: unknown): err is TenantDatabaseError {
  return err instanceof TenantDatabaseError;
}

export function applyTenantDefaults(config: TenantConfig): TenantConfig {
  const currency = config.currency?.code
    ? config.currency
    : DEFAULT_TENANT_CURRENCY;
  const shades =
    Array.isArray(config.shades) && config.shades.length > 0
      ? config.shades
      : DEFAULT_TENANT_SHADES;

  return {
    ...config,
    copy: {
      ...config.copy,
      consentCheckboxText:
        config.copy.consentCheckboxText?.trim() || DEFAULT_CONSENT_CHECKBOX_TEXT,
    },
    currency,
    shades,
    limits: {
      perIpPerHour:
        config.limits?.perIpPerHour && config.limits.perIpPerHour > 0
          ? config.limits.perIpPerHour
          : DEFAULT_PER_IP_PER_HOUR,
    },
  };
}

interface TenantCacheEntry {
  tenantId: string;
  config: TenantConfig;
  configVersion: number;
  expiresAt: number;
}

/**
 * Per-process in-memory cache keyed by `<tenantId>:v<configVersion>`, with a
 * pointer from `<tenantId>` to its latest cached `configVersion`.
 * Not a distributed cache; entries expire after TENANT_CACHE_TTL_MS (60s)
 * and are bounded by MAX_TENANT_CACHE_ENTRIES.
 */
const tenantCache = new Map<string, TenantCacheEntry>();
const latestVersionByTenant = new Map<string, number>();

function makeCacheKey(tenantId: string, configVersion: number): string {
  return `${tenantId}:v${configVersion}`;
}

export function clearTenantCache(): void {
  tenantCache.clear();
  latestVersionByTenant.clear();
}

export function getTenantCacheSize(): number {
  return tenantCache.size;
}

function deleteCacheEntry(key: string, entry: TenantCacheEntry): void {
  tenantCache.delete(key);
  if (latestVersionByTenant.get(entry.tenantId) === entry.configVersion) {
    latestVersionByTenant.delete(entry.tenantId);
  }
}

function pruneTenantCache(now: number, keyToKeep?: string): void {
  // 1. Remove all expired entries first
  for (const [key, entry] of tenantCache.entries()) {
    if (now >= entry.expiresAt) {
      deleteCacheEntry(key, entry);
    }
  }

  // 2. Enforce bounded cache capacity by evicting oldest entries (Map insertion order)
  const targetSize =
    keyToKeep && !tenantCache.has(keyToKeep)
      ? MAX_TENANT_CACHE_ENTRIES - 1
      : MAX_TENANT_CACHE_ENTRIES;

  for (const [key, entry] of tenantCache.entries()) {
    if (tenantCache.size <= targetSize) {
      break;
    }
    if (key !== keyToKeep) {
      deleteCacheEntry(key, entry);
    }
  }
}

function getCachedTenantConfig(tenantId: string, now: number): TenantConfig | null {
  const version = latestVersionByTenant.get(tenantId);
  if (version === undefined) {
    return null;
  }

  const key = makeCacheKey(tenantId, version);
  const entry = tenantCache.get(key);
  if (!entry) {
    latestVersionByTenant.delete(tenantId);
    return null;
  }

  if (now >= entry.expiresAt) {
    deleteCacheEntry(key, entry);
    return null;
  }

  return entry.config;
}

function setCachedTenantConfig(
  tenantId: string,
  configVersion: number,
  config: TenantConfig,
  now: number
): void {
  const previousVersion = latestVersionByTenant.get(tenantId);
  if (previousVersion !== undefined) {
    const previousKey = makeCacheKey(tenantId, previousVersion);
    const previousEntry = tenantCache.get(previousKey);

    // Never regress to an older config version if a newer non-expired entry is cached
    if (previousEntry && now < previousEntry.expiresAt && configVersion < previousVersion) {
      return;
    }

    if (previousVersion !== configVersion) {
      tenantCache.delete(previousKey);
    }
  }

  const key = makeCacheKey(tenantId, configVersion);
  pruneTenantCache(now, key);

  tenantCache.set(key, {
    tenantId,
    config,
    configVersion,
    expiresAt: now + TENANT_CACHE_TTL_MS,
  });
  latestVersionByTenant.set(tenantId, configVersion);
}

let testSupabaseClientOverride: TenantSupabaseClient | null = null;

/**
 * Test-only hook to inject a mocked Supabase client without importing `server-only`.
 */
export function setTenantSupabaseClientForTesting(
  client: TenantSupabaseClient | null
): void {
  testSupabaseClientOverride = client;
}

async function resolveSupabaseClient(
  overrideClient?: TenantSupabaseClient
): Promise<TenantSupabaseClient> {
  if (overrideClient) {
    return overrideClient;
  }
  if (testSupabaseClientOverride) {
    return testSupabaseClientOverride;
  }
  try {
    const { getSupabaseServerClient } = await import("@/lib/supabase/server");
    return getSupabaseServerClient();
  } catch (err) {
    throw new TenantDatabaseError(
      "Unable to initialize Supabase server client.",
      { cause: err }
    );
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validateTenantConfig(
  rawConfig: unknown,
  rowId: string,
  expectedId: string
): TenantConfig {
  if (!isPlainObject(rawConfig)) {
    throw new TenantDatabaseError(
      "Invalid tenant configuration: config must be an object."
    );
  }

  const configId = rawConfig.id;
  if (typeof configId !== "string" || configId.toLowerCase().trim() !== rowId) {
    throw new TenantDatabaseError(
      `Invalid tenant configuration: config.id mismatch (expected "${rowId}").`
    );
  }

  if (rowId.toLowerCase().trim() !== expectedId) {
    throw new TenantDatabaseError(
      `Invalid tenant configuration: row id mismatch (expected "${expectedId}").`
    );
  }

  if (
    typeof rawConfig.brandName !== "string" ||
    !isPlainObject(rawConfig.theme) ||
    !isPlainObject(rawConfig.copy) ||
    !Array.isArray(rawConfig.styles)
  ) {
    throw new TenantDatabaseError(
      "Invalid tenant configuration: missing required tenant fields."
    );
  }

  return rawConfig as unknown as TenantConfig;
}

/**
 * Resolves a candidate tenant identifier from a Host header and optional URL query parameters.
 * Requirements:
 * - Validate tenant ID syntax strictly.
 * - Return null for invalid tenant IDs.
 * - Do NOT interpret *.vercel.app hostnames as tenant IDs.
 */
export function resolveTenantId(
  hostHeader?: string | null,
  searchParams?: URLSearchParams | null
): string | null {
  // 1. Check query param
  if (searchParams && searchParams.has("tenant")) {
    const fromQuery = searchParams.get("tenant")?.toLowerCase().trim();
    if (fromQuery && isValidTenantIdentifier(fromQuery)) {
      return fromQuery;
    }
    return null;
  }

  // 2. Check host / subdomain
  if (hostHeader) {
    const cleanHost = hostHeader.split(":")[0].toLowerCase().trim();

    // Do NOT interpret vercel.app or any *.vercel.app hostnames as tenant IDs
    if (cleanHost === "vercel.app" || cleanHost.endsWith(".vercel.app")) {
      return "default";
    }

    const parts = cleanHost.split(".");

    // e.g. aurasalon.domain.com -> 3 parts, subdomain is aurasalon
    // e.g. aurasalon.localhost -> 2 parts, subdomain is aurasalon
    if (parts.length >= 2) {
      const candidate = parts[0];
      // Exclude common non-tenant prefixes like 'www', 'app', 'api', 'localhost', '127'
      if (
        candidate !== "www" &&
        candidate !== "app" &&
        candidate !== "api" &&
        candidate !== "localhost" &&
        candidate !== "127"
      ) {
        if (isValidTenantIdentifier(candidate)) {
          return candidate;
        }
        return null;
      }
    }
  }

  return "default";
}

export interface GetTenantConfigOptions {
  supabaseClient?: TenantSupabaseClient;
  now?: number;
}

/**
 * Loads an active tenant configuration from `public.tenants` in Supabase.
 * - Returns `null` when the tenant ID is syntactically invalid, the row does not exist,
 *   or `is_active` is false.
 * - Throws `TenantDatabaseError` on Supabase connection/query failures or invalid config data.
 * - Never falls back to local JSON files or a default tenant on failure.
 */
export async function getTenantConfig(
  tenantId: string,
  options?: GetTenantConfigOptions
): Promise<TenantConfig | null> {
  if (!tenantId || !isValidTenantIdentifier(tenantId)) {
    return null;
  }

  const safeId = tenantId.toLowerCase().trim();
  const now = options?.now ?? Date.now();

  const cached = getCachedTenantConfig(safeId, now);
  if (cached) {
    return cached;
  }

  const supabase = await resolveSupabaseClient(options?.supabaseClient);

  let data: {
    id: string;
    config: unknown;
    config_version: number;
    is_active: boolean;
  } | null = null;
  let error: unknown = null;

  try {
    const response = await supabase
      .from("tenants")
      .select("id, config, config_version, is_active")
      .eq("id", safeId)
      .maybeSingle();

    data = response.data;
    error = response.error;
  } catch (err) {
    console.error(`[TENANT_LOADER] Supabase query threw for tenant "${safeId}".`);
    throw new TenantDatabaseError(
      "Failed to query tenant configuration from Supabase.",
      { cause: err }
    );
  }

  if (error) {
    console.error(`[TENANT_LOADER] Supabase query error for tenant "${safeId}".`);
    throw new TenantDatabaseError(
      "Failed to load tenant configuration from Supabase.",
      { cause: error }
    );
  }

  if (!data || data.is_active !== true) {
    return null;
  }

  const validated = validateTenantConfig(data.config, data.id, safeId);
  const configWithDefaults = applyTenantDefaults(validated);
  const configVersion =
    typeof data.config_version === "number" && Number.isInteger(data.config_version)
      ? data.config_version
      : 1;

  setCachedTenantConfig(safeId, configVersion, configWithDefaults, now);
  return configWithDefaults;
}

/**
 * Strips internal and sensitive configuration from TenantConfig before passing to client components.
 * Removes:
 * - aiInstruction from styles and shades
 * - monthlyTryOnLimit
 * - limits
 */
export function sanitizeTenantForClient(tenant: TenantConfig): TenantConfig {
  return {
    id: tenant.id,
    brandName: tenant.brandName,
    logo: tenant.logo,
    theme: tenant.theme,
    copy: tenant.copy,
    currency: tenant.currency,
    featureFlags: tenant.featureFlags,
    shades: tenant.shades.map((shade) => ({
      id: shade.id,
      name: shade.name,
      hex: shade.hex,
      category: shade.category,
      order: shade.order,
      // aiInstruction is omitted
    })),
    styles: tenant.styles.map((style) => ({
      id: style.id,
      name: style.name,
      category: style.category,
      length: style.length,
      description: style.description,
      referenceImage: style.referenceImage,
      previewImage: style.previewImage,
      demoResultImage: style.demoResultImage,
      stylistRecommendation: style.stylistRecommendation,
      productId: style.productId,
      productUrlTemplate: style.productUrlTemplate,
      price: style.price,
      shadeIds: style.shadeIds,
      colorOnly: style.colorOnly,
      // aiInstruction is omitted
    })),
    // monthlyTryOnLimit and limits are omitted
  };
}

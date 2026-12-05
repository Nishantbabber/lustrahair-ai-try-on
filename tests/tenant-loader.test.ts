import { test, describe, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import defaultJson from "../tenants/default.json" with { type: "json" };
import auraJson from "../tenants/aurasalon.json" with { type: "json" };
import {
  clearTenantCache,
  getTenantCacheSize,
  getTenantConfig,
  isTenantDatabaseError,
  MAX_TENANT_CACHE_ENTRIES,
  setTenantSupabaseClientForTesting,
  TENANT_CACHE_TTL_MS,
  TenantDatabaseError,
  type TenantSupabaseClient,
} from "../src/lib/tenant/loader";
import { middleware } from "../src/middleware";
import { POST as tryOnHandler } from "../src/app/api/try-on/route";

interface MockTenantRow {
  id: string;
  config: unknown;
  config_version: number;
  is_active: boolean;
}

function createMockSupabase(options: {
  rows?: Record<string, MockTenantRow>;
  error?: unknown;
  throwError?: Error;
  onQuery?: (tenantId: string) => void;
}): TenantSupabaseClient {
  return {
    from(table: string) {
      assert.equal(table, "tenants");
      return {
        select() {
          return {
            eq(_col: string, id: string) {
              return {
                async maybeSingle() {
                  options.onQuery?.(id);
                  if (options.throwError) {
                    throw options.throwError;
                  }
                  if (options.error) {
                    return { data: null, error: options.error };
                  }
                  const row = options.rows?.[id] ?? null;
                  return { data: row, error: null };
                },
              };
            },
          };
        },
      };
    },
  } as unknown as TenantSupabaseClient;
}

describe("Supabase-backed Tenant Loader", () => {
  beforeEach(() => {
    clearTenantCache();
    setTenantSupabaseClientForTesting(null);
  });

  afterEach(() => {
    clearTenantCache();
    setTenantSupabaseClientForTesting(null);
  });

  test("loads existing 'default' tenant from Supabase", async () => {
    const client = createMockSupabase({
      rows: {
        default: {
          id: "default",
          config: defaultJson,
          config_version: 1,
          is_active: true,
        },
      },
    });

    const tenant = await getTenantConfig("default", { supabaseClient: client });
    assert.ok(tenant);
    assert.equal(tenant.id, "default");
    assert.equal(tenant.brandName, "LustraHair");
    assert.equal(tenant.monthlyTryOnLimit, 500);
  });

  test("loads existing 'aurasalon' tenant from Supabase", async () => {
    const client = createMockSupabase({
      rows: {
        aurasalon: {
          id: "aurasalon",
          config: auraJson,
          config_version: 1,
          is_active: true,
        },
      },
    });

    const tenant = await getTenantConfig("aurasalon", { supabaseClient: client });
    assert.ok(tenant);
    assert.equal(tenant.id, "aurasalon");
    assert.equal(tenant.brandName, "Aura Salon & Studio");
    assert.equal(tenant.monthlyTryOnLimit, 250);
  });

  test("returns null (not found) when a valid tenant ID is absent from database", async () => {
    const client = createMockSupabase({ rows: {} });
    const tenant = await getTenantConfig("unknown-salon", { supabaseClient: client });
    assert.equal(tenant, null);
  });

  test("returns null (not found) when tenant exists but is_active is false", async () => {
    const client = createMockSupabase({
      rows: {
        aurasalon: {
          id: "aurasalon",
          config: auraJson,
          config_version: 1,
          is_active: false,
        },
      },
    });

    const tenant = await getTenantConfig("aurasalon", { supabaseClient: client });
    assert.equal(tenant, null);
  });

  test("throws TenantDatabaseError on Supabase query error and never falls back to JSON", async () => {
    const client = createMockSupabase({
      error: { message: "connection refused", code: "08006" },
    });

    await assert.rejects(
      () => getTenantConfig("default", { supabaseClient: client }),
      (err: unknown) => {
        assert.ok(isTenantDatabaseError(err));
        assert.equal((err as TenantDatabaseError).code, "TENANT_DATABASE_ERROR");
        return true;
      }
    );
  });

  test("throws TenantDatabaseError when Supabase client throws and never falls back to JSON", async () => {
    const client = createMockSupabase({
      throwError: new Error("ECONNRESET"),
    });

    await assert.rejects(
      () => getTenantConfig("default", { supabaseClient: client }),
      (err: unknown) => isTenantDatabaseError(err)
    );
  });

  test("rejects config when config.id mismatches database row id", async () => {
    const mismatchedConfig = { ...auraJson, id: "other-tenant" };
    const client = createMockSupabase({
      rows: {
        aurasalon: {
          id: "aurasalon",
          config: mismatchedConfig,
          config_version: 1,
          is_active: true,
        },
      },
    });

    await assert.rejects(
      () => getTenantConfig("aurasalon", { supabaseClient: client }),
      (err: unknown) => {
        assert.ok(isTenantDatabaseError(err));
        assert.match((err as Error).message, /config\.id mismatch/);
        return true;
      }
    );
  });

  test("cache returns valid cached config within TTL without re-querying", async () => {
    let queryCount = 0;
    const client = createMockSupabase({
      rows: {
        default: {
          id: "default",
          config: defaultJson,
          config_version: 1,
          is_active: true,
        },
      },
      onQuery: () => {
        queryCount += 1;
      },
    });

    const t0 = 1_000_000;
    const first = await getTenantConfig("default", { supabaseClient: client, now: t0 });
    const second = await getTenantConfig("default", {
      supabaseClient: client,
      now: t0 + TENANT_CACHE_TTL_MS - 1,
    });

    assert.ok(first);
    assert.ok(second);
    assert.equal(first.id, second.id);
    assert.equal(queryCount, 1);
  });

  test("cache expires after TTL and re-queries Supabase", async () => {
    let queryCount = 0;
    const client = createMockSupabase({
      rows: {
        default: {
          id: "default",
          config: defaultJson,
          config_version: 1,
          is_active: true,
        },
      },
      onQuery: () => {
        queryCount += 1;
      },
    });

    const t0 = 1_000_000;
    await getTenantConfig("default", { supabaseClient: client, now: t0 });
    await getTenantConfig("default", {
      supabaseClient: client,
      now: t0 + TENANT_CACHE_TTL_MS,
    });

    assert.equal(queryCount, 2);
  });

  test("different tenant IDs do not share cache entries", async () => {
    const client = createMockSupabase({
      rows: {
        default: {
          id: "default",
          config: defaultJson,
          config_version: 1,
          is_active: true,
        },
        aurasalon: {
          id: "aurasalon",
          config: auraJson,
          config_version: 1,
          is_active: true,
        },
      },
    });

    const def = await getTenantConfig("default", { supabaseClient: client, now: 1000 });
    const aura = await getTenantConfig("aurasalon", { supabaseClient: client, now: 1000 });

    assert.equal(def?.id, "default");
    assert.equal(def?.brandName, "LustraHair");
    assert.equal(aura?.id, "aurasalon");
    assert.equal(aura?.brandName, "Aura Salon & Studio");
  });

  test("does not cache database errors or not-found/inactive results", async () => {
    let shouldFail = true;
    const client: TenantSupabaseClient = {
      from() {
        return {
          select() {
            return {
              eq(_col: string, id: string) {
                return {
                  async maybeSingle() {
                    if (shouldFail) {
                      return { data: null, error: { message: "transient failure" } };
                    }
                    if (id === "default") {
                      return {
                        data: {
                          id: "default",
                          config: defaultJson,
                          config_version: 1,
                          is_active: true,
                        },
                        error: null,
                      };
                    }
                    return { data: null, error: null };
                  },
                };
              },
            };
          },
        };
      },
    } as unknown as TenantSupabaseClient;

    await assert.rejects(() =>
      getTenantConfig("default", { supabaseClient: client, now: 1000 })
    );

    shouldFail = false;
    const recovered = await getTenantConfig("default", { supabaseClient: client, now: 1001 });
    assert.equal(recovered?.id, "default");

    const missing = await getTenantConfig("missing-tenant", { supabaseClient: client, now: 1002 });
    assert.equal(missing, null);
  });

  test("older in-flight response cannot overwrite newer cached config version", async () => {
    let resolveOlder!: (value: { data: MockTenantRow; error: null }) => void;
    const olderPromise = new Promise<{ data: MockTenantRow; error: null }>((resolve) => {
      resolveOlder = resolve;
    });

    let callIndex = 0;
    const v1Config = { ...auraJson, brandName: "Aura v1" };
    const v2Config = { ...auraJson, brandName: "Aura v2" };

    const client = {
      from() {
        return {
          select() {
            return {
              eq() {
                return {
                  maybeSingle() {
                    callIndex += 1;
                    if (callIndex === 1) {
                      return olderPromise;
                    }
                    return Promise.resolve({
                      data: {
                        id: "aurasalon",
                        config: v2Config,
                        config_version: 2,
                        is_active: true,
                      },
                      error: null,
                    });
                  },
                };
              },
            };
          },
        };
      },
    } as unknown as TenantSupabaseClient;

    // 1. Older version request starts
    const olderReq = getTenantConfig("aurasalon", { supabaseClient: client, now: 1000 });

    // 2. Newer version request completes and caches version 2
    const newerResult = await getTenantConfig("aurasalon", {
      supabaseClient: client,
      now: 1001,
    });
    assert.equal(newerResult?.brandName, "Aura v2");

    // 3. Older version request completes afterward
    resolveOlder({
      data: {
        id: "aurasalon",
        config: v1Config,
        config_version: 1,
        is_active: true,
      },
      error: null,
    });
    await olderReq;

    // 4. Subsequent lookup must still return version 2 without re-querying
    const afterResult = await getTenantConfig("aurasalon", {
      supabaseClient: client,
      now: 1002,
    });
    assert.equal(afterResult?.brandName, "Aura v2");
    assert.equal(callIndex, 2);
  });

  test("prunes expired entries on write and bounds cache size to MAX_TENANT_CACHE_ENTRIES", async () => {
    const client = {
      from() {
        return {
          select() {
            return {
              eq(_col: string, id: string) {
                return {
                  async maybeSingle() {
                    return {
                      data: {
                        id,
                        config: { ...defaultJson, id, brandName: `Brand ${id}` },
                        config_version: 1,
                        is_active: true,
                      },
                      error: null,
                    };
                  },
                };
              },
            };
          },
        };
      },
    } as unknown as TenantSupabaseClient;

    // Fill cache with entries that will expire
    for (let i = 0; i < 10; i++) {
      await getTenantConfig(`expired-${i}`, { supabaseClient: client, now: 1000 });
    }
    assert.equal(getTenantCacheSize(), 10);

    // Writing after TTL expires should prune all 10 expired entries
    await getTenantConfig("fresh-tenant", {
      supabaseClient: client,
      now: 1000 + TENANT_CACHE_TTL_MS,
    });
    assert.equal(getTenantCacheSize(), 1);

    // Writing more than MAX_TENANT_CACHE_ENTRIES within TTL should stay bounded
    const baseNow = 500_000;
    for (let i = 0; i < MAX_TENANT_CACHE_ENTRIES + 15; i++) {
      await getTenantConfig(`tenant-${i}`, { supabaseClient: client, now: baseNow });
    }
    assert.equal(getTenantCacheSize(), MAX_TENANT_CACHE_ENTRIES);
  });
});

describe("API Route Tenant Error Mapping", () => {
  beforeEach(() => {
    clearTenantCache();
    setTenantSupabaseClientForTesting(null);
  });

  afterEach(() => {
    clearTenantCache();
    setTenantSupabaseClientForTesting(null);
  });

  test("returns 503 SERVICE_UNAVAILABLE without raw error details on Supabase failure", async () => {
    setTenantSupabaseClientForTesting(
      createMockSupabase({
        error: { message: "secret internal postgres connection string" },
      })
    );

    const req = new NextRequest("http://localhost:3000/api/try-on", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-tenant-id": "default",
      },
      body: JSON.stringify({ consentGiven: false }),
    });

    const res = await tryOnHandler(req);
    assert.equal(res.status, 503);
    const data = await res.json();
    assert.equal(data.success, false);
    assert.equal(data.code, "SERVICE_UNAVAILABLE");
    assert.ok(!JSON.stringify(data).includes("secret internal postgres"));
  });

  test("returns 404 NOT_FOUND when tenant is inactive in Supabase", async () => {
    setTenantSupabaseClientForTesting(
      createMockSupabase({
        rows: {
          aurasalon: {
            id: "aurasalon",
            config: auraJson,
            config_version: 1,
            is_active: false,
          },
        },
      })
    );

    const req = new NextRequest("http://localhost:3000/api/try-on", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-tenant-id": "aurasalon",
      },
      body: JSON.stringify({ consentGiven: false }),
    });

    const res = await tryOnHandler(req);
    assert.equal(res.status, 404);
    const data = await res.json();
    assert.equal(data.code, "NOT_FOUND");
  });
});

describe("Middleware Tenant Resolution (No Supabase Queries)", () => {
  test("does not query Supabase even when Supabase env vars are absent", () => {
    const prevUrl = process.env.SUPABASE_URL;
    const prevKey = process.env.SUPABASE_SECRET_KEY;
    delete process.env.SUPABASE_URL;
    delete process.env.SUPABASE_SECRET_KEY;

    try {
      const req = new NextRequest("http://localhost:3000/try-on?tenant=aurasalon");
      const res = middleware(req);
      assert.equal(res.status, 200);
      assert.equal(res.headers.get("x-tenant-id"), "aurasalon");
    } finally {
      if (prevUrl !== undefined) process.env.SUPABASE_URL = prevUrl;
      if (prevKey !== undefined) process.env.SUPABASE_SECRET_KEY = prevKey;
    }
  });

  test("does not persist an unverified ?tenant=<unknown> candidate in a cookie", () => {
    const req = new NextRequest("http://localhost:3000/try-on?tenant=unverified-salon");
    const res = middleware(req);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-tenant-id"), "unverified-salon");
    assert.equal(res.cookies.get("x-tenant-id"), undefined);
  });

  test("client-supplied x-tenant-id cannot override the resolved tenant", () => {
    const req = new NextRequest("http://localhost:3000/api/try-on", {
      headers: {
        "x-tenant-id": "aurasalon",
      },
    });

    const res = middleware(req);
    assert.equal(res.headers.get("x-tenant-id"), "default");
  });

  test("does not persist an unverified subdomain candidate in a cookie", () => {
    const req = new NextRequest("http://unverified-salon.example.com/try-on", {
      headers: {
        host: "unverified-salon.example.com",
      },
    });

    const res = middleware(req);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-tenant-id"), "unverified-salon");
    assert.equal(res.cookies.get("x-tenant-id"), undefined);
  });
});

-- LustraHair — Phase 1B, Step 1: Initial Database Schema & Security
-- Server-side service-role access only. No customer-facing access, no storage buckets,
-- and no customer photos, base64 images, image URLs, or prompts stored in any table.

-- ============================================================================
-- A. tenants
-- Stores complete tenant configuration in `config` JSONB.
-- ============================================================================
CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY,
  config JSONB NOT NULL,
  config_version INTEGER NOT NULL DEFAULT 1,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tenants_is_active
  ON tenants (is_active);

-- ============================================================================
-- B. tenant_usage_monthly
-- Tracks monthly try-on usage per tenant (YYYY-MM).
-- ============================================================================
CREATE TABLE IF NOT EXISTS tenant_usage_monthly (
  tenant_id TEXT NOT NULL REFERENCES tenants(id),
  year_month TEXT NOT NULL,
  usage_count INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (tenant_id, year_month),
  CONSTRAINT chk_tenant_usage_monthly_non_negative
    CHECK (usage_count >= 0),
  CONSTRAINT chk_tenant_usage_monthly_year_month_format
    CHECK (year_month ~ '^\d{4}-(0[1-9]|1[0-2])$')
);

CREATE INDEX IF NOT EXISTS idx_tenant_usage_monthly_year_month
  ON tenant_usage_monthly (year_month);

-- ============================================================================
-- C. customer_sessions
-- Prepared for Phase 2 session tracking (hashed tokens and IP hashes only).
-- ============================================================================
CREATE TABLE IF NOT EXISTS customer_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT REFERENCES tenants(id),
  session_token_hash TEXT UNIQUE,
  client_ip_hash TEXT,
  successful_generations INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_customer_sessions_non_negative_generations
    CHECK (successful_generations >= 0)
);

CREATE INDEX IF NOT EXISTS idx_customer_sessions_tenant_created_at
  ON customer_sessions (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_customer_sessions_expires_at
  ON customer_sessions (expires_at);

-- ============================================================================
-- D. generation_records
-- Operational telemetry for try-on generations (no images, URLs, or prompts).
-- ============================================================================
CREATE TABLE IF NOT EXISTS generation_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT REFERENCES tenants(id),
  session_id UUID REFERENCES customer_sessions(id) ON DELETE SET NULL,
  mode TEXT,
  provider TEXT,
  processing_time_ms INTEGER,
  status TEXT,
  error_code TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_generation_records_mode
    CHECK (mode IS NULL OR mode IN ('style', 'color', 'both')),
  CONSTRAINT chk_generation_records_status
    CHECK (status IS NULL OR status IN ('pending', 'processing', 'succeeded', 'failed', 'cancelled')),
  CONSTRAINT chk_generation_records_processing_time_non_negative
    CHECK (processing_time_ms IS NULL OR processing_time_ms >= 0)
);

CREATE INDEX IF NOT EXISTS idx_generation_records_tenant_created_at
  ON generation_records (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_generation_records_session_id
  ON generation_records (session_id);

-- ============================================================================
-- E. consent_events
-- Audit log of customer consent decisions per tenant/session.
-- ============================================================================
CREATE TABLE IF NOT EXISTS consent_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id TEXT REFERENCES tenants(id),
  session_id UUID REFERENCES customer_sessions(id) ON DELETE SET NULL,
  consent_type TEXT NOT NULL,
  consent_given BOOLEAN NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_consent_events_tenant_created_at
  ON consent_events (tenant_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_consent_events_session_id
  ON consent_events (session_id);

-- ============================================================================
-- Row Level Security (RLS)
-- Enabled on every table with NO policies for `anon` or `authenticated`.
-- Only the server-side `service_role` (SUPABASE_SECRET_KEY) can access data.
-- ============================================================================
ALTER TABLE tenants ENABLE ROW LEVEL SECURITY;
ALTER TABLE tenant_usage_monthly ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE generation_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE consent_events ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Automatic updated_at triggers
-- Keeps `updated_at` current on UPDATE for `tenants` and `tenant_usage_monthly`.
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_tenants_set_updated_at ON tenants;
CREATE TRIGGER trg_tenants_set_updated_at
  BEFORE UPDATE ON tenants
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_tenant_usage_monthly_set_updated_at ON tenant_usage_monthly;
CREATE TRIGGER trg_tenant_usage_monthly_set_updated_at
  BEFORE UPDATE ON tenant_usage_monthly
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

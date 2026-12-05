# LustraHair Supabase Setup & Migrations

This directory contains SQL migrations for the LustraHair database foundation.

> **Note:** Migrations are applied manually via the Supabase Dashboard SQL Editor. Do not commit secrets or customer data.

## Applying the Migration

1. Open your Supabase project in the [Supabase Dashboard](https://supabase.com/dashboard).
2. Navigate to **SQL Editor** in the left sidebar and click **New query**.
3. Copy the entire contents of `supabase/migrations/001_phase1b_init.sql` into the editor.
4. Click **Run** to execute the migration.

## Tables Created

1. **`tenants`** — Stores complete tenant configuration objects in `config` (`JSONB`), along with `config_version`, `is_active`, and timestamps.
2. **`tenant_usage_monthly`** — Tracks monthly generation counts per tenant using a composite primary key `(tenant_id, year_month)` (`YYYY-MM`) and a non-negative `usage_count` constraint.
3. **`customer_sessions`** — Prepared for Phase 2 session tracking (`session_token_hash`, `client_ip_hash`, `successful_generations`, `expires_at`).
4. **`generation_records`** — Stores operational telemetry for try-on requests (`mode`, `provider`, `processing_time_ms`, `status`, `error_code`). No customer photos, base64 images, image URLs, or prompts are stored.
5. **`consent_events`** — Logs customer consent decisions (`consent_type`, `consent_given`) linked to tenants and optional sessions.

## Row Level Security (RLS)

Row Level Security is **enabled on all five tables** (`tenants`, `tenant_usage_monthly`, `customer_sessions`, `generation_records`, and `consent_events`), with **no policies** defined for `anon` or `authenticated` roles.

This ensures:
- Zero customer-facing or browser-side database access.
- All reads and writes must occur exclusively from Next.js server-side code using the Supabase secret (`service_role`) key, which bypasses RLS.

## Required Credentials

Configure the following environment variables in `.env.local` (for local development) and in your Vercel project settings (for deployments):

- `SUPABASE_URL` — Your Supabase project URL (e.g., `https://<project-ref>.supabase.co`).
- `SUPABASE_SECRET_KEY` — Your Supabase secret (`service_role`) API key.

**Important:** Never prefix these credentials with `NEXT_PUBLIC_`, and never import `src/lib/supabase/server.ts` in client components.

## Verifying Setup

After running `001_phase1b_init.sql` in the SQL Editor, run the following verification query in a new SQL Editor tab:

```sql
SELECT
  tablename,
  rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'tenants',
    'tenant_usage_monthly',
    'customer_sessions',
    'generation_records',
    'consent_events'
  )
ORDER BY tablename;
```

Confirm that:
1. All 5 tables appear in the result.
2. `rowsecurity` is `true` for every table.
3. Under **Authentication → Policies** in the Supabase Dashboard, none of the 5 tables have public (`anon` / `authenticated`) policies.
4. No Storage buckets were created.

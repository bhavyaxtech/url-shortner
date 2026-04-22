-- ============================================================
--  URL Shortener — PostgreSQL Schema
-- ============================================================

-- Create database (run this separately if needed):
-- CREATE DATABASE url_shortener;

-- URLs table
CREATE TABLE IF NOT EXISTS urls (
    id          BIGSERIAL     PRIMARY KEY,
    short_code  VARCHAR(20)   NOT NULL UNIQUE,
    original_url TEXT         NOT NULL,
    clicks      BIGINT        NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    expires_at  TIMESTAMPTZ   NULL               -- optional expiry
);

-- Index for fast short-code lookups (used on every redirect)
CREATE INDEX IF NOT EXISTS idx_urls_short_code ON urls (short_code);

-- Index to support "most clicked" queries
CREATE INDEX IF NOT EXISTS idx_urls_clicks ON urls (clicks DESC);

-- Auto-update updated_at on row change
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_urls_updated_at ON urls;
CREATE TRIGGER trg_urls_updated_at
    BEFORE UPDATE ON urls
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Click-log table (optional — keeps a per-visit audit trail)
CREATE TABLE IF NOT EXISTS click_logs (
    id          BIGSERIAL   PRIMARY KEY,
    url_id      BIGINT      NOT NULL REFERENCES urls(id) ON DELETE CASCADE,
    ip_address  INET        NULL,
    user_agent  TEXT        NULL,
    referer     TEXT        NULL,
    clicked_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_click_logs_url_id ON click_logs (url_id);

-- D1 database of the "família online" (cloud/worker.mjs). Apply with:
--   npx wrangler d1 execute task-day-hero --remote --file=schema.sql
CREATE TABLE IF NOT EXISTS families (
  id      TEXT PRIMARY KEY,   -- 8 characters, shown at the start of the invitation code (not secret)
  auth    TEXT NOT NULL,      -- SHA-256 of the token derived from the code
  created INTEGER NOT NULL,   -- ms since 1970
  touched INTEGER NOT NULL    -- last use; untouched for 400 days → erased by the cron
);
CREATE INDEX IF NOT EXISTS families_created ON families (created);
CREATE INDEX IF NOT EXISTS families_touched ON families (touched);

CREATE TABLE IF NOT EXISTS docs (
  family  TEXT NOT NULL,
  name    TEXT NOT NULL,      -- 'plan' or 'p_<profile id>'
  version INTEGER NOT NULL,
  data    TEXT NOT NULL,      -- encrypted by the app (AES-GCM); the server cannot read it
  updated INTEGER NOT NULL,
  PRIMARY KEY (family, name)
);

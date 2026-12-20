-- Apply after the baseline. The Prisma client continues to write telemetryJson.
ALTER TABLE public."attempt" ADD COLUMN IF NOT EXISTS "statedConfidence" text
  GENERATED ALWAYS AS ("telemetryJson"::jsonb ->> 'statedConfidence') STORED
  CHECK ("statedConfidence" IN ('low', 'medium', 'high'));

CREATE SCHEMA IF NOT EXISTS reroute_private;
REVOKE ALL ON SCHEMA reroute_private FROM PUBLIC;
CREATE TABLE IF NOT EXISTS reroute_private.questions (
  id text PRIMARY KEY,
  subject text NOT NULL,
  topic text NOT NULL,
  purpose text NOT NULL,
  content jsonb NOT NULL,
  CHECK (content ->> 'id' = id)
);
REVOKE ALL ON reroute_private.questions FROM PUBLIC;

-- Add tokenHash columns to verification/reset token tables (SHA-256 hex of plaintext token).
-- Safe additive migration: tokenHash NOT NULL after backfill; plaintext "token" column kept nullable
-- for one release, dropped in follow-up migration.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- email_verification_tokens
ALTER TABLE "email_verification_tokens" ADD COLUMN "tokenHash" VARCHAR(64);
UPDATE "email_verification_tokens"
SET "tokenHash" = encode(sha256("token"::bytea), 'hex')
WHERE "tokenHash" IS NULL;
ALTER TABLE "email_verification_tokens" ALTER COLUMN "tokenHash" SET NOT NULL;
CREATE UNIQUE INDEX "email_verification_tokens_tokenHash_key"
  ON "email_verification_tokens"("tokenHash");
ALTER TABLE "email_verification_tokens" ALTER COLUMN "token" DROP NOT NULL;

-- password_reset_tokens
ALTER TABLE "password_reset_tokens" ADD COLUMN "tokenHash" VARCHAR(64);
UPDATE "password_reset_tokens"
SET "tokenHash" = encode(sha256("token"::bytea), 'hex')
WHERE "tokenHash" IS NULL;
ALTER TABLE "password_reset_tokens" ALTER COLUMN "tokenHash" SET NOT NULL;
CREATE UNIQUE INDEX "password_reset_tokens_tokenHash_key"
  ON "password_reset_tokens"("tokenHash");
ALTER TABLE "password_reset_tokens" ALTER COLUMN "token" DROP NOT NULL;

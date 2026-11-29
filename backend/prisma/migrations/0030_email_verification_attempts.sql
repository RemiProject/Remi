-- Preserve existing accounts and tokens; bound online guesses for short email codes.
ALTER TABLE "Token" ADD COLUMN "verificationAttempts" integer NOT NULL DEFAULT 0;
ALTER TABLE "Token" ADD CONSTRAINT "Token_verificationAttempts_check"
  CHECK ("verificationAttempts" BETWEEN 0 AND 5);

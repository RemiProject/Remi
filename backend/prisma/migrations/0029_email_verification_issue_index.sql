-- Supports persistent resend cooldown/hourly budgets without scanning all tokens.
-- No account or token data is modified.
CREATE INDEX "Token_email_issue_window_ix" ON "Token" ("userId", "createdAt" DESC)
  WHERE purpose = 'EMAIL_VERIFY';

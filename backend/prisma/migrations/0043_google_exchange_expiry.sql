CREATE INDEX "GoogleTokenExchange_expiry_ix" ON "GoogleTokenExchange" ("expiresAt");
CREATE POLICY "GoogleTokenExchange_read_expired" ON "GoogleTokenExchange"
  FOR SELECT TO kitchen_runtime USING ("expiresAt" <= now());
CREATE POLICY "GoogleTokenExchange_delete_expired" ON "GoogleTokenExchange"
  FOR DELETE TO kitchen_runtime USING ("expiresAt" <= now());
GRANT SELECT ("expiresAt"), DELETE ON "GoogleTokenExchange" TO kitchen_runtime;

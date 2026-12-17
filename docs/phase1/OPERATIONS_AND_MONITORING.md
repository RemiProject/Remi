# Internal operations

Use a restricted operational database connection. GraphQL exposes no arbitrary push operation. Run the aggregated query without identifiers. Compare consecutive samples to worker process health and existing application logs. Investigate increasing oldest age, leases beyond five minutes, a stopped worker, provider errors or a rising failed count. Idle queues alone do not prove liveness.

```sql
SELECT channel,status,coalesce("failureCode",'none') reason,count(*) total,
 count(*) FILTER (WHERE status='PENDING' AND "nextAttemptAt">now()) scheduled,
 count(*) FILTER (WHERE status='PENDING' AND attempts>0) retries,
 count(*) FILTER (WHERE status='PROCESSING' AND "claimedAt"<now()-interval '5 minutes') stale,
 max(now()-"nextAttemptAt") FILTER (WHERE status='PENDING' AND "nextAttemptAt"<=now()) oldest_due,
 percentile_cont(0.95) WITHIN GROUP (ORDER BY extract(epoch FROM "sentAt"-"createdAt"))
 FILTER (WHERE status='SENT') acceptance_p95_seconds
FROM "NotificationDelivery" GROUP BY 1,2,3;
SELECT count(*) FILTER (WHERE "revokedAt" IS NOT NULL) retired FROM "UserDevice";
```

FAILED is the inspection queue. Separate preference_disabled, cancelled, expired, stale_device and token_unregistered from provider failures. Never replay those suppressions. For a confirmed unsent provider configuration failure, repair credentials, obtain operator approval, lock the single failed row, confirm the original user, current notification relevance, unread state, channel preference, destination and live session. Requeue only that ID as PENDING with a due nextAttemptAt if attempts remain below eight. Keep the attempt counter, record the decision and let the normal worker reauthorize. Do not requeue ambiguous accepts or exhausted rows. Use a new disposable test event for diagnostics.

For a private loopback test run backend/scripts/phase1-qa.mjs --serve, then backend/scripts/verify-phase1-api.mjs in the dedicated fixture environment described in TEST_RESULTS.md. The script replaces both delivery adapters in its own Nest context. Use a separate clean database for a live provider run. See FCM_SETUP_GUIDE.md.

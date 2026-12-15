# Notification architecture

The Phase 0 baseline is fb90d07b451235ee8f4135601d313801e79bbd87. Phase 1 extends NotificationService, NotificationResolver, NotificationEvents, NotificationDeliveryWorker and the current adapters. PostgreSQL holds business events, reminder configuration, recipients, read status, device bindings and durable work. No local schedule or parallel push gateway is needed.

Every 30 seconds on an enabled worker, notification_expiry_generate now evaluates all candidates. The original function name preserves existing callers. A transaction advisory lock serializes scans. The (userId, dedupeKey) unique constraint survives restart. A single statement inserts inbox records and grouped PUSH and EMAIL jobs. Grouping uses one representative per household, recipient and type per pass. Large batches can span passes. The recommendation factory retains its transactional path. Password changes enqueue a private event from the user transaction.

Workers claim every three seconds. They recheck relevance, current recipients, preferences, quiet windows and device session ownership before a provider call. Provider results update only the matching live attempt. A native tap carries an ID back to the authenticated API. There is no automatic food, meal, hydration or purchase write.

GraphQL subscriptions still use scoped LISTEN and revalidate visibility and the subscription session before yielding. The mobile client uses foreground polling every 30 seconds, reconnect, foreground, native receipt and action refreshes. It does not require a websocket. Read changes on another session converge on refresh. The database badge is authoritative. Offline views are transient and never count a failed write as successful.

# Delivery reliability

Detailed FCM alerts use immediate delivery only. Offline devices may miss an alert. Private FCM alerts retain a 300-second lifetime. Check the authenticated inbox after reconnecting. No guarantee of withdrawal after provider submission.

NotificationDelivery stores PENDING for due, deferred and retry work, PROCESSING for a five-minute lease, SENT for provider acceptance and FAILED for terminal suppression, invalid token, expired, cancelled, permanent error or exhaustion. Inspect failureCode and attempts. A provider acknowledgement does not establish display. A crash after transmission can duplicate delivery. Android uses the same tag for a notification ID.

Each claim locks due rows with SKIP LOCKED. Stale processing requeues after five seconds or terminates at eight attempts. The worker checks the claim number, lease, user, active membership, current source, preferences, verified mail recipient or live device family before sending. A stale provider response cannot settle a reclaimed attempt. Quiet hours defer work. Missing configuration, explicit rejection and failed FCM authentication need operator review. Rate limits, outages and other transient failures get bounded exponential backoff plus jitter. Permanent device rejection retires its handle.

The disposable worker trial registered one synthetic Android handle through the API, rejected peer takeover, generated an actual expiry record, simulated a temporary provider rejection, restarted the Nest context and observed acceptance by the transport double on attempt two. The separate SQL drill reclaimed a stale lease, rejected an old completion and exhausted attempt eight. See TEST_RESULTS.md. No live provider was called.

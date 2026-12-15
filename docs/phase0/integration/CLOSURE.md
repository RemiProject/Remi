# Closure controls

## Offline logout

Native sign-out queues a SHA-256 digest of the random refresh token in per-backend device-only SecureStore before clearing the session. The public rate-limited revokeOfflineSession operation can invalidate only the corresponding family. A digest cannot refresh or mint credentials. An absent validly formatted handle receives the same success response. A startup finding both a queued proof and the corresponding stored session clears that session. The queue retries on startup, foreground and every 30 seconds while active. Confirmation removes the proof. The server repeats updates after a concurrent rotation until no live family row remains. Authenticated calls and push registration check identity revision to reject delayed operations.

An offline device cannot guarantee remote invalidation until the proof reaches the server. Storage failure, uninstall, permanent loss or a provider send already in flight remain risks. Use existing all-session logout on another authorized device when the phone is lost. The web session is memory-only.

## Receipts

Native storage journals the exact mutation input and household under a backend and account-specific key. It excludes photos, raw OCR text and authentication tokens. Writes are serialized, account and household are rechecked, and a different payload cannot overwrite a pending request. The user explicitly retries after restart. A confirmed or explicitly rejected operation clears the corresponding entry. Uncertain submissions retain the original key. The deletion path attempts journal cleanup. Web persistence is deliberately memory-only. An inaccessible former household or secure storage failure may require manual reconciliation. Never resubmit under a new key without checking inventory first.

## Notifications and widget privacy

SQL tests covered competing owners, revocation, expiry, delayed claimed work, token rebinding and retries. An additional authenticated GraphQL check created a synthetic notification, confirmed owner visibility, denied unsigned access, excluded the peer, rejected a peer mark-read attempt and allowed the owner. It removed the synthetic notice and revoked the two test sessions. The phone returned a signed-out notification link to login. Live delivery is unverified. Use separate test credentials for FCM_PROJECT_ID, FCM_CLIENT_EMAIL, FCM_PRIVATE_KEY and APNS_KEY_ID, APNS_TEAM_ID, APNS_PRIVATE_KEY with matching sandbox topic, entitlement and approved signing. Do not enable public push without delayed-send and account-switch testing.

Experimental iOS widget registration was removed from app.json and snapshot writes were disabled. This does not establish deletion of snapshots on previous iOS installations. Keep the extension unavailable until iOS upgrade, logout, switching and lock-screen redaction checks pass.

## Operations and supply chain

Staff suspension, MFA refusal, credential scoping, cookie invalidation, attachment isolation, erasure, failed storage cleanup and recovery passed on disposable data. Review service authority to issue eligible staff sessions, shared credits, logs, backups and orphan objects before deployment. Process-local security state remains an unresolved engineering issue for multi-replica use. See backend/PRODUCTION_READINESS_REPORT.md.

The patch to glob 13.0.7 removed the cancellation advisory. Seven moderate references remain in MOBILE_ADVISORIES.csv. Upstream fixes require major transitions to glob 14, minimatch 11 and css-what 8. Keep lint and Expo prebuild inputs trusted and isolated. Do not accept untrusted CSS selectors or SVG content. Require supported parent upgrades with regression and bundle checks or an explicit residual-risk review. Gradle resolved the offline debug runtime classpath. No complete native OS, NDK, embedded SDK or firmware vulnerability scan is claimed.

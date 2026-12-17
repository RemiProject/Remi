# Boundary for a future owner-approved phase

No widget implementation or enablement in this branch. Maintain the current experimental iOS exclusion. Prior snapshot cleanup remains unverified. Require explicit owner acceptance before starting Phase 2. Any future consumer of notificationBadge must use current authenticated account scope, clear cached state on logout or household switch, and independently verify lock-screen privacy.

Android notification acceptance evidence is now available in NATIVE_ACCEPTANCE.md. Use the current authenticated visible count and never reuse FCM payloads or the QA sender credential as widget data. Owner approval remains pending.

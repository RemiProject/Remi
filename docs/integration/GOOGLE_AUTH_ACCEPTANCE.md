# Google authentication acceptance

**Registration checked. Live Google identity pending owner participation.**

- Project remi-517714, number 704355643390. The owner-supplied Google Auth Platform view shows the Android client Remi Android Development in this project, package com.remi.cookbook.v4 and SHA-1 5E:8F:16:06:2E:A3:CD:2C:4A:0D:54:78:76:BA:A6:F3:8C:AB:F6:25. The owner confirmed Active status. The historical development APK and local signer matched. The original Firebase export includes the matching Web client but omits Android OAuth metadata. The existing verify-unified-android.cjs command reports that omission and exits nonzero. The console evidence supplies the required manual check. No verifier change, new credential or client replacement.
- EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID was matched against the authorized original value. The same audience was set in GOOGLE_ID_TOKEN_AUDIENCES for the isolated NestJS process. The app uses Credential Manager via Nitro Google Sign-In and the backend's Google token exchange. Firebase provides messaging only. No private sender credential goes to the app.
- A live GraphQL request to the isolated backend returned two distinct login challenges. Each nonce matched SHA-256 of its challenge. An invalid token was rejected with INVALID_GOOGLE_CREDENTIAL. This check does not exercise a valid token. The verifier checks signature, issuer, audience, expiry, verified email, subject and expected nonce. Retain the application proof requirements for linking.
- Two disposable email identities registered and authenticated on the isolated backend. The first completed onboarding by skipping the optional planner, registered the device, received inventory alerts and used launcher widgets.

## Owner-assisted test

Use only the disposable RemiUnifiedQA emulator with the approved test identity. If Google requires an allowed tester, confirm that identity in the project's audience first. The owner enters credentials and chooses the account personally. Do not record account UI, tokens or codes.

1. Exercise selection and the new registration path if the subject is unknown. Stop on any existing email collision and require explicit proof before linking.
2. Confirm a valid nonce-bound token is accepted with the original audience, the subject maps to one user, and a repeat challenge cannot open another session. Check session persistence after restart, logout and returning login against the same subject and user.
3. Confirm device registration after Google login, original-project domain push, tap authorization and read state. Verify a widget action against that same household, then logout clearing and retirement. Use aggregate outcomes only.

No live Google selector, valid credential, new registration, existing linked-account return or post-Google push and widget pass is claimed here. No Samsung access.

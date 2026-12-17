# Firebase acceptance

**Original-project delivery confirmed on a disposable Android 15 emulator with email authentication.** Google-authenticated use and physical receipt are separate gates.

The client JSON matched package com.remi.cookbook.v4, project remi-517714 and number 704355643390. The service-account JSON matched the authorized service identity and project. An RSA private key was parsed as a PEM with its actual newlines. The original sender file ACL was restricted to the current user, system and administrators. The earlier QA files were preserved. Credentials were read from the two external files. Only the public Android client went into the generated project. Scanning decompressed APK entries found no sender identity, key ID, private key fragment or service-account file. The isolated Nest process mapped FCM_PROJECT_ID, FCM_CLIENT_EMAIL and FCM_PRIVATE_KEY in memory. It used the actual delivery worker, the disposable unified17 database and loopback API on 3106. No worker was pointed at recovered or original data.

## Authorized API checks

OAuth token acquisition, FCM HTTP v1 validate-only with an ephemeral topic and project testIamPermissions each returned HTTP 200. The effective sample returned cloudmessaging.messages.create only. It did not return resourcemanager.projects.setIamPolicy, iam.roles.update or firebase.projects.update. This sample does not enumerate IAM bindings or prove that there is no other permission. No IAM or billing changes were made. The validate-only probe used no real recipient.

## Initial candidate

The original app on the empty emulator requested [permission](screens/permission.png) and reported [Device registered](screens/registered.png). A single active device was bound to the disposable user's session family. Its token was never printed. FCM accepted and delivered messages sent with the matching original-project sender. No console test send or original-system user was involved.

Disposable inventory rows were inserted as domain fixtures in the isolated database. The normal notification_expiry_generate function evaluated the real candidate view and produced one new notification per case. The ordinary background worker sent each one. Both reached Android while the launcher was foregrounded.

| Test | Observed |
|---|---|
| Recorded expiry in two days, details disabled | [Private alert](screens/private.png) omitted the food and amount. Tap opened [Tomato, six pieces](screens/tomato.png). |
| One carrot below the two-piece threshold, details enabled by the authenticated settings mutation | [Detailed alert](screens/detailed.png) named carrot and one remaining piece. Tap opened the [matching record](screens/carrot.png). The destination used the incorrect plural “1 pieces”. |
| Delivery and reading | Both delivery records had status SENT with one attempt each. Both notification read timestamps changed from absent to present after tapping. |

## Corrected candidate

After a same-signed emulator update, the session remained linked to one active device. The [private expiry](screens/updated-private.png) hid the item and opened [four potatoes](screens/potato.png). The [detailed low-stock preview](screens/updated-detailed.png) showed two onions and opened [that record](screens/onion.png). Both were background deliveries. All four alerts had a read timestamp and SENT status after one attempt each.

Logout of account A left zero active handles and one retired handle. Sign-in through the app with the second disposable email account produced one active handle for B and none for A. A had four notifications and B had zero. B's kitchen was empty and the [launcher](screens/switch.png) showed a privacy state with no prior items. After B logged out, both accounts had zero active handles and one retired handle apiece. No test message targeted another account. The original phone and original user data were never used.

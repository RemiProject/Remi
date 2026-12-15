# Notifications handover (input to Phase 1, Notifications First)

What exists in the mobile client at `fix/phase0-mobile`, what is missing, and what Phase 1 needs. Phase 0 changed only one thing here: releasing the device token on account exit (M-008). No new categories or scope were added.

## Current supported capabilities (client)

| Capability | Where | Status |
|---|---|---|
| In-app inbox | `connected-notifications-screen.tsx`: `notifications(first: 50, after)` paged to the end, with an invalid-cursor guard | Implemented; not independently verified (R080) |
| Read state | Per-item "Mark read" → `markNotificationRead(id)` | Implemented |
| Types shown | EXPIRY_SOON, LOW_STOCK, MEMBER_CHANGED, PURCHASE_RECEIVED, RECOMMENDATION_READY, SAFETY_REVIEW (en/ar labels) | Implemented |
| Destination from inbox | "View food" for items with `inventoryItemId` | Implemented |
| Email preferences | Per-type EMAIL toggle → `updateNotificationPreference` | Implemented (R081) |
| Push permission | `enablePush(ask)`: asks only after a tap, never on launch; states on / off / blocked / unavailable; Open Settings when blocked | Implemented |
| Device registration | `registerDevice(platform, pushToken, appVersion)` on sign-in and on the Notifications screen | Implemented. On Codex's branch the row is bound to the session family (migration 0048) |
| Token cleanup | `releasePush()` deletes the device token on sign-out, deletion and revoked session, before the next account registers | **Added in Phase 0** (`2083a53`) |
| Foreground display | `setNotificationHandler`: banner and list, no sound, no badge | Implemented |
| Expo Go guard | No `expo-notifications` import in Expo Go (`test-push-expo-go.mjs`) | Implemented |

## Missing capabilities

- No notification tap handling (`addNotificationResponseReceivedListener` / `useLastNotificationResponse` are not used), so a push cannot open its destination.
- No Android notification channels are declared (`setNotificationChannelAsync`), so OS-level per-category control is missing.
- No badge counts (`setBadgeCount`), and the handler sets `shouldSetBadge: false`.
- No unread count in the tab bar or More, and no bulk mark-read.
- No push-channel preferences in the UI (only EMAIL). Quiet hours exist in the API (`quietHoursStart/End`) but are not editable.
- No local reminders (meal or hydration). Expiry relies on the server.
- No lock-screen sensitivity control. Payload privacy must be decided server-side.

## Native dependencies

`expo-notifications ~58.1.8` (config plugin in `app.json` with monochrome icon and `#0B1030` colour), `expo-constants`, and FCM via Expo's Android module. A real push needs the project's Firebase configuration (`google-services.json`) and server credentials, **neither of which is in this repository**. Builds can opt out with `REMI_NO_PUSH=1` (see `app.config.ts`).

## Permission requirements

Android 13+ `POST_NOTIFICATIONS` is requested at runtime only from a user tap. Blocked permission leads to Settings. Re-prompting is limited by `canAskAgain`.

## Required backend integration

- A delivery worker with a provider (FCM HTTP v1) and credentials, provider receipts, and invalid-token removal (`NotRegistered` → revoke the row).
- Session-bound device rows (Codex 0048), plus allowing takeover of **revoked** rows by another user (M-014).
- Idempotent event → notification creation, time zones and quiet hours.
- Payload design: no health details on the lock screen, and a destination route included.

## Device testing requirements (Phase 1 exit gate)

Use a real Android device on a QA application ID with QA Firebase credentials:

- Trigger a QA event, store it, run the worker, then observe the notification in the foreground, in the background and after a normal close.
- Tap it and confirm it opens the correct screen.
- Confirm read state and badge update.
- Also test: permission denied, offline with retry, deduplication, logout and account switch (the previous account must not receive), quiet hours, RTL and dark mode, and battery restrictions.

Force-stop and OEM restrictions can block delivery; document them, never promise delivery. **No native push delivery was demonstrated in Phase 0.**

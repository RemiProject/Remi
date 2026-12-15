# Widgets handover (input to Phase 2, Home-screen Widgets)

## What exists

| Item | Detail |
|---|---|
| Widget | `RemiRings` (`src/widgets/remi-rings.tsx`): today's Fuel, Protein and Fibre rings, calories left and streak; English or Arabic; light and dark |
| Platform | **iOS only.** `expo-widgets ~58.0.30` with `@expo/ui/swift-ui`. Families: systemSmall, systemMedium, accessoryCircular, accessoryRectangular. `app.json` sets `"android": null` |
| Data path | `syncRemiWidget(props)` (`src/services/remi-widget.ts`) is called from `nutrition-screen.tsx` after rings compute. It is a no-op on Android or when the widget extension is absent |
| Shared storage | App Group `group.com.remi.cookbook.v4` (iOS) |
| Deep link | `widgetURL('remi-v4://nutrition')`. Fixed in Phase 0 (`fba0c3f`): it pointed at the pre-Version-4 scheme `remi-cookbook`, which the app no longer registers. `test-widget-link.cjs` ties it to `app.json`. Not tapped on an iOS device |
| Build switch | `REMI_NO_WIDGETS=1` removes the plugin |
| Registry | R075 "iOS rings widget": Experimental, no Android equivalent |

## Android launcher

No Android AppWidget or Glance implementation exists. The Android build compiles `expo-widgets` (seen in the Gradle task list) but registers no widget.

## Review findings (open; not changed in Phase 0)

- **Authentication.** The widget holds no token. It shows a snapshot pushed by the app and has no write actions, so there is nothing to authorize.
- **Account switching and logout.** The snapshot is **not cleared on sign-out or account switch**. On iOS the last account's rings, calories left and streak stay visible on the home or lock screen until the next account opens Nutrition. This is a privacy gap for Phase 2. Phase 0 did not change it, because changing the iOS widget cannot be verified on this Windows machine. Recommended fix: an empty snapshot (`hasGoal: false`, zeros) from the same account-exit hook that now releases push (`auth-provider.tsx`).
- **Stale data.** The snapshot has no timestamp. A day-old snapshot looks current. Phase 2 must add an "as of" time and day rollover.
- **Health privacy.** Calories and streak appear on the lock screen (accessory families) with no preference to hide them.
- **Duplicate actions.** None possible (read-only).
- **Build stability.** `expo-widgets` reached CMake in this session's Android attempts but was caught by the same path-length failure as other native modules (see `APK_BUILD_REPORT.md`). iOS was not built (Windows host).

## Phase 2 prerequisites

- **Secure action contracts** (hydration add/undo, quick shopping add): idempotency keys, session-scoped access, and a household check on the server.
- **Android:** a config plugin or native Glance/AppWidget provider, an encrypted per-account snapshot in app-private storage, and revocation on account exit, reusing the account-exit hook added in Phase 0.
- **Device evidence:** add and resize the widget, repeated taps, offline and restart, logout and account switch, RTL, font scaling. Physical device only, no mockups.

No new widgets were implemented in Phase 0.

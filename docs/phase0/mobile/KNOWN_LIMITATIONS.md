# Known limitations (mobile track)

1. **No physical or emulator acceptance in Phase 0.** Every fix is covered by automated tests only. Native confirmation is required before any fix is called verified on a device.
2. **Google deletion is not accepted end to end.** It needs Codex's server (migrations 0046–0051) and registered-package OAuth with a dedicated QA identity on an authorized installation. A QA application ID cannot prove registered-package OAuth.
3. **Android lifecycle.** `ReactActivityOwner` is a verified mitigation, not a root-cause fix. The original `ReactHostImpl.onHostPause` assertion is unexplained.
4. **Speech.** Arabic on-device recognition depends on the phone's language pack. English accuracy was not re-measured. The "unavailable" memory lasts for one app session only.
5. **Storage suggestion.** It uses one extra `matchReceiptItems` request per selected food. When offline, the old fridge default stays (and is not labelled as a suggestion).
6. **Quick List migration.** The pre-Phase-0 installation-wide list moves to the first account that opens Quick List after the update. That is the same rule the app already uses for the Kitchen view preference.
7. **Push.** Token deletion on sign-out is best effort (it needs connectivity for FCM). The server must revoke rows (Codex 0048) and should allow takeover of revoked rows (M-014). No push delivery has been demonstrated.
8. **iOS widget snapshot.** It is not cleared on sign-out (see `WIDGETS_HANDOVER.md`). It is iOS-only and could not be built or verified on this Windows host.
9. **Remaining advisories.** 8 moderate (glob, minimatch: build or lint only; css-what: not imported). No Gradle or CocoaPods advisory scan was run.
10. **Arabic content.** 33 meaning-changing steps were corrected. The rest of the catalogue has not been reviewed by a culinary editor.
11. **Performance.** No device measurements this session. APK and bundle sizes come from the build only (`MOBILE_PERFORMANCE_BASELINE.md`).
12. **Accessibility.** TalkBack, 200 % text, contrast and reduced motion were not verified on a device. No WCAG claim.
13. **Not implemented by design.** Notifications product work, widgets, Product Memory, Receipt Plus, Family Live, AI Agent and any other roadmap feature.

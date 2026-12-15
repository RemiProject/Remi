# Native acceptance

ADB initially listed the authorized Samsung. It disconnected before the APK was ready. Later checks returned no device. The Phase 1 APK has no installation, on-device hash comparison or screenshot evidence. No previous screenshots were carried forward. The original application was untouched. No QA FCM registration file or backend identity was available.

| Gate | Evidence |
|---|---|
| Build and signing | Verified locally, see ANDROID_BUILD.md |
| Permissions and channels | Manifest and client code only. Check first request, denial, blocked state, Settings and return. |
| Inbox, badge, read and account switch | Real API checks only. Test two disposable accounts on the same phone, then restart and reconnect. |
| Language and themes | English and Arabic source present. Verify RTL, dates, font scaling and contrast in both themes. |
| Physical delivery | Blocked. Capture shade, foreground, background, normal closure and a tap to an authorized destination with the same event. |
| Device cleanup | Check notification dismissal, badge reset, delayed delivery and offline logout. Keep lock-screen copy generic. |

Four stable channel IDs are kitchen, household, reminders and account. The app requests permission from a settings action. Registration and foreground reconciliation never ask automatically. Notification permission can be granted while registration remains unavailable. Respect channel opt-outs, Do Not Disturb, battery saver and Samsung background restrictions. Force-stop is a different case from ordinary closure. Never guarantee launcher numbers or physical display.

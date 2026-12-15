# Android stability report (mobile track)

## ReactHostImpl lifecycle assertion

**Recorded history.** `docs/RELEASE_READINESS.md` records a `ReactHostImpl.onHostPause` assertion on Android 17 (Galaxy SM-S948B) involving two `MainActivity` instances, with `singleTask` launch mode. Four rapid pre-fix launch loops did not reproduce it.

**Existing mitigation (reviewed, unchanged).** The config plugin `plugins/with-embedded-android.js` wraps the React activity delegate:

- `onResume` → `ReactActivityOwner.resume(this)`.
- `onPause` → `super.onPause()` only if `ReactActivityOwner.release(this)` returns true, meaning this activity is the current React host owner. Otherwise it logs `RemiLifecycle: Skipped unmatched React delegate pause`.
- `onDestroy` → `release(this)` and then always `super.onDestroy()`.

Only the React Native delegate pause is gated. Android and Expo still receive every pause because the gate is inside the delegate, not the Activity.

**Code review this session.**

- A late pause from a superseded activity is skipped.
- A normal pause or recreation (rotation, theme change) releases correctly: pause comes before destroy, and the new instance resumes and becomes the owner.
- `onDestroy` always reaches React.
- The owner is held through a `WeakReference`, so an activity is not retained.

I found no path in this logic that leaves React without a pause it needed.

**Evidence status.**

| Claim | Status |
|---|---|
| Mitigation logic prevents a stale activity from pausing a newer host | Verified by Java unit test `scripts/test-android-lifecycle.cjs` (runs with `javac`/`java -ea` in the suite) |
| Mitigation wired into the generated `MainActivity` | Checked by `scripts/build-embedded-android.ps1` before every build (fails otherwise) |
| Root cause of the original assertion | **Not confirmed.** This is a mitigation, not a root-cause fix |
| No recurrence on device | **Not tested this session** (no device attached) |

## Device lifecycle matrix (to run when a device is attached)

Run on a QA application ID, or on a separate authorized device or profile. Never on the owner's installation.

| Scenario | Method | Pass criterion |
|---|---|---|
| Cold launch ×10 | `adb shell am force-stop`; `am start -W` | No `AndroidRuntime` fatal, no `ReactHostImpl` assertion; record TotalTime |
| Warm launch ×10 | HOME, then launcher | Same; record TotalTime |
| Activity recreation | Toggle dark mode or font scale while on Kitchen | State retained, one `MainActivity` in `dumpsys activity activities` |
| Background/foreground ×20 | HOME / recents | No assertion; `RemiLifecycle` skip lines recorded if any |
| Process death | `adb shell am kill` while backgrounded, then return | Restores to a valid screen, signed in, no duplicate writes |
| App update | `adb install -r` same signature | Session kept; first launch clean |
| Camera return | Barcode scan → back; receipt camera → back | Screen state intact; scanner inactive after leaving |
| Gallery return | Receipt gallery import, cancel and pick | Review opens once; cancel leaves no draft |
| Google return | QA identity chooser; cancel and complete | Cancel → no session; complete → one session |
| Deep links | `remi-cookbook://nutrition`, support, plan | Correct destination, single activity |
| Back behaviour | System back from nested sheets and the root | Sheets close first; root exits normally |

Log capture: `adb logcat -b main -b crash -s AndroidRuntime ReactNativeJS ReactHost RemiLifecycle`. Sanitize account identifiers before storing.

## Other native observations

- `remi-speech` uses `SpeechRecognizer.createOnDeviceSpeechRecognizer` with `EXTRA_PREFER_OFFLINE`. Its 30 s and 2.5 s timeouts and its cancellation when the activity goes to background or the module is destroyed are unchanged.
- Push: `releasePush()` calls `expo-notifications` `unregisterForNotificationsAsync`, which runs FCM `deleteToken()` on Android (verified in the installed `PushTokenModule.kt`).

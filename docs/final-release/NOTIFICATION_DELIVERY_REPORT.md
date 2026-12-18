# Samsung notification evidence

Synthetic checks used the verified owner registration and then an isolated QA registration with a different Firebase project. Old QA registration was excluded. Provider IDs are in the restricted evidence directory. No tokens, payload identifiers or screenshots are published.

| Scenario | Provider | Android | Owner | Outcome |
| --- | --- | --- | --- | --- |
| Original background | Accepted | Enqueued | Seen | PASS for that observation |
| Original foreground | Accepted | Enqueue followed by cancellation in same second | Missing | FAIL |
| Corrected QA foreground, unread count zero | Accepted | Enqueue with no corresponding auto-cancel at next sync | One alert remained visible | PASS |
| QA alert titled Background | Accepted | App resumed before enqueue. Android also grouped alerts | Tap reached Hydration | PASS for routing only |
| QA Home | Accepted | Pause and stop before enqueue on reminders channel | Confirmation skipped | PASS for enqueue only, display and tap BLOCKED |
| Removed from Recents | No send | Owner skipped | — | BLOCKED |
| Cold tap, reboot, lock, saver, Doze, network interruption | No complete controlled sequence | — | — | BLOCKED |

On the original Samsung the 30-second sync also ran at receipt. Expo Android BadgeHelper calls cancelAll at zero. The candidate restricts the launcher count write to iOS and retains intentional account cleanup. The regression test protects this boundary. The QA zero-unread check isolates tray survival. The later routing tests used disposable inbox rows. Android's group summary is distinct from a duplicate app event. No receipt callback was independently instrumented. A successful FCM response alone never establishes display.

The sender uses high priority, private lock-screen visibility, notification ID tags and type-specific reminders, household or kitchen channels. Detailed payloads expire immediately when unavailable and private payloads have a 300-second TTL. Registration changes are account-scoped. Invalid token and retry paths have automated coverage. The synthetic sends bypassed scheduling. Full production scheduler delivery, all categories, cold open, battery restrictions and exactly-once behavior under retries require separate evidence. No delivery assurance after force-stop.
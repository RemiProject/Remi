# Emulator review

These are actual screenshots of the signed-in disposable Android 15 emulator. No synthetic activity was written. The first iteration at ca6807c established the foreground flow. The follow-up build adds an opt-in background setting, explicit distance estimate marking and distinct locked labels. Do not use these empty screens to infer accuracy or fit of populated totals.

| View | Evidence |
|---|---|
| Consent explanation | [English](evidence/connect-en.png) |
| Partial permission | [English](evidence/steps-only-en.png) |
| No recorded history | [30 days](evidence/history-en.png) |
| RTL layout | [Arabic dark](evidence/activity-ar-dark.png) |
| Launcher | [English light](evidence/launcher-en.png) · [Arabic light](evidence/launcher-ar.png) · [Arabic dark](evidence/launcher-ar-dark.png) |

The step counter stayed unavailable with no records. Permission-required copy appeared separately for each missing grant. Labels and heading were legible at the captured density. The launcher picked 3 × 3. Other requested grid sizes, full font-scale matrix, long values, physical One UI, populated trend charts and spoken accessibility remain unverified.

The follow-up build at 339d9ba was also installed and hash checked in isolation. [Permission required](evidence/permission-required.png), [granted with empty local store](evidence/final-empty.png) and [launcher](evidence/final-launcher.png) show its pre-routing-fix state. No account details or measured health history appear in the evidence.

The [corrected launcher](evidence/verified-launcher.png) and [cold-start destination](evidence/verified-cold.png) were captured after hash verification on 0a427c7.

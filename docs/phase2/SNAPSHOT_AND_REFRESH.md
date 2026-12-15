# Snapshot and refresh

The snapshot contains a version, owner scope, home, timezone, account day, locale, settings, revision, render time, confirmed rows and optional pending action. The app refreshes on account readiness, foreground, connectivity restoration, explicit retry and mutation hooks. Android also requests periodic updates every 30 minutes and responds to date, time, timezone, locale and boot events. Resizing re-renders. Scheduling is best effort.

The normal design omits clock text. A native render rejects another account day, a future timestamp or a snapshot older than one hour. A cached launcher view can outlive that boundary until the next render. Direct actions recheck freshness before creating a command. There is no hard real-time refresh guarantee.

Meal periods use the account timezone. In short layouts the selected meal is a period-based approximation using breakfast through 10, lunch through 15, snack through 17 and dinner through 23. The API exposes a date and meal type rather than an exact scheduled time. At most five plans and five shopping candidates are stored for display.

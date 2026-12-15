# Remaining limitations

Physical notification acceptance requires the Samsung and an approved Firebase QA configuration. No real push, SMTP or APNs delivery has been demonstrated. The QA app shares the original URI scheme. Explicitly scope any test intent to the QA package.

Inbox and device data can lag across clients until refresh. Schedules are last-save-wins. The foreground timer does not run as an OS background service. A switched household requires manual selection. Short-lived sources may disappear before the next sweep. Expired reminders leave the current view. An external delivery groups same-type rows per pass and its representative can become obsolete. At large scale, profile the candidate view and per-row relevance checks before rollout. Historical rows without valid sources may be hidden.

Meal resolution is period-based and opens the planner. There is no dedicated per-recipe notification action or precise meal-to-plan completion key. Dates distinguish estimated from recorded only. Low stock excludes non-piece units. Role-only changes, users without an active home, safety items without an established source and synthetic suggestions have no new delivery path. Direct invitations still require the existing acceptance link. A device clock change does not silently override saved account timezone. Physical permission, reconnect, RTL and accessibility behavior remain unverified.

Phase 0 public blockers including Google, physical barcode and OCR, dependency risk, shared rate limiting, retention, licensing, staff MFA, production secrets and approvals remain open.

# Interaction contracts

| Target | Action | Confirmation or rejection |
|---|---|---|
| Water pill | Log configured 150, 250 or 500 ml directly | Retain one UUID and timestamp across retries. Check account day. Use returned record ID for undo. |
| Undo | Remove that confirmed record | Re-read owned record and amount. An absent record is already gone. |
| Shopping row | Set PURCHASED or NEEDED | Re-read current active list, expected ID, revision and desired state. Reject stale writes. No purchase receipt or inventory change. |
| Shopping plus | Open selected list with add input | Revalidate active list. With no selected list, open Shopping or settings. |
| Kitchen | Open an alert source, Kitchen or Add Food | Recheck active alerts and fall back to Kitchen when absent. No safety assertion. |
| Meal row | Open the focused day and meal | Confirm ID still belongs to the current day. Logging requires the existing app confirmation. |
| Nutrition | Open Nutrition | Require opt-in. Missing targets carry no percentage. |

Launcher intents are immutable and scoped to the QA components. Native writes are broadcast to a non-exported receiver. The navigation URI contains a revision, widget ID and slot. It carries no backend mutation arguments or credential. The app validates current session, household and source before resolving a route. A stale or invalid navigation target returns to settings.

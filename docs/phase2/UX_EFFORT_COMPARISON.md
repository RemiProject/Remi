# Effort trials

| Task | From visible widget | Full app path |
|---|---|---|
| Log water | One tap, no app foreground. 471 ms to observed database change in one warm sample. | Open hydration, choose dose. The attempted timed in-app run lost foreground and was excluded. |
| Undo | One tap on a confirmed event, 414 ms in sample. | Find and remove the relevant record. |
| Check item | One tap, no app foreground. Check delayed intentionally, uncheck 368 ms in sample. | Open shopping, select list and item. |
| Review expiry | One source tap to food detail in prior QA build. | Locate inventory item and open it. |
| Open dinner | One row tap to focused plan in Signature review. | Open the plan and locate the day and meal. |

These are observed widget paths and descriptive app paths. A matched five-task in-app baseline was not obtained. There is no reduction percentage, retention or adoption claim. ADB and polling add latency. The retry and rejected-action evidence is in the [stability report](WIDGET_INTERACTION_STABILITY.md).

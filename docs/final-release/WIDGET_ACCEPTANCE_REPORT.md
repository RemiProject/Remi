# Six native providers

Water, Shopping, Kitchen, Meals, Nutrition and Activity were verified in the APK manifest and in Android's list of QA providers. The owner reported that all six opened correctly and Activity resized. Only Activity had a current QA binding in the independent launcher sample. The original application may also supply launch targets, so the package of the other five openings is unconfirmed.

| Check | Result |
| --- | --- |
| All six exported through the launcher provider mechanism | PASS |
| QA Activity bound, displays corrected values and resizes | PASS by package inspection and owner review |
| Five remaining QA bindings, actions and bidirectional sync | BLOCKED for independent confirmation on this build |
| Multiple instances, minimum and maximum spans, orientation, large text, empty and offline states | BLOCKED on Samsung for this build |
| English, Arabic, RTL, themes, TalkBack and clipped text review | BLOCKED for full size matrix |
| Account change, permission revocation, time change, reboot and cold routing | BLOCKED physically |

No owner records were created for widget mutation tests. Existing visual evidence in [the Activity review](../activity/VISUAL_ACCEPTANCE.md) covers earlier emulator states only. No personal home or health screen was captured.
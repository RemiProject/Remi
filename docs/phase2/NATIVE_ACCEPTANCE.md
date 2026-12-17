# Samsung evidence

See [final closure](FINAL_CLOSURE.md) for the current build, emulator evidence and remaining Samsung checks. The report below describes the earlier Samsung baseline.

The PNGs are physical crops from the isolated QA package and its launcher instances. The videos are real Android screen recordings cropped to the widget column. Times and counts can differ across sessions. Repeated drinks are developer inputs, not reported consumption.

| Comparison | Water, Shopping, Kitchen | Meals, Nutrition |
|---|---|---|
| Earlier premium build | [Before](screens/prem1.png) | [Before](screens/prem2.png) |
| Signature review one | [Dark](screens/review1.png) | [Dark](screens/review2.png) |
| Signature light | [Light](screens/reviewLight.png) | [Light RTL, intermediate](screens/sigA2.png) |
| Stable English | [Dark](screens/dark3.png) | [Dark](screens/dark2.png) |
| Stable Arabic | [Dark](screens/arabic3.png) | [Dark](screens/arabic2.png) |

Second-pass review shows a readable Arabic recorded source, mirrored chevrons, translated catalog items and full titles. The neutral fibre quantity has no percentage. The [stable light-mode action evidence](WIDGET_INTERACTION_STABILITY.md) covers the first page. [Settings](screens/restored.png) and [restored account](screens/restoredA3.png) show the selected local options and restored view.

Earlier Phase 2 integration evidence includes [add item](screens/shopinput.png), [food detail](screens/apple.png), [Arabic dinner](screens/sigmeal.png), [FCM notification](screens/push2.png) and [alert destination](screens/push2tap.png). The alert was generated using the isolated expiry projection and actual Firebase delivery. The final stability build was checked for Firebase packaging. The end-to-end FCM tap was not repeated on that precise binary.

The 3 × 2 layout was exercised. Separate resize, multiple copies, remove and re-add, visual picker comparison, enlarged font, full TalkBack, Samsung reboot, physical timezone rollover, household removal and real token expiry remain unverified on the final build. No unrelated app content is included. Testing was paused when focus moved away from QA or Home. One earlier tap coincided with a switch to another app. The unintended capture was deleted. No outside effect was confirmed.

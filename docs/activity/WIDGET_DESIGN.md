# Remi Activity

ActivityTile is a separate AppWidgetProvider in the existing Expo widget plugin. No changes to the five historical component names. One instance shows all three metrics. Activity uses independent RemoteViews and no health bitmaps. Width and height use launcher option values for the current orientation. Narrow tiles prioritize steps, wide short tiles lay out three columns, taller tiles stack larger values and labels. Text can shrink inside constrained cells. Compact minimum resize bounds follow the existing provider XML. Actual grid cells depend on launcher padding and scaling.

The widget uses cobalt, green and amber in both palettes. Widget appearance follows the existing gallery override or system. Activity is behind Show my data and Activity readings. Device time or a recovery status appears in the header. Opening the card refreshes the protected detail route. Gallery values are examples only. Android controls the actual pin confirmation.

Real screenshots and remaining fit checks are in [visual acceptance](VISUAL_ACCEPTANCE.md). No progress decoration is synthesized. Goal bars are on the Activity detail screen. The launcher does not yet render a goal bar or trend history.

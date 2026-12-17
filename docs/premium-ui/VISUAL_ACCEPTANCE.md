# Visual review of the integrated Android application

All links in the four evidence columns are application screenshots. Source 6450f00, com.remi.cookbook.v4.phasezero on the isolated Android 15 emulator at 1080 × 2400, 420 dpi, system font 100%. Images are reduced to 600 px wide for review. They show only a disposable household. The design column links to approved mockups from 650df39. The [before audit](UI_AUDIT.md) uses source at 78189d4. No original application screenshots were available.

| Design reference | English light | English dark | Arabic light | Arabic dark |
|---|---|---|---|---|
| [Add Studio · Kitchen](concepts/png/addKitchen.webp) | [Open](screens/elKitchen.webp) | [Open](screens/edKitchen.webp) | [Open](screens/alKitchen.webp) | [Open](screens/adKitchen.webp) |
| [Add Studio · Shopping](concepts/png/addShopping.webp) | [Open](screens/elShopAdd.webp) | [Open](screens/edShopAdd.webp) | [Open](screens/alShopAdd.webp) | [Open](screens/adShopAdd.webp) |
| [Add Studio · Recipe](concepts/png/addRecipe.webp) | [Open](screens/elRecipe.webp) | [Open](screens/edRecipe.webp) | [Open](screens/alRecipe.webp) | [Open](screens/adRecipe.webp) |
| [Add ingredient](concepts/png/addIngredient.webp) | [Open](screens/elIngredient.webp) | [Open](screens/edIngredient.webp) | [Open](screens/alIngredient.webp) | [Open](screens/adIngredient.webp) |
| [Household list](concepts/png/shopping.webp) | [Open](screens/elList.webp) | [Open](screens/edList.webp) | [Open](screens/alList.webp) | [Open](screens/adList.webp) |
| [Add item sheet](concepts/png/addItemSheet.webp) | [Open](screens/elSheet.webp) | [Open](screens/edSheet.webp) | [Open](screens/alSheet.webp) | [Open](screens/adSheet.webp) |
| [Receipt capture](concepts/png/receipt.webp) | [Open](screens/elReceipt.webp) | [Open](screens/edReceipt.webp) | [Open](screens/alReceipt.webp) | [Open](screens/adReceipt.webp) |
| [Receipt review · uncertain match](concepts/png/receipt.webp) | [Open](screens/review.webp) | [Open](screens/edReview.webp) | [Open](screens/alReview.webp) | [Open](screens/adReview.webp) |
| [Voice and typed purchases](concepts/png/voice.webp) | [Open](screens/elVoice.webp) | [Open](screens/edVoice.webp) | [Open](screens/alVoice.webp) | [Open](screens/adVoice.webp) |
| [Scanner · before permission](concepts/png/barcode.webp) | [Open](screens/elScan.webp) | [Open](screens/edScan.webp) | [Open](screens/alScan.webp) | [Open](screens/adScan.webp) |
| [Widget preferences](concepts/png/widgets.webp) | [Open](screens/elSettings.webp) | [Open](screens/edSettings.webp) | [Open](screens/alSettings.webp) | [Open](screens/adSettings.webp) |
| [Five native previews](concepts/png/widgetGallery.webp) | [Open](screens/elGallery.webp) | [Open](screens/edGallery.webp) | [Open](screens/alGallery.webp) | [Open](screens/adGallery.webp) |
| [Home and navigation](concepts/png/nav.webp) | [Open](screens/elHome.webp) | [Open](screens/edHome.webp) | [Open](screens/alHome.webp) | [Open](screens/adHome.webp) |

## What changed and what the screenshots show

- **Navigation and icons.** Compare the [approved icon sheet](concepts/png/icons.webp), [dark sheet](concepts/png/iconsDark.webp) and [comparison source](concepts/icons.html) with the implemented [light bar](screens/elHome.webp), [dark bar](screens/edHome.webp) and [RTL bar](screens/adHome.webp). The old floating glass capsule and pink Add circle are gone. The opaque bar paints the bottom inset, uses a cobalt selection treatment and a raised lemon control. Selected Home is filled. Kitchen, Nutrition and More retain their outline silhouettes. The old and new icon sheets are design references. See the actions in [Add Studio](screens/elKitchen.webp) for the implemented family.
- **Add Studio and capture.** Three tabs keep context on screen. The illustrated [Kitchen](screens/current.webp) and Home content remain intact. Capture uses a real permission gate and manual alternatives. [Number entry](screens/number.webp) returned a [matched water product](screens/product.webp) with food choice, label and destination actions. No unverified torch action appears. Product quantity and label reference amounts can differ. No inventory or nutrition write was made from that lookup.
- **Receipt.** [Typed input](screens/typed.webp) produced an [uncertain result](screens/review.webp). The confirmation stayed disabled at zero until the row was [included](screens/reviewIncluded.webp). Excluding it again cleared the count. This checks parsing and review without claiming an optical scan. Arabic shows translated interface copy alongside supplier or user text in the source language.
- **Scale.** At 480 dpi (360 dp wide) and 130% font, compare [first trial](screens/priorIngredient.webp) with [corrected ingredient entry](screens/bigIngredient.webp). Four narrow storage choices previously broke words. They now form two rows, and the unit label can wrap. [Home](screens/bigHome.webp), [Add Studio](screens/bigKitchen.webp), [Shopping](screens/bigList.webp), [Voice](screens/bigVoice.webp) and [settings](screens/bigSettings.webp) show reflow. Some actions require scrolling. Density and font were restored afterward.
- **Privacy and gallery.** The control list contracts with data off. All five cards use the latest native sample renders in four combinations. The previews use fixtures, never the user's current records. Android controls final placement. The gallery reports that a request was sent.

## Additional trial evidence

The following interactions were captured on an earlier integrated trial during correction. They establish the workflow. Use the matrix for the final appearance, including updated food names and quantities.

| Interaction | Screenshots |
|---|---|
| IME, search and shopping mutation | [Keyboard and matches](screens/elSearch.webp) · [quantity and unit](screens/apple.webp) · [list after add](screens/listAdded.webp) |
| Inventory | [Search](screens/picker.webp) · [selected pantry item](screens/appleReady.webp) · [stock after save](screens/stock.webp) · [illustrated room](screens/current.webp) |
| Widget choices | [Visibility off](screens/hidden.webp) · [after cancelling the launcher dialog](screens/cancelledPin.webp) |

## Acceptance boundaries

On the follow-up c3573f3 build, allowing one-time camera access opened the [live Android CameraView with an emulated video feed](screens/camera3.webp). Entering an [unknown barcode](screens/unknown.webp) returned an actionable retry state. A physical barcode, real receipt image, spoken recognition and full focus order still require hardware checks. Screenshots alone cannot verify screen reader output. The owner confirmed resizing and spoken widget labels on the Samsung. No personal launcher capture was collected. See [widget verification](../widget-redesign/INTEGRATED_QA.md) for separate native evidence.

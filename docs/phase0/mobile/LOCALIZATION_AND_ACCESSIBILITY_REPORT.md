# Localization and accessibility report

## Arabic content corrections (M-003, commit `34bc418`)

The audit's example (fish scoring rendered as "ويسجل كلا الجانبين", "and records both sides") was one of a family of literal machine translations in `src/i18n/recipe-content.ts`. Corrected entries:

| Pattern | Wrong meaning | Corrected rendering (example) | Count |
|---|---|---|---|
| toast → نخب | a drinking toast | حمّص | 6 |
| beat → فاز | won | اخفق / مع الخفق | 3 |
| score → يسجل | record | اصنع شقوقًا سطحية | 1 |
| cut / score into diamonds → الماس | gemstones | على شكل معيّنات | 4 |
| top with → قمة مع / أعلى مع | summit / higher | زيّن الوجه بـ | 6 |
| reduce the broth → خففي | dilute (the opposite) | اتركي المرق يغلي حتى يقلّ ويتركّز | 1 |
| salting toughens liver → يُقوي الكبد | strengthens the liver | يجعل الكبدة قاسية | 1 |
| ; remove / ; slice / ; set aside → "يزيل." / "شريحة." / "جانبا." | dangling fragments | يُرفع / يُقطّع شرائح / يُرفع جانبًا | 10 |
| float bread on soup → نطفوه | invented verb | نضعه فوق الحساء | 1 |
| plump the raisins → طبطب (in a toast entry) | pat | قلّب … حتى ينتفخ | included above |
| charred → يفحم (in a fragment entry) | turned to charcoal | تظهر عليه علامات الشواء | included above |

In total 33 entries were changed, keyed on the English source; all other translations were left untouched. `test-arabic-catalog.cjs` now fails if any of these patterns reappears in any of the 1,384 catalogue steps or 400 descriptions. A native culinary editor review of the remaining content is still recommended. This pass targeted meaning-changing errors only.

## New strings

All new UI strings ship in English and Arabic: deletion errors, the Google deletion dialog, the barcode review prompts, the storage suggestion caption and the speech availability note. Tests check that both languages have every key used by the deletion and barcode flows.

## Accessibility changes

- Barcode − and + steppers now have spoken labels ("Decrease amount", "إنقاص الكمية").
- A disabled confirm button is paired with a visible reason in a polite live region (barcode). Deletion errors announce politely.
- The speech fallback uses the shared text `Button` (≥ 44 pt target, theme colours).
- A static scan for icon-only `Pressable`s without labels found none.

## Not verified this session (device required)

TalkBack traversal, dynamic font sizing up to 200 %, RTL caret and mixed-script brand names on device, colour contrast measurement and reduced-motion behaviour (the existing `useReducedMotion` checks are unchanged). Nothing here claims WCAG conformance.

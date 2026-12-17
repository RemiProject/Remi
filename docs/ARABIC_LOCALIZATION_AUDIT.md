# Arabic localization audit

14 December 2026 · English and Arabic · see the [route audit](UI_SCREEN_AUDIT.md) and [screenshot matrix](UI_VERIFICATION.md).

## Galaxy follow-up

The Galaxy showed the Arabic Daily Bloom progress ratios reversed, including 60 / 0 for a zero entry and a target of 60. Each current/goal pair now has a left-to-right isolate and its own text element, separate from the unit. Arabic light and dark captures show 0 / 60. Arabic Kitchen signs align right, the list uses the room's dual and plural rules, and the empty Home summary reads «مطبخك فارغ». Receipt counts avoid incorrect plural forms after 2 and 11. The unavailable badge now keeps «غير متاح» together. The logout confirmation uses «خروج» inside the existing red button. Support errors and replies distinguish the user, support agent, attachment failure and closed ticket.

The regression suite checks 0, 1, 2, 3, 10, 11, 21 and 100 across the relevant count functions. The [device matrix](UI_VERIFICATION.md#galaxy-s26-ultra) distinguishes on-screen observations from tests. No blanket sign-off on diacritics, speech language packs, arbitrary catalogue labels or large type is implied.

## Coverage

The [resource regression](../mobile-app/scripts/test-ui-refinement.cjs) loads every TypeScript file in src/i18n, selects exported objects with en or ar and checks nested keys and types in both languages. It checks Arabic cardinal forms separately from English and checks arrays for presence, not literal length. English receipt category labels were missing opposite Arabic labels. The dictionary now includes the same 20 categories. Functions, inline bilingual expressions, accessibility announcements, network content and array entries need separate semantic review.

|Area|Review and change|Remaining check|
|---|---|---|
|Auth and onboarding|IBM Plex line spacing, sign-in, profile completion and consent, conflict and cancellation messages. Email, phone and digit fields retain LTR values.|Native Google account picker, password manager, large Arabic keyboard, SMS and autofill.|
|Home and Kitchen|Room and list switching, empty shelves, search, past date, storage labels, stock actions, account and authorization errors. Labels use catalogue aliases and quantity isolation.|Longest product names, offline relaunch and multiple households on a physical device.|
|Add and shopping|Preserve the illustrated method cards. Localize the default list name, units, storage chooser, categories and error states. Keep ISO input order.|Voice, scan, real receipts, denied permissions and OCR review.|
|Recipes and cooking|Mirror leading navigation and grouped action rows. Keep entered recipe names, instructions and imported URLs intact.|Long methods, mixed units and instructions at large font sizes.|
|Nutrition and health|Dates, hydration units, meal quantity, energy, protein, goal labels, chart controls and segment direction. Calculations remain in the existing domain and API.|Dense charts, uncommon units, full achievement and goal histories.|
|Profile, settings and help|Language and appearance controls, RTL rows, red logout, support unavailability and mixed identifiers.|System dialogs, attachments, verification emails and native accessibility announcements.|

## Direction and data

Assign RTL to a group of Arabic rows and use the normal row direction. A component that computes a physical position, such as the glass bar, can use an explicit LTR coordinate system and reverse order once. Avoid applying both techniques to the same row. Directional glyphs use the shared Icon component. Technical values, email, phone, links, reference codes and dates remain readable in LTR runs. Preserve real recipe content, account names, household names and source attribution. Catalogue aliases and the existing bilingual search take priority over changing stored names.

The settings exercise changed language in both directions while signed in, changed appearance and returned to the stocked list. The opposite-language screenshots are named switch-language, switch-theme and switched-list under the starting locale. Browser captures retain test input such as the saved English recipe instructions and a household named My Kitchen. Mixed-language user data is expected. The emergency fallback includes both languages because it must work without providers.

Key parity is covered by tests. A professional linguistic sign-off for all strings, plural phrasing, clipping, OS permission text and every error combination is still outstanding. No personal records were translated or copied.

## Form and calendar review

The Galaxy showed the complete «غير متاح» badge in More and «لا شيء هنا بعد» above the shelf rail. Meal Plan uses «خطة الوجبات» and Eating Plans retains «خطة التغذية». Weekly counts and servings use label-plus-value wording. Inventory quantities accept Arabic and Persian digits, decimal commas and the Arabic decimal separator. Localized calendar cells use full accessibility dates. The planner preserves user recipe names and the shopping picker uses catalogue aliases. The [device matrix](ANDROID_DEVICE_QA.md) separates visible first screens from unverified states.

# Premium Remi · combined QA review

**Decision — ready for continued owner review.** QA only. These branches are drafts. Neither a main merge nor an update to the original installed application is authorized by this review.

## Source and checks

| Milestone | Commit | Review |
|---|---|---|
| Accepted main | `78189d4d6ebbebff1b590084cac25c1cdeb0de51` | Baseline |
| Approved boards | `650df396a60f146ba17cba159e139647f0c2c505` | Before implementation |
| Application checkpoint | `bea5fd0ac4231a9cb5aa5c74e291f273acf052c4` | 742 mobile cases |
| Premium application | `1504a0a48fe067cb9c10ebb7cf004c3b8ce4c25e` | [Draft #47](https://github.com/RemiProject/Remi/pull/47) · [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/50160633712) |
| Supplied readability changes | `86489db6722fd9e42dddf3e712ac45e9935cf557` | [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/50154174098) |
| First integrated Samsung review | `6450f00195f267468135ac809ce71b5700914860` | [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/50160815861) |
| Widget privacy label fix | `54cb82b6a98ae37a0126f91293870379d87450e8` | [Draft #46](https://github.com/RemiProject/Remi/pull/46) · [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/50164754278) |
| Combined APK source | `c3573f35bea599418ce686bd6d121460e0b5cedf` | [Draft #48](https://github.com/RemiProject/Remi/pull/48) · [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/50164755624) · [current checks](https://github.com/RemiProject/Remi/pull/48/checks) |

All three histories are ancestors of the combined candidate. The application changes consume the widget bridge and sample imagery. The renderer, generators and native instrumentation remain on the widget branch. Their merges required no destructive resolution. Documentation commits may advance #48 without changing APK inputs. Compare the trees under mobile-app and backend with the APK source before using this evidence for any later build.

## Artifact and isolation

- Canonical repository at `D:\Remi-Unified`. Application worktree at `D:\RP` on feat/premium-app-ui. Combined worktree at `C:\RW18` on qa/premium-unified to keep Android build output off D. Use the specified branch and commit for this review. The canonical checkout and its generated Android directory were left in place.
- One current QA APK at `C:\RW18\artifacts\Remi-Premium-QA.apk`, SHA-256 `81c12f834106cd36b231ece75e571da8aba3278cdf6fe4e4ca295faf825565ee`. Earlier Samsung test APK SHA-256 `c2377ad8a70874cb11aed7f2df32470db0ed0a71ed01cb7ee821063d9d41c365` retained locally. No APK or private service configuration is included in Git.
- Package `com.remi.cookbook.v4.phasezero`, 4.0.0 (1), embedded debug build, development signing certificate verified against the previous Samsung QA installation. ARM64 and x86_64 in the same APK. Clean Expo prebuild for integration followed by regeneration and Gradle assembly for the correction. Embedded Hermes JavaScript, assets, gallery previews and five provider entries checked. No Metro required.
- Only the test service is used. On a specifically selected test device, the loopback origin `http://127.0.0.1:3107` requires an ADB reverse to the disposable host service at 3106. Confirm the host service and existing mapping first. Never substitute the owner's API. This candidate requires the test connection. The original application's HTTPS pairing is separate and unchanged.

## Device result

The corrected APK was installed in place over the prior QA package on the Samsung after the Android tests. The installed file hash matched the artifact. Android retained all five QA bindings. The same hash was verified on the signed-in emulator. The owner and timing checks on the phone preceded the title correction. The last Samsung step verified installation only. The follow-up did not repeat physical interactions.

## Requirement coverage

The [28 work items](IMPLEMENTATION_MATRIX.md) track implementation details. This crosswalk follows the numbered [owner requirements](REQUIREMENTS.md) and the later approval of navigation Concept C. It distinguishes delivered code from acceptance.

| Section | Result and evidence |
|---|---|
| 01 Objective | Continued the approved Signature implementation through an integrated QA build. Final owner approval outstanding. |
| 02 Context | Checked main ancestry, separate app and widget heads and canonical worktrees. |
| 03 Direction | Preserved food photography, restrained hierarchy, clear primary controls and existing Home and Kitchen. |
| 04 Audit | [UI audit](UI_AUDIT.md) and [visual comparison](VISUAL_ACCEPTANCE.md). |
| 05 Icons | Existing generated SVG family and filled navigation variants. No new glyph dependency. |
| 06 Navigation | Solid bar, raised Add, bilingual labels, active indicators and safe inset. |
| 07 Headers | Common back/close treatment in connected screens, intake, scanner, settings and form sheet. |
| 08 Type | Signature roles and scale reflow, with before and after at 130%. |
| 09 Surface and color | Paired light and dark screenshots for every requested screen family. |
| 10 Add Studio | Kitchen, Shopping and Recipe tabs, nutrition shortcut and tested routes. |
| 11 Ingredient | Catalogue search and actual pantry write, storage, units, dates and validation. |
| 12 Shopping | Shared counts, filters, private draft and meal-plan links. Needed preview excludes checked items. |
| 13 Sheet | Search, unit controls, keyboard and sticky confirmation. Actual list write. |
| 14 Receipt | Camera/gallery choices, typed parsing, confirmation gating and retry semantics. Camera receipt OCR pending. |
| 15 Voice | Typed flow and lifecycle tests, live microphone recognition pending. |
| 16 Scanner | EAN and UPC CameraView, permission state, manual lookup and product review. Physical barcode scan pending. |
| 17 Widgets | Switches, appearance, amount and list choices, privacy, refresh and real pin requests. [Native record](../widget-redesign/INTEGRATED_QA.md). |
| 18 App icons | Shared Icon and IconTile consumers. See the visual matrix and preserved artwork. |
| 19 Interactions | Press states, busy gates, preference-aware feedback, native toggles, error and retry paths. |
| 20 Effort | Direct entry points, focus on search, review before write, drafts survive route updates. |
| 21 Arabic and accessibility | RTL and LTR rendering, spoken widget feedback and private-title regression test. Full screen reader traversal pending. |
| 22 Responsive | Emulator density and IME checks, native fixture sizes, owner resize. Full One UI matrix incomplete. |
| 23 Components | Shared tokens, Signature primitives and sheet. Tests, static checks and screenshots cover redesigned consumers. |
| 24 Part A | [Approved boards](concepts/README.md) retained. |
| 25 Part B | Implemented in the application branch and exercised in the combined application. |
| 26 Preservation | No backend, schema, Google, Firebase, original LAN or original-package change. Isolated auth and operations exercised. See verification boundaries below. |
| 27 Verification | [Regression inventory](REGRESSION_RESULTS.md), [actual screens](VISUAL_ACCEPTANCE.md) and [native measurements](../widget-redesign/INTEGRATED_QA.md). |
| 28 Safety | Builds and evidence on C. Original workspace Android tree and recovery paths preserved. No database migration, public release or Phase 3. |
| 29 Delivery | Draft PRs, one current isolated APK, [file inventory](CHANGED_FILES.md) and recovery steps. Production packaging awaits acceptance. |

## Verification boundaries and rollback

- Disposable login, food and shopping writes, barcode lookup, keyboard, typed purchase review, switches and launcher actions were exercised. Test fixtures avoid personal data. The original Google identity, email account, operational Firebase delivery, private network and historical records were outside live retest scope. No result here implies a fresh Google or push acceptance.
- For camera, speech, accessibility and device limits see the [screen evidence](VISUAL_ACCEPTANCE.md) and [launcher results](../widget-redesign/INTEGRATED_QA.md). Compare timing only within the stated environment. Do not infer full physical coverage from the emulator.
- For an approved additional QA update, verify model and serial, the installed phasezero ID, installed version, base APK digest and signing certificate. Save a private copy of the existing QA APK. Reject lower version codes, package changes and certificate mismatches. Use only a serial-scoped `adb install -r` of the verified QA file. Confirm the installed APK hash and session. Never uninstall or clear storage to resolve an error.
- If recovery is needed, stop QA activity, retain any pending operations and evidence, and use the prior same-signed, version-compatible QA APK only after checking storage compatibility. The pre-review Samsung QA APK is saved locally with SHA-256 `5381931dd8957ae92763be7a80e5f2d532b4b09089431f94731b14855fceeb7b`. If an older version is rejected, stop and build a compatible forward repair. No downgrade flags. Removing the QA-only reverse after testing disconnects the test service. There is no database rollback for this work.
- After explicit acceptance, review branch ancestry and required checks, integrate approved source on main once, rerun CI and build the original package from that exact main with the private original signing, Google, Firebase and LAN settings. Verify package, version, signer, hashes and recovery plan before requesting original-device update approval. Preserve the current original APK and recovery backups. No public deployment.

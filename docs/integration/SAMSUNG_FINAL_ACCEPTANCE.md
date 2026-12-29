# Samsung installation and post-install acceptance

> For the subsequent private APK and open acceptance checks see [Premium stabilization](PREMIUM_STABILIZATION.md). This record describes the earlier baseline.

> **18 December 2026 update.** See the [Premium Samsung acceptance](PREMIUM_SAMSUNG_ACCEPTANCE.md) and [consolidation record](PREMIUM_FINAL_CONSOLIDATION.md) for the current installation. The notification results below refer to the earlier build.

2026-12-17 • Private owner installation • Public release on hold

## Installation and identity

The consolidated baseline was `b0fd45450d493067b890c093b5dce88735248878`. The owner had removed both previous installations before the original-package install. The owner selected the existing Google identity on the phone and confirmed the expected household and history. The original installation used a USB reverse mapping to a loopback API.

The paired Android update uses the same package `com.remi.cookbook.v4`, version 4.0.0, original registered development signer and original project configuration. It is an embedded ARM64 development build for this installation. The bundle includes JS, Hermes, assets and all five native providers. It does not require Metro. Updates used `adb install -r` without clearing storage, uninstalling, downgrading or repeating account selection.

## Database and recovery evidence

The earlier owner-approved cutover applied 0046–0057. The post-install audit used read-only transactions. All 64 ledger entries match the checked-in migrations, including the 12 hashes in [the approval package](DATABASE_MIGRATION_APPROVAL.md). The ledger still matches the cutover snapshot. All 151 foreign keys are validated, with zero unvalidated constraints. Google identity links had zero missing user references.

The saved before and immediate post-migration comparisons cover 89 non-ledger tables and 11,299 rows. Their pre-existing columns and row counts matched before normal processing resumed. Both original backup archives still match their recorded SHA-256 values, and each PostgreSQL catalog has 90 table-data entries. The prior isolated restores remain the restore evidence. No live restore or migration rerun was performed during this audit.

## Authentication and notifications

The owner verified Google Sign-In on this installation. Earlier owner-targeted synthetic detailed and private Firebase previews were accepted and Android received both. The test used synthetic food and quantity details. These are installation results, separate from any later Wi-Fi checks. No credentials, notification tokens, user records, local pairing files or backup locations are included here.

## Private connectivity

The PC must stay awake with Docker, the API and the gateway running. The paired phone must remain on the same Wi-Fi. The optional local launcher is `artifacts/Start-Remi-WiFi.cmd` on the installation computer. See [pairing and renewal](../../backend/lan/README.md). Reserve both leases on the router. Lease changes can interrupt access. Do not broaden firewall permissions.

The API, PostgreSQL and object service stay on loopback. Windows permits the dedicated gateway only on the Wi-Fi interface from the paired handset address, using TCP 38443 and scoped UDP 5353 for discovery. The existing Windows network profile was left unchanged. No tunnel, Internet listener or general-purpose proxy was configured. The Android trust override is limited to the exact paired hostname. Both the manifest and network-security policy disable cleartext. No device-wide root was installed.

The Samsung IPv4 client received HTTPS 200 on liveness and 403 for an administrative route. Without the private authority, TLS validation failed as expected. On this network, the phone's default dual-stack hostname lookup failed even when IPv4 resolution worked. The paired client maps only the exact TLS name to the configured computer IPv4 address. Other hosts use the default resolver.

## Verified paired build

- Application and gateway source commit `989d4aa748e3eef9897362577edcb6acf99f67ef`. Mobile tree `a54d91ebe2f9f6405a6cfb543ff8b1404651af3d`.
- Version code 3. Canonical and installed base APK SHA-256 `45ae9f504f85f874bc41704b3e011a7f8d71f57377d3dcb70af6748c204461c1`.
- The version code 2 diagnostic build reproduced the dual-stack failure. It was replaced in place. The original USB APK remains privately archived.
- Both Remi ADB reverse mappings were removed. The owner physically unplugged USB and confirmed signed-in data loaded. Fresh GraphQL responses arrived through the paired HTTPS listener while the handset was absent from ADB. The device remained associated with an active Google-linked session family.
- Local typecheck and lint passed. Mobile passed 741 tests, with the opt-in live-backend check passing separately against loopback. All three gateway tests passed. Source checks passed on [Backend CI](https://github.com/RemiProject/Remi/actions/runs/50056133413) and [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/50056133362).

## Original installation checks before the QA follow-up

Samsung Home reported a bound instance of each of the five providers. The original Signature design is unchanged. Tests after reconnecting USB used ADB for controls and timing only, with both network mappings absent.

| Check | Observed result |
| --- | --- |
| Hydration | A cold 250 ml add produced a single changed hydration record. Warm Undo restored the pre-test record digest and count. An earlier water entry was preserved. |
| Shopping | Check changed the selected row and exposed its matching Uncheck action. Uncheck restored the original action and business data. The comparison excluded the normal update timestamp. |
| Kitchen | The no-alert row opened Remi. A populated expiry or low-stock destination remains unverified. |
| Meals | The empty-state widget opened the meal planner with day, week and breakfast controls. A specific scheduled meal deep link remains unverified. |
| Nutrition | The empty state rendered and tapping opened Remi. There was no populated metric comparison. |
| Language | Remi settings changed the launcher to Arabic. The Kitchen add control moved from the right to the left. Restoring English restored the original position. |
| Theme | System mode was selected. Switching dark to light kept Water and Shopping actionable. Host redraws were recorded and dark mode was restored. Full visual palette review remains open. |
| Connectivity | During a deliberate gateway interruption, the phone's liveness request failed. After restart it returned HTTPS 200. Refresh in Remi Widgets completed with fresh GraphQL responses under the existing session. No in-flight write was intentionally interrupted. |
| Accessibility | The Android hierarchy exposed Add, Undo, Check and Uncheck labels. Spoken TalkBack review is reserved for the owner. |

### Timing on the paired Samsung

One run per action, measured in milliseconds from native widget operation start to confirmation. These are diagnostic samples, not percentile or frame-presentation measurements.

| Action | Runtime | Initial render | Mutation | Confirmation |
| --- | --- | ---: | ---: | ---: |
| Hydration add | Cold | 11 | 31 | 1271 |
| Hydration undo | Warm | 5 | 33 | 355 |
| Shopping check | Warm | 8 | 44 | 587 |
| Shopping uncheck | Warm | 5 | 34 | 362 |

The process was absent before the cold tap. Runtime initialization took 349 ms and JavaScript startup took 528 ms. Together they accounted for about 69% of cold confirmation time. Warm runtime initialization took 3–6 ms. The slowest warm authentication stage was 256 ms on Shopping check. These samples support prioritizing startup and authentication profiling over a visual redesign. The app still uses normal authentication and replay protection.

## Follow-up acceptance on the Samsung

The original application remained installed and signed in. The executable baseline is unchanged from `51b3d1de65aa71bfc490c695017ac9f6124ad5c2`. Populated and failure tests used the separate signed QA package, a new disposable identity, a synthetic nutrition profile and an isolated test backend. Its native widgets, card projection and sync implementation match the paired build. QA used USB forwarding to a test service. The cable-free test above applies to the paired owner app. No owner meal, inventory, shopping or hydration records were used for the failure scenario.

- The launcher registered two Hydration instances, two Shopping instances and one each of Kitchen, Meals and Nutrition in the QA package.
- Meals rendered Oat Bowl at breakfast, lunch and dinner. Tapping the lunch tile opened the daily meal plan with three planned servings.
- Nutrition displayed 600 kcal of 2,000 and 30 g of protein out of 100 g. Both progress values were 30%. Fibre was 14 g. The app and QA query agreed on all three amounts. The widget reported no configured fibre goal. Daily Bloom uses a 25 g fallback while the goal settings correctly show no explicit target.
- The original timing samples meet the connected performance targets. No architecture or visual redesign was warranted.

- The owner resized and restored the QA Meals card and confirmed that content adapted without clipping. The owner also reported clear TalkBack announcements for the meal actions and nutrition values and turned TalkBack back off.
- Both Kitchen columns displayed a count of one, including a recorded expiry and a low-stock item. Both alert types were present in the isolated data.
- In a separate backend test, a disposable hydration request and two concurrent exact retries returned one record ID. Reusing the key for a different amount was rejected. Removing the test record returned the data to baseline.
- Targeted local checks passed for 35 widget tests and three gateway tests.
- The automated interruption test ran the actual TypeScript widget sync service with a simulated native bridge and the live isolated QA API. A loopback test relay discarded the response after a 250 ml mutation committed. The operation persisted as ambiguous with its original key. Retry sent the same request body, returned the same row ID, cleared pending state and left one record. The disposable record was removed. An initial harness run omitted a required nutrition preference and left refresh incomplete. The corrected harness supplied that preference and passed.
- The Shopping test discarded a successful check response. The next refresh reconciled the existing purchased status without a second mutation. A second simulated instance unchecked the row. The resulting status matched the starting status. This confirms the service behavior, not redraw timing on two physical launcher instances.
- The populated dark Shopping and Kitchen cards were inspected for clipping and legibility. The initial physical run also verified a system-theme change and restoration. A complete visual pass across every card in both palettes was not completed.

## Paired transport and recovery recheck

The original API and dedicated gateway were both stopped and started with the local Wi-Fi launcher. Both process IDs changed. API readiness and a TLS hostname and trust check passed. The database and object service stayed on loopback. The original Google-linked device retained an active session family. The paired certificate is valid until 17 December 2027 at 12:25 UTC. Renew before that date.

On the Samsung, a synthetic PNG uploaded and downloaded with signed URLs over the paired HTTPS endpoint. Both requests returned HTTP 200. The returned bytes matched by SHA-256. The temporary object was removed and absence verified. This exercises the storage transport independently of the owner's app records. The two inbound rules remained enabled only for the paired peer, dedicated executable, Wi-Fi interface, specified local addresses and service ports, with edge traversal blocked.

### Router reservation guide

1. Use the router's local administration interface from the home network. Find LAN or DHCP settings and the client lease list. No router change was made during this work.
2. Match the computer's active Wi-Fi adapter and the handset's entry for this Wi-Fi network to their current leases. If the Samsung uses a randomized address for this network, use that address in the reservation. Avoid changing its privacy settings.
3. Reserve the two existing addresses listed in the private owner guide for these two clients. Check for conflicting static assignments before saving. Do not configure WAN access, DMZ or port forwarding.
4. Reconnect one client at a time and confirm the leases remain the same. With Docker running, launch the local Wi-Fi helper, unplug USB and refresh Remi. If the addresses cannot be retained, revalidate the pairing and narrowly scoped rules before use. A new computer address also requires updating the paired Android build.

## Workspace recovery

A local inventory excluded canonical source, configuration, Git metadata, QA, backups, certificates, APKs, evidence and database volumes. The owner authorized exactly 96 historical Android build directories. Each source and archive file was compared by SHA-256. The cleanup recovered 30,905,028,608 bytes and left 31,079,903,232 bytes free on the development volume at measurement time. Historical worktrees remain in place. Generated outputs can be rebuilt from their original lockfiles or recovered individually from the protected archive using the local inventory. The retained private archive and recovery instructions are outside Git.

## Acceptance decision

**Conditional acceptance for the existing private installation.** The owner requested an automated-only finish. Physical duplicate redraw and recovery during an interrupted mutation remain unverified. So do the complete light and dark visual matrix and navigation from each populated Kitchen alert. Router reservations and post-reboot lease persistence remain owner-side checks. The original APK was neither rebuilt nor replaced during housekeeping. The temporary QA installation is separate.

The review is ready for owner sign-off with those limitations. Phase 3 and public release remain on hold.

## Recovery

1. For a connectivity failure, check the paired addresses, certificate lifetime, Wi-Fi scope, Docker, local API readiness and dedicated gateway. Restart the local launcher under the provisioning Windows login. Keep the current APK and its data intact.
2. To withdraw LAN access, stop the dedicated gateway and disable its two Remi-only firewall rules. This leaves the current client offline. Retain the paired authority, server materials, original USB APK and recovery launcher privately.
3. To return to USB, prepare an embedded build with the same package, signer, original USB storage scope and a higher version code. Restore the loopback public URLs and USB mappings for the API and media service, then update in place and verify the installed hash and session. Do not force a downgrade or clear storage.
4. A network rollback needs no database change. For a genuine data incident, stop writers, preserve a fresh snapshot, verify the protected archive and rehearse a restore into a separate database. Reconcile newer writes and obtain explicit owner approval before any data switch. Follow the original recovery package for roles, runtime configuration and compatibility.

# Samsung installation and post-install acceptance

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

## Physical widget results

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

### Acceptance still open

- Same-provider duplicate synchronization and manual launcher resizing. Only one instance per type was verified.
- A controlled interruption during an actual write, with replay and duplicate checks on disposable data.
- Populated alert, meal and nutrition comparisons, full palette review and spoken accessibility. No meal or inventory records were manufactured for these checks.
- End-to-end media upload and download over the paired gateway, repeated timing samples and post-reboot lease persistence. No router reservation was made.
- Final owner acceptance. Phase 3 and public release remain on hold.

## Recovery

1. For a connectivity failure, check the paired addresses, certificate lifetime, Wi-Fi scope, Docker, local API readiness and dedicated gateway. Restart the local launcher under the provisioning Windows login. Keep the current APK and its data intact.
2. To withdraw LAN access, stop the dedicated gateway and disable its two Remi-only firewall rules. This leaves the current client offline. Retain the paired authority, server materials, original USB APK and recovery launcher privately.
3. To return to USB, prepare an embedded build with the same package, signer, original USB storage scope and a higher version code. Restore the loopback public URLs and USB mappings for the API and media service, then update in place and verify the installed hash and session. Do not force a downgrade or clear storage.
4. A network rollback needs no database change. For a genuine data incident, stop writers, preserve a fresh snapshot, verify the protected archive and rehearse a restore into a separate database. Reconcile newer writes and obtain explicit owner approval before any data switch. Follow the original recovery package for roles, runtime configuration and compatibility.

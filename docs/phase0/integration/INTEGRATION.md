# Historical integration checkpoint

The closure reports supersede this earlier review. See MASTER.md and CLOSURE.md for current controls and dependency findings.

# Integration and security review

D:/Remi-Final remained at b497c412021f69dff0fb82b0ca1c107679de54fd. Both clean implementation branches shared this merge base. D:/R0 was absent. Created fix/phase0-integration from backend 255113e0f9abf62bf09ef853b7134dbd7a649d61. A no-fast-forward merge of 1cd9366fb44157aa504d1372a468fbcaafe84b16 produced 62e054c2db120d7cce36f22814c7c6a4d8e919e6. Mobile files and the ingredient manifest did not overlap backend changes. CI workflows were unchanged. This report supersedes independent pending-integration notes.

0faaac7478f209c18c54872f51ed800359c11f05 introduced the two contract repairs and QA harness. 25b9073d2224bb2e8976928697e04817b1ee49ac corrected the misleading receipt archive copy. e92fb0c3f07d5a99fdcc9e88fbcf891214888b21 added pg_trgm and aligned storage guidance. a70cbdeeb9d36ba5762ba61be3f542391bd41dd3 extracted shared shelf-life calculations. Documentation follows in a separate commit.

## M-014 and notification handover

A simple change of userId on a previous device would violate ownership and the delivery foreign key. Migration 0052 retires the unique handle on revocation while retaining the old row. The active authenticated session supplies identity and family. Concurrent retries for the same owner converge. An active peer claim fails. A later registration after release acquires a new ID. A reserved prefix blocks tombstone input. Sender checks owner, device, token, attempt, processing state and unexpired family before delivery. It uses generic titles and opaque routing IDs. Always reauthorize deep links. Mobile requests provider deletion on departure and tolerates offline failure.

Verified session replay, revoked and active competition, identical concurrent calls, claim eligibility before and after revocation and reassignment, invalid token cleanup and worker exclusion. No live APNs or FCM credentials were exercised. Device possession is based on provider token secrecy. A failed offline logout can leave a live server registration until expiry or successful revocation. A provider send already in flight cannot be recalled. Verify rotation, provider possession, account switches and delayed delivery with real provider test devices before acceptance. No new notification categories. The Android nutrition link opened. iOS widget execution remains unverified.

## M-015 and receipts

Food.suggestedStorage is nullable and uses the existing shelf-life relationship, then the existing name/category rule. A manual choice wins. The client skips a second matching request when the field is present. Deploy the updated schema before the client query. Receipt matching uses pg_trgm functions. Missing support on the first fresh installation produced a phone error. The corrected database accepted bilingual matching, unmatched lines and a storage agreement assertion. The receipt transaction test injected a bad second line, raced identical calls and rejected altered storage, amount, number of lines and blank keys. The client freezes uncertain submissions and permits edits after explicit rejection. A retry simulates lost acknowledgement. Termination during uncertain submission and hand-entering an entirely new receipt with a new key still require reconciliation. The key is in memory. Owner-only archive access passed peer denial checks.

## Identity and privacy

Password and Google-only deletion documents validated against the real schema. Staff integration exercised password denial and erasure, wrong Google subjects and purpose, user-bound proof, link cleanup and session denial. The provider verifier was substituted. Fresh linked-account identity, cancelled provider UI, live Google registration, mailbox, cross-account delayed writes, and real-provider replay remain release gates. A linked password account still needs its password. No registered application or signing settings were changed. See NATIVE.md and the inherited security reports.

## Package risk

Backend full and production audits returned zero. Mobile returned eight moderate findings. MOBILE_ADVISORIES.csv lists individual paths, issues, patch thresholds and exposure. Glob 13.0.7 addresses one cancellation issue, but major 14 is required for both ignore-path findings. The lint glob matcher needs major 11. SVG CSS parsing requires a major parser change outside the selector package's declared range. There were no css-what sources among the 2,167 entries checked in the 25b9073 bundle map. Do not feed untrusted CSS or globs to these tools. Revalidate parser and bundler reachability on dependency or framework changes. The eight findings remain open. Platform binaries, native SDKs, OS images and firmware toolchains still need scanning.

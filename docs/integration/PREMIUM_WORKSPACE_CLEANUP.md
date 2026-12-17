# Premium workspace and recovery audit

18 December 2026 · Decimal GB. Private manifests contain the detailed path inventory. They remain outside version control.

## Measured free space

| Volume | Start of assignment | Immediately before retirement | After cleanup | Net gain during cleanup |
|---|---:|---:|---:|---:|
| C | 78,228,414,464 B | 71,299,080,192 B | 80,809,459,712 B | 9,510,379,520 B |
| D | 30,575,063,040 B | 30,561,304,576 B | 35,575,865,344 B | 5,014,560,768 B |

The free-space changes include build, archive and other concurrent disk activity. They are observed changes, distinct from logical file sizes or estimates. Across the full assignment C gained 2.58 GB and D gained 5.00 GB. The active drive exceeds the 30 GB target.

## Scope and verification

The Windows inventory counted allocated bytes, tracked hard-linked files once and recorded reparse points without descending into them. It recorded 170,682 shared file identities, about 4.55 GB, 44,664 links and zero scan errors. The private inventory separates source, dependencies, generated Android and Gradle output, Git objects, packages, evidence and recovery material. The same bytes were not added to several deletion estimates.

1. Checked branch and worktree registrations, tracked changes, untracked files, ignored artifacts, active process references and container mounts. All eight retired tips were ancestors of merged main.
2. Preserved Git history in four verified bundles. Made 15 content-addressed recovery manifests, including ignored local material, older APKs and evidence. Verified manifest hashes, all 9,140 unique blobs and sample restorations. Independent samples restored again after retirement for all eight retired roots. No secrets or backup contents were published.
3. Used ordinary Git worktree removal for R0, R1, R2, Remi-Phase0-Backend, Remi-Phase0-Mobile, Remi-Consolidation, RP and RemiQ. After fresh owner approval the remaining internal pnpm junctions were checked against the manifests and unlinked without traversing targets. Residual regular files in R0 were checked separately. No forced worktree removals.
4. Removed nine separately approved generated directories. The private plan covers two inactive mobile dependency trees, native build and Gradle output, and a historical portal cache. A long Windows path interrupted one dependency removal. The remaining inventory was rechecked before completion. The certificate-bearing intermediate directory was excluded.
5. Confirmed all 17 paths absent and live worktree registrations intact. Rechecked canonical Git, installed APK evidence, loopback readiness, Docker health, the paired gateway and owner Wi-Fi refresh.

## Retained

The canonical workspace, separate QA materials, historical backups, private pairing, restricted recovery collection and the protected combined build were retained. The 32.93 GB historical recovery collection, 9.69 GB Git area in the service-dependent earlier checkout, 7.95 GB QA emulator and 8.87 GB combined build were significant pre-cleanup allocations. These are inventory figures, not additional reclaimable capacity.

The earlier checkout still supplies local service configuration. Historical Admin and Bloom sources, local-only exports, protected credentials, signing material and evidence remain available. The disconnected QA launcher was not replaced in place. The isolated Android emulator, QA package, disposable service configuration and Docker volumes remain. No Docker prune, removal of an active dependency, or public deployment occurred.

See [startup and recovery](PREMIUM_ROLLBACK_PLAN.md) for the handling of private artifacts.

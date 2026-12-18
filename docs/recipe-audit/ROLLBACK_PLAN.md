# Recovery

The dry run rolls back automatically. No production changes to reverse. Discard a failed temporary transaction by closing the QA connection. For source changes, revert reviewed commits in reverse dependency order on a new branch. Preserve the pre-existing signed APK, private database and service configuration. Never reseed or uninstall.

For a future authorized data batch, stop writers, verify the backup and manifest, lock matched profiles by ID in one transaction and abort on drift. Restore only the reviewed columns and timestamps from the protected before-images if current values still match the patch. Validate counts, links, snapshots and derived views before resuming. Any broader restore requires a separate maintenance decision and a tested isolated restore first.

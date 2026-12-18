# Approval gate for sr18-1

No live SQL is authorized. No migration, seed or full catalogue import is needed. The proposed batch affects exactly 25 fields on 24 shared NutritionProfile rows. Set the 24 unsupported sugar zeros and one unsupported fibre zero to NULL only after review of PROFILE_PATCH.csv. The older notes derive some zeros from carbohydrate rather than reporting USDA measurements. This proposal favors explicit missingness. Leave foods, identities, meal logs, historical snapshots, household recipes, plans, shopping, inventory, favourites and archives unchanged.

Before approval reconcile every name to exactly one shared food ID, check profile values, source version and current timestamps, confirm how consumers display lower bounds, retain before-images by primary key, take a fresh backup and prove an isolated restore. Any mismatch cancels the batch. Confirm that historical views dependent on live joins will not silently change. Review the seed source at the same time to prevent reintroduction. A separate explicit approval must name this patch, database, before-image and window. No generic importer should run against the original system.

The rehearsal script only emits a transaction with temporary tables and unconditional rollback. It checks the QA database name. It stages values copied from the isolated QA tables. It cannot apply an original database change.

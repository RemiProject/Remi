# Reproduction and outcomes

Implementation commit `319d0b8c5ccf6a796f7bb85bf96223377863435e` on the cumulative draft branch.

| Check | Outcome |
| --- | --- |
| Mobile, node --test --test-concurrency=2 scripts/test-*.cjs, isolated backend | 769 passed, 0 failed, 0 skipped. 42.18 s |
| Backend, vitest run --maxWorkers=2 | 57 files, 517 passed, 0 failed, 0 skipped |
| Gateway, node --test lan/gateway.test.mjs | 3 passed, 0 failed, 0 skipped |
| Type checking and lint, both workspaces | PASS |
| [Mobile CI](https://github.com/RemiProject/Remi/actions/runs/50316935701) | PASS |
| [Backend CI](https://github.com/RemiProject/Remi/actions/runs/50316935704) | PASS, includes fresh database migration and replay, schema check and integration checks |
| Recompute and compare recipe files | PASS, backend/scripts/audit-recipes.mjs with pinned archive, --release --check |
| Isolated correction and inverse | PASS, see DATABASE_MIGRATION_REPORT |
| Daily completeness | PASS, backend/scripts/check-daily-coverage.mjs emitted transaction-local test tables. Verified measured zero, partial sugar, complete reading and missing item history. Rolled back |
| Dependency audit | PASS for production dependencies at audit time |
| Whitespace | git diff --check passed. No separate comprehensive formatter result claimed |

The three suites are distinct. Earlier counts of 764 and 516 refer to older commits. Passing tests do not clear missing physical scenarios. The Samsung QA binary preceded the final daily-summary edits. Production acceptance cannot be inferred from these checks.
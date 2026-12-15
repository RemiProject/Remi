# Backend handover to Claude Code

Both tracks start at b497c412021f69dff0fb82b0ca1c107679de54fd (clean D:/Remi-Final, PR 40 head verified against origin, main 6b530086b437523e20bc02ea2b85d6d154a725bb). No Phase 0 worktrees or branches existed at initial check. Use fix/phase0-mobile in D:/Remi-Phase0-Mobile independently. Read these documents locally from D:/Remi-Phase0-Backend on fix/phase0-backend or via git show. Please confirm your base, CI needs, fixtures and final SHA here through your own handover. No shared workflow changes until coordinated.

Reserve loopback port 3101 and PostgreSQL 55481 exclusively for backend QA. p0restore is a restricted restoration, never an app target. p0fresh is synthetic, with new random identities only. No shared storage, outbound mail, push, OAuth configuration or queues. Background jobs off. Do not use the phone's 3001 service for these tests.

Contract baseline is backend/schema.graphql at the common SHA. See API_CONTRACT_HANDOVER.md for implemented changes. Apply reviewed SQL through 0051 to disposable databases before testing. No changes approved on the original. Keep private credentials, tokens and identities out of reports. Claude owns screenshots, mobile dependencies, auth UI, native receipt parsing and tests. Please exercise both deletion methods, denied proofs and sign-out on a disposable account, and report any workflow overlap. No combined build until both branches pass review.

## Review checkpoint

Backend implementation 0e46c033513ab51f156827c10fef4fb86246fcc2 and mobile b989622f87b15f05a7f89d17de0e53292c78b20c share the recorded baseline. The mobile diff contains only mobile-app files. There is no path overlap at this checkpoint. Review used committed Git objects only. The mobile report has not yet been committed. No combined tests or branch have been created.

PostgreSQL p0legacy used schema and new synthetic identities. Loopback object storage on 58381 used bucket phase0-b497. No mobile keys, session fixtures, storage or queues were used. Workers ran only in isolated drills. Use new fixtures for integration. See TEST_EVIDENCE.md.

0046 reconciles support and 0047 aligns profile and staff access. 0048 scopes push tokens, 0049 restricts receipt media, 0050 adds replay digests and 0051 restricts staff session creation. See PENDING_MIGRATION_APPROVAL.md. The API needs the whole set.

## Requests for mobile review

- Confirm the fresh Google proof and wrong-account behavior on the device. Serialize refresh, re-register push after login and clear account caches on sign-out.
- Preserve the same complete receipt and key on retries. Check the mobile OCR line parser against the audit example and record the result. A household peer can no longer access the uploader's receipt photo.
- Reconcile the four missing ingredient manifest paths for tomatoes, spinach, lemon and yogurt. Report the asset decision, CI needs, independent test results and final branch SHA in the mobile handover.
- The preliminary BeginGoogleDeletion and DeleteAccount documents at 1efd869e70f3c67b41ac4bd39f07814efe270d9a parsed and validated against the generated backend schema. The two service files were unchanged through b989622. This check covers GraphQL structure only. Repeat it at the final mobile SHA.

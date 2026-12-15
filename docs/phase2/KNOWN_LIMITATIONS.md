# Remaining limitations

[Widget corrections and unified product rehearsal](CORRECTIONS_AND_INTEGRATION.md) contains the latest test results and original-package gates.

See [final closure](FINAL_CLOSURE.md) for the current build, emulator evidence and remaining Samsung checks. The report below describes the earlier Samsung baseline.

The launcher controls pinning, clipping, supported grid sizes, cached content and scheduling. There is no guaranteed immediate refresh after an external write, remote revocation or device restart. A fresh snapshot can display until the next authorization check. A single operation is supported per install. Wait for confirmation before another write. Very long labels can ellipsize. Additional devices, font settings, multiple active instances and launcher behavior require independent coverage.

iOS is disabled and unverified. Public production release remains on hold. The Phase 0 Google, camera barcode and OCR trials, dependency risk, distributed rate limits, retention, licensing, staff MFA, production secrets and approvals remain outstanding. Migrations 0046–0057 have no authorization on the original database. See also the Phase 1 limitations for locked-screen preview exposure, QA-only FCM, remote schedule lag, offline delivery and unverified SMTP and APNs. No paid service, deployment or Phase 3 work was introduced.

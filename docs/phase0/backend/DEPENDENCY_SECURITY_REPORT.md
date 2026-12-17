# Dependency disposition | 172174d12871d5a4834dfc385518016ebd666fb1

A20 contained 78 rows and 70 distinct advisory references. The pre-change backend pnpm audit matched all 42 backend references (3 critical, 14 high, 22 moderate, 3 low). ADVISORY_TRIAGE.csv maps each audited version, dependency relationship, advisory URL, exposure, installed replacement and disposition. All 36 mobile rows remain with Claude. Overlapping URLs count once in the global total.

| Path | Change and review |
|---|---|
| Direct mail | Nodemailer 7.0.13 to 10.6.7. Verification and reset tests cover application handling. No real SMTP delivery. |
| Direct images | Sharp 0.34.5 to 0.35.6. Real PNG creation and attachment storage tested on Windows. Recheck target platform binary installation. |
| Direct test tooling | Vitest 3.2.7 to 4.1.12. Mocker moved with it and tinypool left the installed graph. All unit and integration suites ran. |
| Transitive runtime | Version-specific fixes cover GraphQL tools, body-parser, multer, fast-uri, effect, cross-spawn and ws. Presence in a production tree is an exposure signal. No claim that every affected code path executes. |
| Build tooling | The ESLint and Nest CLI dependency minimatch 10.2.6 required a major change. An intermediate 11.0.8 audit still had one low severity finding. The targeted 11.0.10 override passed lint, types and build. |

Final pnpm audit --json and pnpm audit --prod --json returned zero advisories in this environment. The lockfile was checked by frozen installation with lifecycle scripts disabled. backend.cdx.json lists 761 distinct installed package/version components, including 462 in the production tree, from pnpm list --depth Infinity --json and its --prod variant. This inventory does not establish code reachability or artifact signatures. Recheck on the actual build platform. The package manager also reported two deprecation notices, @smithy/core 3.36.0 and node-domexception 1.0.0.

The voice prototype used npm ci --ignore-scripts --no-fund --no-audit, npm audit --json and npm test with 41 passes. PostgreSQL and S3 QA used the locally available image IDs documented in TEST_EVIDENCE.md. The optional fastembed 0.9.0 service, operating systems, native binaries, embedded SDK and container layers lack an independent vulnerability scan. No claim about the whole product's security follows from npm or pnpm results.

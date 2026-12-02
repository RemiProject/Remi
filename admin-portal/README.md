# Remy Control Center (admin portal)

Internal administrative console for Remy. It is a Next.js app that talks only to the existing Remy backend
(NestJS + the original PostgreSQL database). The browser never connects to PostgreSQL, and no separate
application database exists.

Phase 1 covers the secure foundation: staff sign-in, role-based access, audit logging, the application
shell (English/Arabic, light/dark), and the overview. Customers, support, data management, analytics,
and infrastructure modules are deliberately not implemented yet; they show an explicit "Not yet available" state.

## Ports

| Service                | Port | Notes                                               |
| ---------------------- | ---- | --------------------------------------------------- |
| Remy backend (NestJS)  | 3000 | Serves `/graphql`, `/health/*` and `/admin/api/*`   |
| Remy mobile (Metro)    | 8081 | Unchanged                                           |
| Control Center portal  | 3001 | This app                                            |

## Run locally

Prerequisites: Node 22.12+ (CI uses 24), pnpm 10, and the Remy backend running (Docker database on port 5433).

```powershell
# Terminal 1: backend (existing workflow)
cd D:\Remi-GitHub\backend
pnpm start:dev

# Terminal 2: administrative portal
cd D:\Remi-GitHub\admin-portal
Copy-Item .env.example .env.local   # then review the values; never commit .env.local
pnpm install
pnpm dev                            # http://localhost:3001
```

`ADMIN_API_ORIGIN` points the portal at the backend. Next.js reads `rewrites()` **at build time**, so if you
change it, restart `pnpm dev` or rebuild `pnpm build` before `pnpm start`.

## Checks

```powershell
pnpm typecheck
pnpm lint
pnpm test          # unit tests (translations, navigation, preferences)
pnpm build
```

Backend checks for the administrative foundation (run from `backend/`, against the **test** database only):

```powershell
# Apply reviewed migrations to the disposable test database
$env:DATABASE_URL_MIGRATOR = $env:DATABASE_URL_TEST; pnpm migrate
pnpm test                                            # includes admin unit tests
$env:ADMIN_LOGIN_RATE_LIMIT_PER_MIN = "1000"         # only for the scripted run
pnpm start                                           # with PORT=3100 and DATABASE_URL pointing at *_test
node scripts/verify-admin-foundation.mjs             # refuses any database not named *_test
```

## First Super Admin (secure provisioning)

There is no public registration and no default password. A Super Admin is always an existing, verified
Remy account that an operator promotes:

1. The person creates a normal Remy account in the mobile app and verifies their email.
2. An operator, with access to the server environment, runs (from `backend/`):

   ```powershell
   node --env-file-if-exists=.env scripts/bootstrap-admin-super.mjs --email person@example.com --dry-run
   node --env-file-if-exists=.env scripts/bootstrap-admin-super.mjs --email person@example.com
   ```

3. The script refuses to run if an active Super Admin already exists, creates the staff row with
   `mfaRequired = true`, and writes an audit entry.

**Current limitation:** staff with `mfaRequired = true` cannot sign in until MFA enrolment ships (see below).
So a bootstrapped Super Admin is provisioned but cannot yet use the portal. This is intentional: the portal
fails closed rather than allowing a privileged account without a second factor.

## Security model (Phase 1)

- Admin sessions are separate from customer sessions: their own table (`AdminSession`), their own cookies
  (`remy_admin_session`, HttpOnly, SameSite=Strict, Secure in production), and a CSRF token
  (`remy_admin_csrf`) that every state-changing request must echo in `x-admin-csrf`.
- Only SHA-256 hashes of session and CSRF tokens are stored.
- Sessions expire after an absolute lifetime (`ADMIN_SESSION_TTL_MIN`, default 480) and an idle timeout
  (`ADMIN_SESSION_IDLE_MIN`, default 30). Logout revokes the session on the server.
- Every request reloads the staff status and role permissions from the database, so suspension and revocation
  take effect on the next request.
- Deny by default: a route without a declared permission is refused. Denied attempts are audited.
- Sign-in failures all return the same response (`Invalid credentials`), whether the account is unknown,
  not staff, suspended, unverified, or MFA-blocked. Login is rate-limited to 5 attempts per minute per client.
- Audit rows (`AdminAuditLog`) are append-only: triggers block UPDATE, DELETE and TRUNCATE for every role,
  and the runtime role has those privileges revoked. Summaries drop password, token, hash and email keys.

## Environment

See [`.env.example`](.env.example). Placeholders only. Real values belong in `.env.local`, which is ignored by git.
Backend settings for administrative sessions (`ADMIN_SESSION_TTL_MIN`, `ADMIN_SESSION_IDLE_MIN`) live in
`backend/.env` and have safe defaults.

## Known limitations (Phase 1)

- MFA (TOTP) is not implemented. Staff with `mfaRequired = true` are refused at sign-in.
- Account recovery for staff is not implemented; a Super Admin handles recovery in this phase.
- No endpoints yet for assigning roles, creating custom roles, or suspending staff. The data model and the
  last-Super-Admin rule are not enforced by an API yet.
- Field-level restrictions for customer data arrive with the Customers module.
- Support, issue, device and analytics metrics are reported as "not measured" rather than estimated.
- Recharts is not used yet because no chart has real data to show. TanStack Table is used for the audit log.
- The shadcn/ui components are hand-written in the same style (`src/components/ui.tsx`). They were not
  generated with the shadcn CLI.

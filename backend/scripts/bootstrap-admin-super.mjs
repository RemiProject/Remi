// Provisions the first Super Admin. Run once, by an operator, against an existing verified customer account.
//
//   node --env-file-if-exists=.env scripts/bootstrap-admin-super.mjs --email <address> [--dry-run]
//
// Rules enforced here (the database enforces the rest):
//  - No credentials are created or printed. The account must already exist, be verified and be active.
//  - Refuses to run if an active Super Admin already exists (use the portal's team management instead).
//  - Writes an audit row. The staff row is created with mfaRequired = true, so sign-in stays blocked until
//    MFA enrolment exists; this script never sets mfaRequired to false.
//  - Uses DATABASE_URL_MIGRATOR when present (owner role), otherwise DATABASE_URL.
import { randomUUID } from 'node:crypto';
import pg from 'pg';

const SUPER_ADMIN_ROLE_ID = '5b1f0c10-0000-4000-8000-000000000001';

const args = process.argv.slice(2);
const emailIndex = args.indexOf('--email');
const email = emailIndex >= 0 ? String(args[emailIndex + 1] ?? '').trim().toLowerCase() : '';
const dryRun = args.includes('--dry-run');

if (!email || !email.includes('@') || email.length > 254) {
  console.error('Usage: node scripts/bootstrap-admin-super.mjs --email <address> [--dry-run]');
  process.exit(1);
}

const url = process.env.DATABASE_URL_MIGRATOR || process.env.DATABASE_URL;
if (!url) {
  console.error('DATABASE_URL (or DATABASE_URL_MIGRATOR) is required.');
  process.exit(1);
}

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  const [dbInfo] = (await client.query('SELECT current_database() AS db')).rows;
  console.log(`Target database: ${dbInfo.db}`);

  const seeded = await client.query('SELECT 1 FROM "AdminRole" WHERE "id" = $1', [SUPER_ADMIN_ROLE_ID]);
  if (seeded.rowCount === 0) {
    console.error('Migration 0038_admin_control_center has not been applied. Run "pnpm migrate" first.');
    process.exit(1);
  }

  const existingSuper = await client.query(
    `SELECT u."email" FROM "AdminStaffRole" sr
     JOIN "AdminStaff" s ON s."userId" = sr."staffUserId" AND s."status" = 'ACTIVE'
     JOIN "User" u ON u."id" = sr."staffUserId"
     WHERE sr."roleId" = $1 AND sr."revokedAt" IS NULL`,
    [SUPER_ADMIN_ROLE_ID],
  );
  if (existingSuper.rowCount > 0) {
    console.error('An active Super Admin already exists. Refusing to create another from this script.');
    process.exit(2);
  }

  const user = (
    await client.query(
      `SELECT "id", "emailVerifiedAt", "deletedAt" FROM "User" WHERE lower("email") = $1 AND "deletedAt" IS NULL`,
      [email],
    )
  ).rows[0];
  if (!user) {
    console.error('No active account matches that address. The person must register in the Remy app first.');
    process.exit(3);
  }
  if (!user.emailVerifiedAt) {
    console.error('That account has not verified its email address yet.');
    process.exit(3);
  }

  if (dryRun) {
    console.log('Dry run: the account is eligible. No changes were made.');
    process.exit(0);
  }

  await client.query('BEGIN');
  try {
    await client.query(
      `INSERT INTO "AdminStaff" ("userId", "status", "mfaRequired") VALUES ($1, 'ACTIVE', true)
       ON CONFLICT ("userId") DO NOTHING`,
      [user.id],
    );
    await client.query(
      `INSERT INTO "AdminStaffRole" ("id", "staffUserId", "roleId", "grantedByUserId")
       VALUES ($1, $2, $3, NULL)`,
      [randomUUID(), user.id, SUPER_ADMIN_ROLE_ID],
    );
    await client.query(
      `INSERT INTO "AdminAuditLog" ("id", "actorUserId", "action", "targetType", "targetId", "outcome", "summary")
       VALUES ($1, NULL, 'staff.bootstrap_super_admin', 'User', $2, 'SUCCESS', '{"source":"bootstrap-script"}'::jsonb)`,
      [randomUUID(), user.id],
    );
    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  }
  console.log('Super Admin provisioned. MFA is required for this account; sign-in stays blocked until MFA enrolment ships.');
} finally {
  await client.end();
}

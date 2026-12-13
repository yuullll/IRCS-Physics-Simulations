import { ensureSuperAdmin, openDatabase } from './db.mjs';

const DB_PATH = process.env.PHYSIM_DB_PATH || '/var/lib/physim-api/physim.db';
const username = process.env.SUPER_ADMIN_USERNAME;
const email = process.env.SUPER_ADMIN_EMAIL;
const initialPassword = process.env.SUPER_ADMIN_INITIAL_PASSWORD;

if (!username || !email || !initialPassword) {
  console.error(
    'Missing required env vars: SUPER_ADMIN_USERNAME, SUPER_ADMIN_EMAIL, SUPER_ADMIN_INITIAL_PASSWORD'
  );
  process.exit(1);
}

const db = await openDatabase(DB_PATH);
const seeded = await ensureSuperAdmin(db, { username, email, initialPassword });
db.close();
console.log(`[physim-api] Super administrator verified: ${seeded.username} <${seeded.email}> (${seeded.role})`);

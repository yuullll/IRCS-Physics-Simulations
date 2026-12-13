import { createApiServer } from './app.mjs';
import { ensureSuperAdmin, openDatabase } from './db.mjs';

const DB_PATH = process.env.PHYSIM_DB_PATH || '/var/lib/physim-api/physim.db';
const HOST = process.env.PHYSIM_HOST || '127.0.0.1';
const PORT = Number(process.env.PHYSIM_PORT || 4100);

async function main() {
  const db = await openDatabase(DB_PATH);

  // Seed protected super_admin account ONLY if provided via server-local environment variables.
  if (
    process.env.SUPER_ADMIN_USERNAME &&
    process.env.SUPER_ADMIN_EMAIL &&
    process.env.SUPER_ADMIN_INITIAL_PASSWORD
  ) {
    await ensureSuperAdmin(db, {
      username: process.env.SUPER_ADMIN_USERNAME,
      email: process.env.SUPER_ADMIN_EMAIL,
      initialPassword: process.env.SUPER_ADMIN_INITIAL_PASSWORD,
    });
  }

  const server = createApiServer(db);

  server.listen(PORT, HOST, () => {
    console.log(`[physim-api] Listening on http://${HOST}:${PORT} (db: ${DB_PATH})`);
  });

  const shutdown = signal => {
    console.log(`[physim-api] Received ${signal}, shutting down cleanly...`);
    server.close(() => {
      try {
        db.close();
      } catch {
        // Ignore close errors
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch(err => {
  console.error('[physim-api] Fatal startup error:', err);
  process.exit(1);
});

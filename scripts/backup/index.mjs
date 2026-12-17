// Full Supabase backup: Postgres dump + all Storage files.
// Usage: npm run backup [-- <outDir>]   (default ../backups/<YYYY-MM-DD>)
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { loadEnv, requireVars } from './env.mjs';
import { backupDatabase } from './db.mjs';
import { backupStorage } from './storage.mjs';

const env = loadEnv();
requireVars(env, ['VITE_SUPABASE_URL', 'SUPABASE_SECRET_KEY', 'SUPABASE_DB_PASSWORD']);

const day = new Date().toISOString().slice(0, 10);
const root = resolve(process.argv[2] || join(process.cwd(), '..', 'backups', day));
const dbDir = join(root, 'db');
const storageDir = join(root, 'storage');
mkdirSync(dbDir, { recursive: true });
mkdirSync(storageDir, { recursive: true });

console.log(`Backup → ${root}`);
backupDatabase(env, dbDir);
const manifest = await backupStorage(env, storageDir);
const failed = Object.values(manifest).reduce((n, b) => n + b.errors.length, 0);
console.log(failed ? `Done with ${failed} storage errors` : 'Done ✓');
process.exit(failed ? 1 : 0);

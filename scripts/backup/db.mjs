// Dumps the Postgres database with local pg_dump through the IPv4 session pooler.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

function poolerUrl() {
  const file = resolve(process.cwd(), 'supabase/.temp/pooler-url');
  return readFileSync(file, 'utf8').trim();
}

function connectionString(password) {
  const url = new URL(poolerUrl());
  url.password = password;
  return url.toString();
}

function pgDump(conn, args, outFile) {
  execFileSync('pg_dump', [...args, '--no-owner', '--no-privileges', '-f', outFile, conn], {
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  console.log(`  ✓ ${outFile}`);
}

export function backupDatabase(env, outDir) {
  const conn = connectionString(env.SUPABASE_DB_PASSWORD);
  console.log('DB: dumping…');
  // public: full schema + data, custom format (restore with pg_restore) and plain SQL (human readable)
  pgDump(conn, ['-n', 'public', '-Fc'], join(outDir, 'public.dump'));
  pgDump(conn, ['-n', 'public'], join(outDir, 'public.sql'));
  // auth users + storage metadata: data only (schemas are managed by Supabase)
  pgDump(conn, ['--data-only', '-t', 'auth.users', '-t', 'auth.identities'], join(outDir, 'auth-data.sql'));
  pgDump(conn, ['--data-only', '-n', 'storage'], join(outDir, 'storage-data.sql'));
}

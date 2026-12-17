// Downloads every object of every Supabase Storage bucket via the Storage REST API.
import { mkdirSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';

const PAGE = 1000;
const CONCURRENCY = 8;

function client(env) {
  const base = `${env.VITE_SUPABASE_URL}/storage/v1`;
  const headers = { apikey: env.SUPABASE_SECRET_KEY, Authorization: `Bearer ${env.SUPABASE_SECRET_KEY}` };
  const call = async (path, init = {}) => {
    const res = await fetch(`${base}${path}`, { ...init, headers: { ...headers, ...init.headers } });
    if (!res.ok) throw new Error(`${init.method || 'GET'} ${path} -> ${res.status} ${await res.text()}`);
    return res;
  };
  return { call };
}

async function listFiles({ call }, bucket, prefix = '') {
  const files = [];
  for (let offset = 0; ; offset += PAGE) {
    const res = await call(`/object/list/${bucket}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix, limit: PAGE, offset, sortBy: { column: 'name', order: 'asc' } }),
    });
    const items = await res.json();
    for (const it of items) {
      const path = prefix ? `${prefix}/${it.name}` : it.name;
      if (it.id === null) files.push(...(await listFiles({ call }, bucket, path))); // folder
      else files.push({ path, size: it.metadata?.size ?? 0 });
    }
    if (items.length < PAGE) return files;
  }
}

// Windows forbids <>:"|?* in file names; original paths are kept in manifest.json.
const safeSegment = (s) => s.replace(/[<>:"|?*]/g, '_');

async function download({ call }, bucket, file, outDir) {
  const dest = join(outDir, bucket, ...file.path.split('/').map(safeSegment));
  if (existsSync(dest) && statSync(dest).size === file.size) return 'skipped';
  const res = await call(`/object/${bucket}/${file.path.split('/').map(encodeURIComponent).join('/')}`);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, Buffer.from(await res.arrayBuffer()));
  return 'downloaded';
}

async function runPool(items, worker) {
  let i = 0;
  const errors = [];
  await Promise.all(Array.from({ length: CONCURRENCY }, async () => {
    while (i < items.length) {
      const item = items[i++];
      try { await worker(item); } catch (e) { errors.push(`${item.path}: ${e.message}`); }
    }
  }));
  return errors;
}

export async function backupStorage(env, outDir) {
  const api = client(env);
  const buckets = await (await api.call('/bucket')).json();
  const manifest = {};
  for (const { name } of buckets) {
    const files = await listFiles(api, name);
    console.log(`Storage: bucket "${name}" — ${files.length} files`);
    const errors = await runPool(files, (f) => download(api, name, f, outDir));
    manifest[name] = { files, errors };
    errors.forEach((e) => console.error(`  ✗ ${e}`));
  }
  writeFileSync(join(outDir, 'manifest.json'), JSON.stringify({ buckets, manifest }, null, 2));
  return manifest;
}

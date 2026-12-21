// Memindahkan website dari PostgreSQL + folder storage/uploads ke Cloudflare D1 + R2.
//
//   npm run pindah            ke D1 dan R2 lokal (untuk dicoba dengan npm run dev / npm run preview)
//   npm run pindah -- --remote  ke Cloudflare sungguhan (perlu npx wrangler login lebih dulu)
//
// Langkahnya:
// 1. Membaca semua tabel dari PostgreSQL lama lalu membuat data/d1-data.sql.
// 2. Menerapkan struktur tabel (db/migrations) dan mengisi D1 dengan data tersebut.
// 3. Mengunduh gambar yang belum ada di storage/uploads dari website WordPress lama.
// 4. Membuat gambar pratinjau share 1200x630 (JPEG) untuk setiap gambar.
// 5. Mengunggah semua file ke R2. File yang sudah ada dengan ukuran sama dilewati.
//
// Aman diulang: isi D1 diganti seluruhnya dengan data PostgreSQL setiap kali dijalankan.
// Jadi JANGAN jalankan --remote lagi setelah admin mulai mengedit website di Cloudflare.

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { getPlatformProxy } from 'wrangler';
import { all, pool } from './postgres/pg';

const remote = process.argv.includes('--remote');
const where = remote ? '--remote' : '--local';
const root = process.cwd();
const DATA = path.join(root, 'data');
const UPLOADS = path.join(root, 'storage', 'uploads');
const OG_DIR = path.join(DATA, 'og');
const LEGACY = (process.env.LEGACY_MEDIA_BASE || 'https://smklimpung.id/wp-content/uploads').replace(/\/$/, '');
const DB_NAME = 'smk-limpung';
const TYPES: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', ttf: 'font/ttf', woff: 'font/woff' };

function wrangler(args: string[]) {
  // Keluaran berhasil disembunyikan agar ringkas; pesan galat tetap tampil.
  const r = spawnSync(`npx wrangler ${args.join(' ')}`, { stdio: ['inherit', 'ignore', 'inherit'], shell: true, cwd: root, env: { ...process.env, WRANGLER_HIDE_BANNER: 'true' } });
  if (r.status !== 0) throw new Error(`Perintah gagal: wrangler ${args.join(' ')}`);
}

/* ---------- 1. Data ---------- */

function sqlValue(v: unknown): string {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'boolean') return v ? '1' : '0';
  if (typeof v === 'number' || typeof v === 'bigint') return String(v);
  if (v instanceof Date) return `'${v.toISOString()}'`;
  return `'${String(v).replace(/'/g, "''")}'`;
}

// Urutan penting karena relasi antar tabel.
const TABLES: [string, string][] = [
  ['users', 'id'],
  ['terms', 'id'],
  ['media', 'id'],
  ['contents', 'id'],
  ['content_terms', 'content_id, term_id'],
  ['menu_items', 'parent_id NULLS FIRST, id'],
  ['staff', 'id'],
  ['settings', 'key'],
];

async function exportData(): Promise<Record<string, number>> {
  const lines = ['PRAGMA defer_foreign_keys = true;'];
  for (const [table] of [...TABLES].reverse()) lines.push(`DELETE FROM ${table};`);
  lines.push('DELETE FROM admin_sessions;', 'DELETE FROM login_attempts;');
  const counts: Record<string, number> = {};
  for (const [table, order] of TABLES) {
    const rows = await all(`SELECT * FROM ${table} ORDER BY ${order}`);
    counts[table] = rows.length;
    for (const row of rows) {
      const cols = Object.keys(row);
      lines.push(`INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map((c) => sqlValue(row[c])).join(', ')});`);
    }
  }
  fs.mkdirSync(DATA, { recursive: true });
  fs.writeFileSync(path.join(DATA, 'd1-data.sql'), `${lines.join('\n')}\n`);
  return counts;
}

/* ---------- 2. Daftar file ---------- */

async function mediaPaths(): Promise<string[]> {
  const set = new Set<string>();
  const add = (p: string) => {
    let clean = p.split(/[?#]/)[0];
    try { clean = decodeURIComponent(clean); } catch { /* biarkan apa adanya */ }
    if (clean && !clean.startsWith('foto/') && !clean.split('/').some((x) => !x || x === '..') && TYPES[(clean.split('.').pop() || '').toLowerCase()]) set.add(clean);
  };
  for (const m of await all<{ path: string }>('SELECT path FROM media')) add(m.path);
  for (const c of await all<{ content_html: string }>('SELECT content_html FROM contents')) {
    for (const m of c.content_html.matchAll(/\/uploads\/([^"'\s)<>]+)/g)) add(m[1]);
  }
  for (const s of await all<{ photo: string }>(`SELECT photo FROM staff WHERE photo LIKE '/uploads/%'`)) add(s.photo.slice('/uploads/'.length));
  return [...set].sort();
}

async function ensureLocal(rel: string): Promise<boolean> {
  const file = path.join(UPLOADS, rel);
  if (fs.existsSync(file)) return true;
  try {
    const res = await fetch(`${LEGACY}/${rel.split('/').map(encodeURIComponent).join('/')}`, { signal: AbortSignal.timeout(30000) });
    if (!res.ok) return false;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
    return true;
  } catch {
    return false;
  }
}

async function ensureOg(rel: string): Promise<string | null> {
  if (!/\.(jpe?g|png|webp|gif)$/i.test(rel)) return null;
  const out = path.join(OG_DIR, `${rel}.jpg`);
  if (fs.existsSync(out)) return out;
  try {
    const buf = await sharp(path.join(UPLOADS, rel), { limitInputPixels: 80_000_000 })
      .rotate()
      .resize(1200, 630, { fit: 'cover', position: 'attention' })
      .flatten({ background: '#ffffff' })
      .jpeg({ quality: 78, mozjpeg: true })
      .toBuffer();
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, buf);
    return out;
  } catch {
    return null;
  }
}

async function pool6<T>(items: T[], fn: (x: T, i: number) => Promise<void>, size = 6) {
  let next = 0;
  await Promise.all(Array.from({ length: size }, async () => {
    while (next < items.length) { const i = next++; await fn(items[i], i); }
  }));
}

/* ---------- 3. R2 ---------- */

async function r2Proxy() {
  // Untuk --remote dibuat konfigurasi sementara yang menghubungkan binding MEDIA ke R2 sungguhan.
  const config = JSON.parse(fs.readFileSync(path.join(root, 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  const temp = path.join(DATA, 'wrangler.pindah.json');
  fs.writeFileSync(temp, JSON.stringify({
    name: config.name,
    compatibility_date: config.compatibility_date,
    r2_buckets: config.r2_buckets.map((b: object) => ({ ...b, remote })),
  }, null, 2));
  return getPlatformProxy<{ MEDIA: R2Bucket }>({ configPath: temp, envFiles: [], remoteBindings: remote });
}

async function main() {
  console.log(`Tujuan: Cloudflare ${remote ? 'SUNGGUHAN (remote)' : 'lokal'}\n`);

  console.log('1. Membaca data dari PostgreSQL...');
  const counts = await exportData();
  console.log('   ', Object.entries(counts).map(([t, n]) => `${t} ${n}`).join(', '));

  console.log('\n2. Mengisi D1...');
  wrangler(['d1', 'migrations', 'apply', DB_NAME, where]);
  wrangler(['d1', 'execute', DB_NAME, where, '--file', 'data/d1-data.sql', '--yes']);
  console.log('    D1 terisi.');

  console.log('\n3. Menyiapkan file gambar...');
  const paths = await mediaPaths();
  const missing: string[] = [];
  let downloaded = 0;
  await pool6(paths, async (rel) => {
    const existed = fs.existsSync(path.join(UPLOADS, rel));
    if (!(await ensureLocal(rel))) missing.push(rel);
    else if (!existed) downloaded += 1;
  });
  console.log(`    ${paths.length} file, ${downloaded} baru diunduh dari ${LEGACY}, ${missing.length} tidak ditemukan.`);

  console.log('\n4. Membuat gambar pratinjau share...');
  const ready = paths.filter((p) => !missing.includes(p));
  const og = new Map<string, string>();
  await pool6(ready, async (rel) => { const out = await ensureOg(rel); if (out) og.set(rel, out); }, 4);
  console.log(`    ${og.size} gambar pratinjau.`);

  console.log('\n5. Mengunggah ke R2...');
  const proxy = await r2Proxy();
  const bucket = proxy.env.MEDIA;
  let uploaded = 0;
  let skipped = 0;
  const jobs: [string, string, string][] = [];
  for (const rel of ready) {
    jobs.push([`uploads/${rel}`, path.join(UPLOADS, rel), TYPES[(rel.split('.').pop() || '').toLowerCase()]]);
    const o = og.get(rel);
    if (o) jobs.push([`og/${rel}.jpg`, o, 'image/jpeg']);
  }
  await pool6(jobs, async ([key, file, type], i) => {
    const data = fs.readFileSync(file);
    const head = await bucket.head(key);
    if (head && head.size === data.length) { skipped += 1; return; }
    await bucket.put(key, data, { httpMetadata: { contentType: type } });
    uploaded += 1;
    if ((i + 1) % 100 === 0) console.log(`    ${i + 1}/${jobs.length}`);
  }, remote ? 8 : 4);
  await proxy.dispose();
  console.log(`    ${uploaded} diunggah, ${skipped} sudah ada.`);

  if (missing.length) {
    fs.writeFileSync(path.join(DATA, 'gambar-hilang.txt'), `${missing.join('\n')}\n`);
    console.log(`\nPerhatian: ${missing.length} gambar tidak ditemukan di website lama. Daftarnya di data/gambar-hilang.txt`);
  }
  console.log('\nSelesai.');
}

main()
  .catch((e) => { console.error(`\nGagal: ${(e as Error).message}`); process.exitCode = 1; })
  .finally(() => pool.end());

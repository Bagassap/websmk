// Menyalakan atau mematikan database PostgreSQL lama di data/postgres (port 5433).
// Hanya dibutuhkan untuk memindahkan data ke Cloudflare D1 (npm run pindah).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const dataDir = path.join(root, 'data', 'postgres');
const logFile = path.join(root, 'data', 'postgres.log');
const envFile = path.join(root, '.env.postgres');

if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

function pgBin(): string {
  const candidates = [process.env.PG_BIN, 'C:/Program Files/PostgreSQL/16/bin', 'C:/laragon/bin/postgresql/postgresql-14.5-1/bin'].filter((d): d is string => !!d);
  const found = candidates.find((d) => fs.existsSync(path.join(d, process.platform === 'win32' ? 'pg_ctl.exe' : 'pg_ctl')));
  if (!found) throw new Error('PostgreSQL tidak ditemukan. Isi PG_BIN di .env.postgres dengan folder bin PostgreSQL.');
  return found;
}

function run(args: string[]): number | null {
  const r = spawnSync(path.join(pgBin(), 'pg_ctl'), args, { stdio: 'ignore', windowsHide: true, timeout: 120000 });
  if (r.error) throw r.error;
  return r.status;
}

const isRunning = () => fs.existsSync(path.join(dataDir, 'PG_VERSION')) && run(['status', '-D', dataDir]) === 0;

const commands: Record<string, () => void> = {
  start() {
    if (!fs.existsSync(path.join(dataDir, 'PG_VERSION'))) throw new Error(`Data PostgreSQL tidak ditemukan di ${dataDir}.`);
    if (isRunning()) return console.log('Database sudah berjalan.');
    if (run(['start', '-w', '-D', dataDir, '-l', logFile]) !== 0) throw new Error(`Database gagal dijalankan. Lihat ${logFile}`);
    console.log('Database berjalan di 127.0.0.1:5433.');
  },
  stop() {
    if (!isRunning()) return console.log('Database tidak sedang berjalan.');
    run(['stop', '-m', 'fast', '-w', '-D', dataDir]);
    console.log('Database dihentikan.');
  },
};

try {
  const cmd = commands[process.argv[2] ?? ''];
  if (cmd) cmd(); else console.log('Pakai: npm run pg:start | pg:stop');
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}

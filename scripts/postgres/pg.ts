// Koneksi ke database PostgreSQL lama, hanya untuk skrip pemindahan ke Cloudflare.
import fs from 'node:fs';
import path from 'node:path';
import { Pool, type QueryResultRow } from 'pg';

const envFile = path.join(process.cwd(), '.env.postgres');
if (!process.env.DATABASE_URL && fs.existsSync(envFile)) process.loadEnvFile(envFile);
if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL tidak ada. Isi di .env.postgres.');

export const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 4 });
export const all = async <T extends QueryResultRow = Record<string, any>>(text: string, params?: unknown[]): Promise<T[]> =>
  (await pool.query<T>(text, params)).rows;

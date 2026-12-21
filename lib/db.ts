import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';

// Database Cloudflare D1 (SQLite). Query memakai penanda $1, $2, ... seperti sebelumnya
// lalu diubah ke ?1, ?2 milik D1. Tanggal disimpan sebagai teks ISO 8601 (UTC).

/** Waktu sekarang dalam format yang sama dengan Date.toISOString(). */
export const NOW = "strftime('%Y-%m-%dT%H:%M:%fZ','now')";

type Row = Record<string, any>;

export async function d1(): Promise<D1Database> {
  return (await getCloudflareContext({ async: true })).env.DB;
}

const toParam = (v: unknown) => {
  if (v === undefined) return null;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v instanceof Date) return v.toISOString();
  return v;
};

export async function prepare(sql: string, params: unknown[] = []) {
  const stmt = (await d1()).prepare(sql.replace(/\$(\d+)/g, '?$1'));
  return params.length ? stmt.bind(...params.map(toParam)) : stmt;
}

export const all = async <T = Row>(sql: string, params?: unknown[]): Promise<T[]> =>
  (await (await prepare(sql, params)).all<T>()).results;

export const one = async <T = Row>(sql: string, params?: unknown[]): Promise<T | null> =>
  (await (await prepare(sql, params)).first<T>()) ?? null;

/** Menjalankan perintah yang mengubah data. `changes` adalah jumlah baris yang berubah. */
export async function q(sql: string, params?: unknown[]) {
  const r = await (await prepare(sql, params)).run();
  return { changes: r.meta.changes ?? 0, lastId: Number(r.meta.last_row_id) };
}

/** Beberapa perintah dalam satu transaksi. */
export async function batch(list: [string, unknown[]?][]) {
  const db = await d1();
  const stmts = await Promise.all(list.map(([sql, params]) => prepare(sql, params)));
  if (stmts.length) await db.batch(stmts);
}

/** Pelanggaran UNIQUE di SQLite. */
export const isUniqueError = (e: unknown) => /UNIQUE constraint failed/i.test(String((e as Error)?.message ?? e));

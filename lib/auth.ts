import 'server-only';
import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { NOW, one, q } from './db';

const COOKIE = 'smk.sid';
const MAX_AGE = 8 * 3600;

async function hash(token: string) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export type AdminUser = { id: number; name: string; mustChange: boolean };

async function isHttps() {
  const h = await headers();
  return h.get('x-forwarded-proto') === 'https' || new URL(process.env.SITE_URL || 'http://localhost').protocol === 'https:';
}

export async function createSession(userId: number) {
  const token = randomToken();
  const expires = new Date(Date.now() + MAX_AGE * 1000);
  await q(`DELETE FROM admin_sessions WHERE expires_at < ${NOW}`);
  await q('INSERT INTO admin_sessions (token_hash, user_id, expires_at) VALUES ($1, $2, $3)', [await hash(token), userId, expires]);
  (await cookies()).set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: await isHttps(), path: '/admin', maxAge: MAX_AGE });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await q('DELETE FROM admin_sessions WHERE token_hash = $1', [await hash(token)]);
  jar.set(COOKIE, '', { path: '/admin', maxAge: 0 });
}

/** Menghapus sesi lain milik pengguna, misalnya setelah password diganti. */
export async function dropOtherSessions(userId: number) {
  const token = (await cookies()).get(COOKIE)?.value || '';
  await q('DELETE FROM admin_sessions WHERE user_id = $1 AND token_hash <> $2', [userId, await hash(token)]);
}

export const getUser = cache(async (): Promise<AdminUser | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const u = await one<{ id: number; name: string; must_change_password: number }>(
    `SELECT u.id, u.name, u.must_change_password FROM admin_sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > ${NOW}`, [await hash(token)]);
  return u ? { id: u.id, name: u.name, mustChange: !!u.must_change_password } : null;
});

/** Wajib login. Selama password awal belum diganti, hanya halaman password yang boleh dibuka. */
export async function requireUser(opts: { allowMustChange?: boolean } = {}): Promise<AdminUser> {
  const user = await getUser();
  if (!user) redirect('/admin/login');
  if (user.mustChange && !opts.allowMustChange) redirect('/admin/password');
  return user;
}

// Pembatas percobaan login per alamat IP, disimpan di D1 agar berlaku di semua server Cloudflare.
const WINDOW = 15 * 60 * 1000;
const LIMIT = 8;

export async function clientIp() {
  const h = await headers();
  return h.get('cf-connecting-ip') || h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',')[0].trim() || 'lokal';
}
export async function isLimited(ip: string) {
  const a = await one<{ count: number }>('SELECT count FROM login_attempts WHERE ip = $1 AND first_at > $2', [ip, Date.now() - WINDOW]);
  return !!a && a.count >= LIMIT;
}
export async function recordFailure(ip: string) {
  const now = Date.now();
  await q(`INSERT INTO login_attempts (ip, count, first_at) VALUES ($1, 1, $2)
    ON CONFLICT (ip) DO UPDATE SET
      count = CASE WHEN login_attempts.first_at > $3 THEN login_attempts.count + 1 ELSE 1 END,
      first_at = CASE WHEN login_attempts.first_at > $3 THEN login_attempts.first_at ELSE $2 END`, [ip, now, now - WINDOW]);
}
export const clearFailures = async (ip: string) => { await q('DELETE FROM login_attempts WHERE ip = $1', [ip]); };

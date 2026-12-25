import 'server-only';
import { cookies, headers } from 'next/headers';

/*
 * Gerbang admin: halaman /admin hanya muncul di perangkat yang pernah membuka link rahasia
 * /k/<ADMIN_KEY>. Perangkat lain melihat halaman 404 biasa, sehingga alamat admin tersembunyi.
 * ADMIN_KEY disimpan sebagai secret Cloudflare (bukan di kode, karena repo ini publik).
 */

export const GATE_COOKIE = 'smk.gate';
export const GATE_MAX_AGE = 180 * 24 * 3600; // 180 hari

const adminKey = () => (process.env.ADMIN_KEY || '').trim();

/** Nilai cookie gerbang: HMAC dari kunci, jadi kuncinya sendiri tidak pernah disimpan di browser. */
export async function gateToken(): Promise<string> {
  const key = adminKey();
  if (!key) return '';
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', k, new TextEncoder().encode('gerbang-admin-v1'));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Bandingkan dua teks tanpa bocor lewat lama waktu proses. */
export function sameText(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export const isAdminKey = (value: string) => { const key = adminKey(); return !!key && sameText(value, key); };

/** true bila perangkat ini sudah melewati gerbang (atau gerbang belum diaktifkan). */
export async function hasGate(): Promise<boolean> {
  const token = await gateToken();
  if (!token) return true;
  return sameText((await cookies()).get(GATE_COOKIE)?.value || '', token);
}

export async function isHttpsRequest() {
  const h = await headers();
  return h.get('x-forwarded-proto') === 'https' || new URL(process.env.SITE_URL || 'http://localhost').protocol === 'https:';
}

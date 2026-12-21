import 'server-only';
import { getCloudflareContext } from '@opennextjs/cloudflare';

// File unggahan disimpan di Cloudflare R2.
// - uploads/<path>   file asli yang tampil di website (/uploads/<path>)
// - og/<path>.jpg    gambar pratinjau share 1200x630 (/og/<path>)

export async function bucket(): Promise<R2Bucket> {
  return (await getCloudflareContext({ async: true })).env.MEDIA;
}

export const uploadKey = (p: string) => `uploads/${p}`;
export const ogKey = (p: string) => `og/${p}.jpg`;

/** Path relatif yang aman: tanpa .., tanpa garis miring terbalik. */
export function safePath(parts: string[]): string | null {
  const decoded = parts.map((p) => { try { return decodeURIComponent(p); } catch { return '..'; } });
  if (decoded.some((p) => !p || p === '.' || p === '..' || /[\\/\0]/.test(p))) return null;
  return decoded.join('/');
}

export async function serveObject(key: string, type: string, request: Request, maxAge = 2592000): Promise<Response | null> {
  const obj = await (await bucket()).get(key, { onlyIf: request.headers });
  if (!obj) return null;
  const headers = new Headers({
    'Content-Type': type,
    'Cache-Control': `public, max-age=${maxAge}`,
    'X-Content-Type-Options': 'nosniff',
    ETag: obj.httpEtag,
  });
  if (!('body' in obj) || !obj.body) return new Response(null, { status: 304, headers });
  headers.set('Content-Length', String(obj.size));
  return new Response(obj.body, { headers });
}

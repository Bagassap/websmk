import { ogKey, safePath, serveObject } from '@/lib/storage';

// Gambar pratinjau share (WhatsApp, Facebook): JPEG 1200x630 yang dibuat saat gambar diunggah.
// Jika belum ada, dipakai gambar cadangan berlogo sekolah.

export const dynamic = 'force-dynamic';

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const rel = safePath((await params).path);
  const found = rel && rel !== 'default' ? await serveObject(ogKey(rel), 'image/jpeg', request, 86400) : null;
  return found ?? Response.redirect(new URL('/og-default.jpg', request.url), 302);
}

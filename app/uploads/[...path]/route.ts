import { safePath, serveObject, uploadKey } from '@/lib/storage';

export const dynamic = 'force-dynamic';

const TYPES: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', ttf: 'font/ttf', woff: 'font/woff' };

export async function GET(request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const rel = safePath((await params).path);
  const type = rel && TYPES[(rel.split('.').pop() || '').toLowerCase()];
  if (!rel || !type) return new Response(null, { status: 404 });
  return (await serveObject(uploadKey(rel), type, request)) ?? new Response(null, { status: 404 });
}

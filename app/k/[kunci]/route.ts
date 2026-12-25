import { GATE_COOKIE, GATE_MAX_AGE, gateToken, isAdminKey, isHttpsRequest } from '@/lib/gate';

export const dynamic = 'force-dynamic';

/** Link rahasia admin: /k/<ADMIN_KEY>. Kunci benar = perangkat ini boleh membuka /admin. Salah = 404. */
export async function GET(_request: Request, { params }: { params: Promise<{ kunci: string }> }) {
  const { kunci } = await params;
  if (!isAdminKey(decodeURIComponent(kunci))) {
    return new Response('Not Found', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
  }
  const secure = (await isHttpsRequest()) ? '; Secure' : '';
  return new Response(null, {
    status: 303,
    headers: {
      Location: '/admin/login',
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Robots-Tag': 'noindex',
      'Set-Cookie': `${GATE_COOKIE}=${await gateToken()}; Path=/admin; Max-Age=${GATE_MAX_AGE}; HttpOnly; SameSite=Lax${secure}`,
    },
  });
}

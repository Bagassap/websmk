export const dynamic = 'force-dynamic';

// /admin sengaja tidak disebut agar alamatnya tidak terbaca; halaman admin sudah memakai noindex.
export function GET() {
  const base = (process.env.SITE_URL || '').replace(/\/$/, '');
  return new Response(`User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

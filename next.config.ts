import type { NextConfig } from 'next';
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';

const dev = process.env.NODE_ENV !== 'production';

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self'${dev ? ' ws:' : ''}`,
  'frame-src https://www.youtube-nocookie.com https://www.youtube.com https://www.google.com',
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join('; ');

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: process.cwd() },
  // Foto sudah dikompres ke WebP saat diunggah, jadi tidak perlu layanan pengubah gambar.
  images: { unoptimized: true },
  // Isi berita dan unggahan gambar dari panel admin bisa lebih dari 1 MB.
  experimental: { serverActions: { bodySizeLimit: '10mb' } },
  async redirects() {
    return [
      { source: '/organisasi', destination: '/ekstrakurikuler', permanent: true },
      // Alamat gambar WordPress lama.
      { source: '/wp-content/uploads/:path*', destination: '/uploads/:path*', permanent: true },
    ];
  },
  async headers() {
    const base = [
      { key: 'Content-Security-Policy', value: csp },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
    ];
    return [
      { source: '/:path*', headers: base },
      { source: '/foto/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000' }] },
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'no-store' }] },
      { source: '/admin', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Cache-Control', value: 'no-store' }] },
      { source: '/k/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }, { key: 'Referrer-Policy', value: 'no-referrer' }] },
    ];
  },
};

export default config;

// Saat `npm run dev`, D1 dan R2 lokal (folder .wrangler) bisa dipakai lewat getCloudflareContext().
if (dev) initOpenNextCloudflareForDev();

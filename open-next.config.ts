import { defineCloudflareConfig } from '@opennextjs/cloudflare';

// Semua halaman dibuat saat diminta dan langsung membaca D1, jadi tidak perlu cache tambahan.
export default defineCloudflareConfig({});

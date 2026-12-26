'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { FLASH } from '@/lib/flash';
import { announceChange } from '@/components/LiveRefresh';
import { showToast } from './Dialog';

/** Menampilkan pesan dari ?pesan=kode sebagai toast di tengah halaman, lalu menghapusnya dari alamat. */
export default function Flash() {
  const pathname = usePathname();
  const code = useSearchParams().get('pesan') || '';

  useEffect(() => {
    if (!code) return;
    const msg = FLASH[code];
    if (msg) showToast(msg.text, msg.error ? 'error' : 'success');
    // Beri tahu tab lain (website, halaman admin lain) agar ikut memuat data terbaru.
    if (msg && !msg.error) announceChange();
    const url = new URL(window.location.href);
    url.searchParams.delete('pesan');
    // State null (bukan window.history.state) agar router Next.js ikut tahu ?pesan sudah hilang;
    // tanpa itu, pesan yang sama tidak muncul lagi saat formulir disimpan berkali-kali.
    window.history.replaceState(null, '', url.pathname + url.search);
  }, [code, pathname]);

  return null;
}

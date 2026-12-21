'use client';

import { useEffect, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { FLASH } from '@/lib/flash';

/** Menampilkan pesan dari ?pesan=kode, lalu menghapusnya dari alamat agar tidak muncul lagi saat dimuat ulang. */
export default function Flash() {
  const pathname = usePathname();
  const code = useSearchParams().get('pesan') || '';
  const [shown, setShown] = useState<{ code: string; path: string } | null>(null);

  // Hanya bergantung pada kode dan halaman, agar setShown tidak memicu effect ini lagi.
  useEffect(() => {
    if (!code) return;
    setShown({ code, path: pathname });
    const url = new URL(window.location.href);
    url.searchParams.delete('pesan');
    window.history.replaceState(window.history.state, '', url.pathname + url.search);
  }, [code, pathname]);

  const msg = FLASH[code || (shown?.path === pathname ? shown.code : '')];
  if (!msg) return null;
  return <p className={msg.error ? 'error' : 'flash'} role={msg.error ? 'alert' : 'status'}>{msg.text}</p>;
}

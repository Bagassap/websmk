'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

const CHANNEL = 'smk-perubahan';
// Saat tab kembali dibuka, data dimuat ulang paling sering sekali per jeda ini (hemat kuota Cloudflare).
const FOCUS_GAP = 30_000;

/** Dipanggil admin setelah berhasil menyimpan: tab lain di browser yang sama ikut diperbarui. */
export function announceChange() {
  try {
    const ch = new BroadcastChannel(CHANNEL);
    ch.postMessage(Date.now());
    ch.close();
  } catch {}
}

/** Memperbarui isi halaman tanpa refresh: langsung ketika admin menyimpan di tab lain,
 *  dan ketika tab yang lama ditinggal dibuka kembali. Posisi gulir dan isian tidak hilang. */
export default function LiveRefresh() {
  const router = useRouter();

  useEffect(() => {
    let last = Date.now();
    const refresh = () => { last = Date.now(); router.refresh(); };
    let ch: BroadcastChannel | null = null;
    try {
      ch = new BroadcastChannel(CHANNEL);
      ch.onmessage = refresh;
    } catch {}
    const onVisible = () => {
      if (document.visibilityState === 'visible' && Date.now() - last > FOCUS_GAP) refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => { ch?.close(); document.removeEventListener('visibilitychange', onVisible); };
  }, [router]);

  return null;
}

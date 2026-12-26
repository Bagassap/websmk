'use client';

import { useRef, useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { cleanupUnusedMedia } from '@/app/admin/actions';
import { askConfirm } from './Dialog';

/** Tombol "Hapus semua yang tidak terpakai" dengan konfirmasi di tengah halaman. */
export default function MediaCleanup({ count }: { count: number }) {
  const form = useRef<HTMLFormElement>(null);
  const [busy, setBusy] = useState(false);
  const onClick = async () => {
    const ok = await askConfirm(
      `Hapus permanen ${count} file yang tidak dipakai di mana pun?\n\nFile yang dipakai di berita, halaman, guru, Galeri, menu, atau pengaturan tidak ikut terhapus.`,
      { title: 'Bersihkan Media', okText: `Ya, hapus ${count} file` },
    );
    if (!ok) return;
    setBusy(true);
    form.current?.requestSubmit();
  };
  return (
    <form ref={form} action={cleanupUnusedMedia}>
      <button type="button" className="act del" onClick={onClick} disabled={busy}>
        {busy ? <Loader2 size={13} className="spin" /> : <Trash2 size={13} />}{busy ? 'Menghapus…' : 'Hapus semua yang tidak terpakai'}
      </button>
    </form>
  );
}

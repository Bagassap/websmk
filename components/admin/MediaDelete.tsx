'use client';

import { useRef } from 'react';
import { Trash2 } from 'lucide-react';
import { deleteMedia } from '@/app/admin/actions';
import { askConfirm, showAlert } from './Dialog';

/**
 * Tombol Hapus di menu Media. Foto yang masih dipakai tidak bisa dihapus (agar tidak ada gambar rusak);
 * admin diberi tahu di mana foto itu dipakai.
 */
export default function MediaDelete({ id, page, title, usedIn }: { id: number; page: number; title: string; usedIn: string[] }) {
  const form = useRef<HTMLFormElement>(null);
  const onClick = async () => {
    if (usedIn.length) {
      await showAlert(`Foto ini masih dipakai di:\n• ${usedIn.join('\n• ')}\n\nGanti atau lepaskan foto di tempat tersebut terlebih dahulu.`, { title: 'Tidak bisa dihapus', tone: 'info' });
      return;
    }
    if (await askConfirm(`Hapus "${title || 'foto ini'}" dari Media? File akan dihapus permanen.`, { okText: 'Ya, hapus' })) form.current?.requestSubmit();
  };
  return (
    <form ref={form} action={deleteMedia.bind(null, id, page)}>
      <button type="button" className="act del" onClick={onClick}><Trash2 size={13} />Hapus</button>
    </form>
  );
}

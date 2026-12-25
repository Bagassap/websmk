'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pencil, X } from 'lucide-react';
import { saveCategory } from '@/app/admin/actions';

/** Tombol Edit kategori: ubah nama dan alamat (slug) di formulir tengah halaman. */
export default function CategoryEdit({ id, name, slug }: { id: number; name: string; slug: string }) {
  const [open, setOpen] = useState(false);
  const nameField = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    nameField.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button type="button" className="act edit" onClick={() => setOpen(true)}><Pencil size={13} />Edit</button>
      {open && createPortal(
        <div className="dlg-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <form action={saveCategory} className="dlg staff-edit" role="dialog" aria-modal="true" aria-labelledby={`ce-${id}`}>
            <button type="button" className="dlg-x" onClick={() => setOpen(false)} aria-label="Tutup"><X size={18} /></button>
            <h2 id={`ce-${id}`}>Edit Kategori</h2>
            <input type="hidden" name="id" value={id} />
            <label>Nama<input ref={nameField} name="name" defaultValue={name} required maxLength={100} /></label>
            <label>Alamat (slug)<input name="slug" defaultValue={slug} maxLength={100} pattern="[a-z0-9\-]*" title="Huruf kecil, angka, dan tanda minus" />
              <small className="se-note">Dipakai di alamat website: /berita?kategori={slug || '…'}. Kosongkan untuk dibuat dari nama.</small>
            </label>
            <div className="dlg-actions">
              <button type="button" className="dlg-btn ghost" onClick={() => setOpen(false)}>Batal</button>
              <button className="dlg-btn primary">Simpan</button>
            </div>
          </form>
        </div>,
        document.body,
      )}
    </>
  );
}

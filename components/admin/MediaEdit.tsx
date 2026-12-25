'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Crop, Pencil, X } from 'lucide-react';
import { updateMedia, uploadImage } from '@/app/admin/actions';
import { compressImage } from '@/lib/compress';
import { UPLOAD_ERRORS } from '@/lib/flash';
import { showAlert } from './Dialog';
import { MEDIA_RATIOS } from './PhotoCropper';
import { fileFromUrl, useCropper } from './useCropper';

export type MediaItem = { id: number; title: string; alt: string; path: string; mime: string; inGallery: boolean; inPost: boolean; featured: boolean };

/**
 * Tombol Edit di menu Media: ubah judul, teks alt, tampil di Galeri, dan atur ulang tata letak foto.
 * Hasil atur ulang baru diunggah saat Simpan ditekan.
 */
export default function MediaEdit({ item, page }: { item: MediaItem; page: number }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [newImage, setNewImage] = useState<{ file: File; url: string } | null>(null);
  const [cropper, crop] = useCropper<File>();
  const replaceField = useRef<HTMLInputElement>(null);
  const titleField = useRef<HTMLInputElement>(null);
  const uploaded = useRef(false);
  const url = `/uploads/${item.path}`;
  const isGif = item.mime === 'image/gif';

  const close = () => {
    if (busy) return;
    setOpen(false);
    setNewImage((p) => { if (p) URL.revokeObjectURL(p.url); return null; });
  };

  useEffect(() => {
    if (!open) return;
    titleField.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.crop-dlg')) close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, busy]);

  // Foto yang dipakai di berita tetap tajam (1920 px); foto Galeri biasa cukup 800 px.
  const maxSide = item.inPost ? 1920 : 800;

  const rearrange = async () => {
    try {
      const source = newImage ? newImage.file : await fileFromUrl(url);
      const r = await crop(source, async (x) => x, { title: 'Atur Ulang Foto', ratios: MEDIA_RATIOS, initialRatio: MEDIA_RATIOS.length - 1, maxSide });
      if (r) setNewImage((p) => { if (p) URL.revokeObjectURL(p.url); return { file: r, url: URL.createObjectURL(r) }; });
    } catch (err) { showAlert((err as Error).message); }
  };

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    if (!newImage || uploaded.current) return;
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    try {
      // Gambar share WhatsApp hanya dibuat ulang bila foto ini menjadi gambar utama berita.
      const r = await uploadImage(await compressImage(newImage.file, undefined, { maxSide, og: item.featured }));
      if ('error' in r) { showAlert(UPLOAD_ERRORS[r.error]); setBusy(false); return; }
      if (replaceField.current) replaceField.current.value = String(r.id);
      uploaded.current = true;
      form.requestSubmit();
    } catch (err) {
      showAlert((err as Error).message);
      setBusy(false);
    }
  };

  return (
    <>
      <button type="button" className="act edit" onClick={() => { uploaded.current = false; setBusy(false); setOpen(true); }}>
        <Pencil size={13} />Edit
      </button>
      {open && createPortal(
        <div className="dlg-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <form action={updateMedia.bind(null, item.id, page)} onSubmit={onSubmit} className="dlg staff-edit quick-edit" role="dialog" aria-modal="true" aria-labelledby={`me-${item.id}`}>
            <button type="button" className="dlg-x" onClick={close} aria-label="Tutup" disabled={busy}><X size={18} /></button>
            <h2 id={`me-${item.id}`}>Edit Media</h2>
            <input ref={replaceField} type="hidden" name="replace_id" />
            <div className="qe-image">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="me-preview" src={newImage?.url || url} alt={item.alt || item.title} />
              {!isGif && (
                <div className="qe-image-tools">
                  <button type="button" className="se-change" onClick={rearrange} disabled={busy}><Crop size={15} aria-hidden="true" />Atur ulang tata letak</button>
                </div>
              )}
              {newImage && <small>Foto baru tersimpan setelah menekan Simpan. Berita atau halaman yang memakai foto ini ikut berganti.</small>}
            </div>
            <label>Judul<input ref={titleField} name="title" defaultValue={item.title} maxLength={200} /></label>
            <label>Teks alternatif (untuk pembaca layar dan Google)<input name="alt" defaultValue={item.alt} maxLength={300} /></label>
            <label className="check me-check"><input type="checkbox" name="in_gallery" defaultChecked={item.inGallery} /> Tampilkan di Galeri</label>
            <div className="dlg-actions">
              <button type="button" className="dlg-btn ghost" onClick={close} disabled={busy}>Batal</button>
              <button className="dlg-btn primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
            </div>
          </form>
        </div>,
        document.body,
      )}
      {cropper}
    </>
  );
}

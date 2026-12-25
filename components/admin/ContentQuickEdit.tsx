'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { Crop, ImagePlus, Pencil, SquarePen, X } from 'lucide-react';
import { quickSaveContent, uploadImage } from '@/app/admin/actions';
import { compressImage } from '@/lib/compress';
import { UPLOAD_ERRORS } from '@/lib/flash';
import { showAlert } from './Dialog';
import { POST_RATIOS } from './PhotoCropper';
import { fileFromUrl, useCropper } from './useCropper';

export type QuickItem = {
  id: number; title: string; status: string; publishedAt: string; excerpt: string;
  featuredId: number | null; image: string | null; categories: number[];
};

const STATUSES = [['publish', 'Tayang'], ['draft', 'Draf'], ['trash', 'Sampah']];

/**
 * Tombol Edit di tabel berita/halaman: formulir cepat di tengah halaman untuk judul, status, tanggal,
 * ringkasan, gambar utama, dan kategori. Isi berita dan foto kegiatan diubah lewat editor lengkap.
 * Gambar utama baru diatur tata letaknya dulu dan baru diunggah saat Simpan ditekan.
 */
export default function ContentQuickEdit({ kind, label, isPost, item, categories }: {
  kind: string; label: string; isPost: boolean; item: QuickItem; categories: { id: number; name: string }[];
}) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [newImage, setNewImage] = useState<{ file: File; url: string } | null>(null);
  const [back, setBack] = useState('');
  const [cropper, crop] = useCropper<File>();
  const fileInput = useRef<HTMLInputElement>(null);
  const featuredField = useRef<HTMLInputElement>(null);
  const titleField = useRef<HTMLInputElement>(null);
  const uploaded = useRef(false);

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

  const arrange = async (file: File) => {
    const r = await crop(file, async (x) => x, { title: 'Atur Gambar Utama', ratios: POST_RATIOS, initialRatio: 0, maxSide: 1920 });
    if (r) setNewImage((p) => { if (p) URL.revokeObjectURL(p.url); return { file: r, url: URL.createObjectURL(r) }; });
  };
  const pick = async (input: HTMLInputElement) => {
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) { showAlert('Pilih file gambar (JPG, PNG, WebP, atau GIF).'); return; }
    if (f.type === 'image/gif') { setNewImage({ file: f, url: URL.createObjectURL(f) }); return; }
    await arrange(f);
  };
  const rearrange = async () => {
    try {
      await arrange(newImage ? newImage.file : await fileFromUrl(`/uploads/${item.image}`));
    } catch (err) { showAlert((err as Error).message); }
  };

  // Gambar baru diunggah tepat sebelum formulir dikirim, agar tidak ada gambar terbuang bila Edit dibatalkan.
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    if (!newImage || uploaded.current) return;
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    try {
      const r = await uploadImage(await compressImage(newImage.file));
      if ('error' in r) { showAlert(UPLOAD_ERRORS[r.error]); setBusy(false); return; }
      if (featuredField.current) featuredField.current.value = String(r.id);
      uploaded.current = true;
      form.requestSubmit();
    } catch (err) {
      showAlert((err as Error).message);
      setBusy(false);
    }
  };

  const shown = newImage?.url || (item.image ? `/uploads/${item.image}` : '');
  const action = quickSaveContent.bind(null, kind, item.id);
  return (
    <>
      <button type="button" className="act edit" onClick={() => {
        uploaded.current = false; setBusy(false); setBack(window.location.pathname + window.location.search); setOpen(true);
      }}>
        <Pencil size={13} />Edit
      </button>
      {open && createPortal(
        <div className="dlg-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <form action={action} onSubmit={onSubmit} className="dlg staff-edit quick-edit" role="dialog" aria-modal="true" aria-labelledby={`qe-${item.id}`}>
            <button type="button" className="dlg-x" onClick={close} aria-label="Tutup" disabled={busy}><X size={18} /></button>
            <h2 id={`qe-${item.id}`}>Edit {label}</h2>
            <input type="hidden" name="back" value={back} />
            <input ref={featuredField} type="hidden" name="featured_media_id" defaultValue={item.featuredId ?? ''} />

            <label>Judul<input ref={titleField} name="title" defaultValue={item.title} required maxLength={300} /></label>
            <div className="qe-row">
              <label>Status
                <select name="status" defaultValue={item.status}>
                  {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </label>
              <label>Tanggal terbit (WIB)<input type="datetime-local" name="published_at" defaultValue={item.publishedAt} /></label>
            </div>

            <div className="qe-image">
              <span className="qe-label">Gambar utama</span>
              {shown
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={shown} alt="Gambar utama" />
                : <span className="qe-empty"><ImagePlus size={22} aria-hidden="true" />Belum ada gambar</span>}
              <div className="qe-image-tools">
                <button type="button" className="se-change" onClick={() => fileInput.current?.click()} disabled={busy}>
                  <ImagePlus size={15} aria-hidden="true" />{shown ? 'Ganti gambar' : 'Pilih gambar'}
                </button>
                {shown && (newImage ? newImage.file.type !== 'image/gif' : true) && (
                  <button type="button" className="se-change" onClick={rearrange} disabled={busy}><Crop size={15} aria-hidden="true" />Atur tata letak</button>
                )}
              </div>
              {newImage && <small>Gambar baru tersimpan setelah menekan Simpan.</small>}
              <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={(e) => pick(e.currentTarget)} />
            </div>

            {categories.length > 0 && (
              <fieldset className="qe-cats">
                <legend>Kategori</legend>
                <input type="hidden" name="has_categories" value="1" />
                {categories.map((c) => (
                  <label key={c.id} className="check"><input type="checkbox" name="categories" value={c.id} defaultChecked={item.categories.includes(c.id)} /> {c.name}</label>
                ))}
              </fieldset>
            )}

            <label>Ringkasan<textarea name="excerpt" rows={3} defaultValue={item.excerpt} /></label>

            <Link className="qe-full" href={`/admin/${kind}/${item.id}`}><SquarePen size={15} aria-hidden="true" />{isPost ? 'Edit isi & foto kegiatan di editor lengkap' : 'Edit isi halaman di editor lengkap'}</Link>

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

'use client';

import { useRef, useState, type DragEvent } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Loader2, Star, X } from 'lucide-react';
import { showAlert } from './Dialog';

export type Photo = { id: number; url: string };

const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';
const MAX = 40;

/**
 * Foto tambahan berita: pilih banyak foto sekaligus (atau seret ke kotak), tiap foto dikompres ke WebP
 * lalu diunggah satu per satu. Urutan bisa diubah, foto bisa dihapus atau dijadikan gambar utama.
 */
export default function PostPhotos({ initial, upload, onMakeFeatured }: {
  initial: Photo[];
  upload: (file: File) => Promise<Photo>;
  onMakeFeatured: (p: Photo) => void;
}) {
  const [photos, setPhotos] = useState<Photo[]>(initial);
  const [busy, setBusy] = useState<{ done: number; total: number } | null>(null);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const add = async (files: File[]) => {
    const list = files.filter((f) => f.type.startsWith('image/')).slice(0, Math.max(0, MAX - photos.length));
    if (!list.length) { if (photos.length >= MAX) showAlert(`Maksimal ${MAX} foto per berita.`); return; }
    setBusy({ done: 0, total: list.length });
    const failed: string[] = [];
    for (const [i, file] of list.entries()) {
      try {
        const p = await upload(file);
        setPhotos((prev) => [...prev, p]);
      } catch (err) { failed.push(`${file.name}: ${(err as Error).message}`); }
      setBusy({ done: i + 1, total: list.length });
    }
    setBusy(null);
    if (input.current) input.current.value = '';
    if (failed.length) showAlert(`Sebagian foto gagal diunggah:\n${failed.join('\n')}`);
  };

  const move = (i: number, d: -1 | 1) => setPhotos((prev) => {
    const j = i + d;
    if (j < 0 || j >= prev.length) return prev;
    const next = [...prev];
    [next[i], next[j]] = [next[j], next[i]];
    return next;
  });
  const remove = (i: number) => setPhotos((prev) => prev.filter((_, k) => k !== i));

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    if (!busy) add([...e.dataTransfer.files]);
  };

  return (
    <div className="field">
      <span className="label">Foto Kegiatan <small className="label-note">({photos.length}/{MAX}) tampil sebagai galeri di bawah berita</small></span>
      {photos.map((p) => <input key={p.id} type="hidden" name="photos" value={p.id} />)}
      <div className="photos">
        {photos.map((p, i) => (
          <figure key={p.id} className="photo">
            <img src={p.url} alt={`Foto ${i + 1}`} loading="lazy" />
            <span className="photo-no">{i + 1}</span>
            <div className="photo-tools">
              <button type="button" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Geser ke kiri" title="Geser ke kiri"><ArrowLeft size={14} /></button>
              <button type="button" onClick={() => onMakeFeatured(p)} aria-label="Jadikan gambar utama" title="Jadikan gambar utama"><Star size={14} /></button>
              <button type="button" onClick={() => move(i, 1)} disabled={i === photos.length - 1} aria-label="Geser ke kanan" title="Geser ke kanan"><ArrowRight size={14} /></button>
            </div>
            <button type="button" className="photo-del" onClick={() => remove(i)} aria-label={`Hapus foto ${i + 1}`} title="Hapus dari berita"><X size={14} /></button>
          </figure>
        ))}
        <button
          type="button"
          className={`photo-add${over ? ' over' : ''}`}
          onClick={() => input.current?.click()}
          disabled={!!busy || photos.length >= MAX}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
        >
          {busy
            ? <><Loader2 size={22} className="spin" />Mengunggah {busy.done}/{busy.total}</>
            : <><ImagePlus size={22} />Tambah foto<small>Bisa pilih banyak sekaligus</small></>}
        </button>
      </div>
      <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => add([...(e.currentTarget.files || [])])} />
    </div>
  );
}

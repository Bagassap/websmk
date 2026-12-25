'use client';

import { useRef, useState, type FormEvent } from 'react';
import { Crop } from 'lucide-react';
import { uploadMedia } from '@/app/admin/actions';
import { compressImage } from '@/lib/compress';
import { showToast } from './Dialog';
import type { Ratio } from './PhotoCropper';
import { useCropper } from './useCropper';

/** Bingkai untuk foto Galeri. Bawaan 4:3, sama dengan kotak foto di halaman Galeri website. */
const MEDIA_RATIOS: Ratio[] = [
  { label: 'Galeri 4:3', value: 3 / 4 },
  { label: 'Lebar 16:9', value: 9 / 16 },
  { label: 'Persegi', value: 1 },
  { label: 'Tegak 3:4', value: 4 / 3 },
  { label: 'Asli', value: null },
];

/**
 * Formulir unggah di halaman Media. Setelah memilih gambar, tata letaknya diatur dulu (geser/zoom/otomatis),
 * lalu dikompres ke WebP di browser sebelum dikirim.
 */
export default function MediaUpload() {
  const [busy, setBusy] = useState(false);
  const [original, setOriginal] = useState<File | null>(null);
  const [cropped, setCropped] = useState<{ file: File; url: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [cropper, crop] = useCropper<File>();

  const arrange = async (file: File) => {
    const r = await crop(file, async (f) => f, { title: 'Atur Foto Media', ratios: MEDIA_RATIOS, initialRatio: 0, maxSide: 800 });
    if (!r) return;
    setCropped((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return { file: r, url: URL.createObjectURL(r) };
    });
  };

  const onPick = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (!file) return;
    setOriginal(file);
    setCropped(null);
    await arrange(file);
  };

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const file = cropped?.file ?? original;
    if (!file) { showToast('Pilih gambar terlebih dahulu.', 'error'); return; }
    setBusy(true);
    try {
      // Sama seperti foto guru: cukup 800 px dan tanpa gambar share agar hemat penyimpanan.
      const fd = await compressImage(file, undefined, { maxSide: 800, og: false });
      fd.set('title', (form.elements.namedItem('title') as HTMLInputElement).value);
      if ((form.elements.namedItem('in_gallery') as HTMLInputElement).checked) fd.set('in_gallery', 'on');
      await uploadMedia(fd);
    } catch (err) {
      // redirect() dari server juga muncul sebagai error di sini dan harus diteruskan.
      if ((err as { digest?: string })?.digest?.startsWith('NEXT_REDIRECT')) throw err;
      showToast((err as Error).message || 'Unggah gagal.', 'error');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel upload">
      <div className="field">
        <label>Gambar (diatur lalu dikompres ke WebP)
          <input ref={fileInput} type="file" name="file" accept="image/jpeg,image/png,image/webp,image/gif" required={!original} onChange={(e) => onPick(e.currentTarget)} />
        </label>
        {original && original.type !== 'image/gif' && (
          <span className="media-pick">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {cropped && <img src={cropped.url} alt="Hasil atur foto" />}
            <button type="button" className="linkish crop-again" onClick={() => arrange(original)} disabled={busy}>
              <Crop size={14} aria-hidden="true" />{cropped ? 'Atur ulang tata letak' : 'Atur tata letak'}
            </button>
          </span>
        )}
      </div>
      <label>Judul<input name="title" /></label>
      <label className="check"><input type="checkbox" name="in_gallery" defaultChecked /> Tampilkan di Galeri</label>
      <button className="btn" disabled={busy}>{busy ? 'Mengompres dan mengunggah...' : 'Unggah'}</button>
      {cropper}
    </form>
  );
}

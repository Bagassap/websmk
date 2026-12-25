'use client';

import { useState, type FormEvent } from 'react';
import { uploadMedia } from '@/app/admin/actions';
import { compressImage } from '@/lib/compress';

/** Formulir unggah di halaman Media. Gambar dikompres ke WebP di browser sebelum dikirim. */
export default function MediaUpload() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const file = (form.elements.namedItem('file') as HTMLInputElement).files?.[0];
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      // Sama seperti foto guru: cukup 800 px dan tanpa gambar share agar hemat penyimpanan.
      const fd = await compressImage(file, undefined, { maxSide: 800, og: false });
      fd.set('title', (form.elements.namedItem('title') as HTMLInputElement).value);
      if ((form.elements.namedItem('in_gallery') as HTMLInputElement).checked) fd.set('in_gallery', 'on');
      await uploadMedia(fd);
    } catch (err) {
      // redirect() dari server juga muncul sebagai error di sini dan harus diteruskan.
      if ((err as { digest?: string })?.digest?.startsWith('NEXT_REDIRECT')) throw err;
      setError((err as Error).message || 'Unggah gagal.');
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="panel upload">
      <label>Gambar (otomatis dikompres ke WebP)<input type="file" name="file" accept="image/jpeg,image/png,image/webp,image/gif" required /></label>
      <label>Judul<input name="title" /></label>
      <label className="check"><input type="checkbox" name="in_gallery" defaultChecked /> Tampilkan di Galeri</label>
      <button className="btn" disabled={busy}>{busy ? 'Mengompres dan mengunggah...' : 'Unggah'}</button>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}

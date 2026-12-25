'use client';

import type { ReactNode } from 'react';
import { uploadImage } from '@/app/admin/actions';
import { compressImage } from '@/lib/compress';
import { UPLOAD_ERRORS } from '@/lib/flash';
import { showAlert } from './Dialog';

const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif';

/** Pilih foto, unggah, isi kolom tersembunyi "photo", lalu kirim formulirnya. */
export default function StaffPhoto({ asLink, className = 'linkish', children = 'Foto' }: { asLink?: boolean; className?: string; children?: ReactNode }) {
  const onChange = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    const form = input.form;
    if (!file || !form) return;
    let r;
    try {
      // Foto guru tampil kecil: cukup 800 px dan tanpa gambar share agar hemat penyimpanan.
      r = await uploadImage(await compressImage(file, undefined, { maxSide: 800, og: false }));
    } catch (err) { showAlert((err as Error).message); return; }
    if ('error' in r) { showAlert(UPLOAD_ERRORS[r.error]); return; }
    (form.elements.namedItem('photo') as HTMLInputElement).value = r.url;
    form.requestSubmit();
  };
  const input = <input type="file" accept={ACCEPT} hidden={asLink} onChange={(e) => onChange(e.currentTarget)} />;
  return asLink ? <label className={className}>{children}{input}</label> : <label>Foto{input}</label>;
}

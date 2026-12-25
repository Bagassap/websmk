'use client';

import { useRef, useState, type ReactNode } from 'react';
import { uploadImage } from '@/app/admin/actions';
import { compressImage } from '@/lib/compress';
import { UPLOAD_ERRORS } from '@/lib/flash';
import { showAlert, showToast } from './Dialog';
import PhotoCropper, { STAFF_RATIOS } from './PhotoCropper';

const ACCEPT = 'image/jpeg,image/png,image/webp';

/**
 * Pilih foto guru, atur tata letaknya (geser/zoom/otomatis), unggah, lalu isi kolom tersembunyi "photo".
 * Di tabel (asLink) formulir langsung dikirim; di formulir tambah, foto disiapkan dulu sampai tombol Tambah ditekan.
 */
export default function StaffPhoto({ asLink, className = 'linkish', children = 'Foto' }: { asLink?: boolean; className?: string; children?: ReactNode }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');

  const pick = (input: HTMLInputElement) => {
    const f = input.files?.[0];
    input.value = ''; // agar file yang sama bisa dipilih lagi
    if (!f) return;
    if (!f.type.startsWith('image/')) { showAlert('Pilih file gambar (JPG, PNG, atau WebP).'); return; }
    setFile(f);
  };

  const upload = async (cropped: File) => {
    const form = inputRef.current?.form;
    if (!form) return false;
    let r;
    try {
      // Foto guru tampil kecil: cukup 800 px dan tanpa gambar share agar hemat penyimpanan.
      r = await uploadImage(await compressImage(cropped, undefined, { maxSide: 800, og: false }));
    } catch (err) { showAlert((err as Error).message); return false; }
    if ('error' in r) { showAlert(UPLOAD_ERRORS[r.error]); return false; }
    (form.elements.namedItem('photo') as HTMLInputElement).value = r.url;
    setFile(null);
    if (asLink) form.requestSubmit();
    else { setPreview(r.url); showToast('Foto siap. Lengkapi data lalu tekan Tambah.', 'info'); }
    return true;
  };

  const input = <input ref={inputRef} type="file" accept={ACCEPT} hidden={asLink} onChange={(e) => pick(e.currentTarget)} />;
  return (
    <>
      {asLink
        ? <label className={className}>{children}{input}</label>
        : (
          <label className="staff-photo-pick">Foto
            <span className="staff-photo-row">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {preview && <img src={preview} alt="Foto terpilih" />}
              {input}
            </span>
          </label>
        )}
      {file && <PhotoCropper file={file} title="Atur Foto Guru" ratios={STAFF_RATIOS} maxSide={800} onCancel={() => setFile(null)} onDone={upload} />}
    </>
  );
}

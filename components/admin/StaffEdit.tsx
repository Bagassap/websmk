'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Pencil, X } from 'lucide-react';
import { saveStaff, uploadImage } from '@/app/admin/actions';
import { compressImage } from '@/lib/compress';
import { UPLOAD_ERRORS } from '@/lib/flash';
import { showAlert } from './Dialog';
import { STAFF_RATIOS } from './PhotoCropper';
import { useCropper } from './useCropper';

type Staff = { id: number; name: string; role: string; position: number; photo: string };

const initials = (name: string) => name.replace(/[^A-Za-z\s]/g, ' ').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

/**
 * Tombol Edit di tabel Guru & Staff: membuka formulir di tengah halaman untuk mengubah nama, jabatan,
 * nomor urut, dan foto. Foto baru diatur dulu tata letaknya dan baru diunggah saat Simpan ditekan.
 */
export default function StaffEdit({ staff }: { staff: Staff }) {
  const [open, setOpen] = useState(false);
  const [newPhoto, setNewPhoto] = useState<{ file: File; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [cropper, crop] = useCropper<File>();
  const fileInput = useRef<HTMLInputElement>(null);
  const photoField = useRef<HTMLInputElement>(null);
  const nameField = useRef<HTMLInputElement>(null);
  const uploaded = useRef(false);

  const close = () => {
    if (busy) return;
    setOpen(false);
    setNewPhoto((p) => { if (p) URL.revokeObjectURL(p.url); return null; });
  };

  useEffect(() => {
    if (!open) return;
    nameField.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('.crop-dlg')) close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, busy]);

  const pick = async (input: HTMLInputElement) => {
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    if (!f.type.startsWith('image/')) { showAlert('Pilih file gambar (JPG, PNG, atau WebP).'); return; }
    const r = await crop(f, async (x) => x, { title: 'Atur Foto Guru', ratios: STAFF_RATIOS, maxSide: 800 });
    if (r) setNewPhoto((p) => { if (p) URL.revokeObjectURL(p.url); return { file: r, url: URL.createObjectURL(r) }; });
  };

  // Foto baru diunggah tepat sebelum formulir dikirim, agar tidak ada foto yatim bila Edit dibatalkan.
  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    if (!newPhoto || uploaded.current) return;
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    try {
      const r = await uploadImage(await compressImage(newPhoto.file, undefined, { maxSide: 800, og: false }));
      if ('error' in r) { showAlert(UPLOAD_ERRORS[r.error]); setBusy(false); return; }
      if (photoField.current) photoField.current.value = r.url;
      uploaded.current = true;
      form.requestSubmit();
    } catch (err) {
      showAlert((err as Error).message);
      setBusy(false);
    }
  };

  const shown = newPhoto?.url || staff.photo;
  return (
    <>
      <button type="button" className="act edit" onClick={() => { uploaded.current = false; setBusy(false); setOpen(true); }}>
        <Pencil size={13} />Edit
      </button>
      {open && createPortal(
        <div className="dlg-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close(); }}>
          <form action={saveStaff} onSubmit={onSubmit} className="dlg staff-edit" role="dialog" aria-modal="true" aria-labelledby={`se-${staff.id}`}>
            <button type="button" className="dlg-x" onClick={close} aria-label="Tutup" disabled={busy}><X size={18} /></button>
            <h2 id={`se-${staff.id}`}>Edit Guru / Staff</h2>
            <input type="hidden" name="id" value={staff.id} />
            <input ref={photoField} type="hidden" name="photo" />
            <div className="se-photo">
              {shown
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={shown} alt={`Foto ${staff.name}`} />
                : <span className="se-initials">{initials(staff.name)}</span>}
              <button type="button" className="se-change" onClick={() => fileInput.current?.click()} disabled={busy}>
                <Camera size={15} aria-hidden="true" />{shown ? 'Ganti foto' : 'Tambah foto'}
              </button>
              {newPhoto && <small>Foto baru tersimpan setelah menekan Simpan.</small>}
              <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pick(e.currentTarget)} />
            </div>
            <label>Nama<input ref={nameField} name="name" defaultValue={staff.name} required /></label>
            <label>Jabatan / Mapel<input name="role" defaultValue={staff.role} /></label>
            <label>Nomor urut<input name="position" type="number" min={0} defaultValue={staff.position} />
              <small className="se-note">Bila nomor sudah dipakai, guru lain otomatis bergeser satu nomor.</small>
            </label>
            <div className="dlg-actions">
              <button type="button" className="dlg-btn ghost" onClick={close} disabled={busy}>Batal</button>
              <button className="dlg-btn primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan'}</button>
            </div>
          </form>
        </div>,
        // Dirender langsung di <body> agar tidak terkena gaya tabel (.dt-actions form).
        document.body,
      )}
      {cropper}
    </>
  );
}

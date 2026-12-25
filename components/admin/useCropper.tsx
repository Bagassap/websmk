'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { showAlert } from './Dialog';
import PhotoCropper, { type Ratio } from './PhotoCropper';

/** Mengambil gambar yang sudah diunggah sebagai File, untuk diatur ulang tata letaknya. */
export async function fileFromUrl(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('Foto tidak bisa dimuat.');
  const blob = await res.blob();
  // Buang akhiran acak "-1a2b3c4d" agar nama file tidak makin panjang setiap kali diatur ulang.
  const name = (url.split('/').pop() || 'foto.webp').replace(/(-[0-9a-f]{8})+(?=\.[a-z]+$)/i, '');
  return new File([blob], name, { type: blob.type });
}

type Opts = { title?: string; ratios?: Ratio[]; initialRatio?: number; maxSide?: number };
type Req<T> = Opts & { file: File; upload: (cropped: File) => Promise<T>; resolve: (v: T | null) => void };

/**
 * Membuka pengatur foto lalu mengunggah hasilnya.
 * crop(file, upload) selesai dengan hasil upload, atau null bila dibatalkan. GIF diunggah apa adanya agar animasinya tetap.
 */
export function useCropper<T>(): [ReactNode, (file: File, upload: (cropped: File) => Promise<T>, opts?: Opts) => Promise<T | null>] {
  const [req, setReq] = useState<Req<T> | null>(null);

  const crop = useCallback((file: File, upload: (cropped: File) => Promise<T>, opts: Opts = {}) => {
    if (file.type === 'image/gif') return upload(file);
    return new Promise<T | null>((resolve) => setReq({ ...opts, file, upload, resolve }));
  }, []);

  const el = req && (
    <PhotoCropper
      file={req.file} title={req.title} ratios={req.ratios} initialRatio={req.initialRatio} maxSide={req.maxSide}
      onCancel={() => { req.resolve(null); setReq(null); }}
      onDone={async (cropped) => {
        try {
          const r = await req.upload(cropped);
          req.resolve(r);
          setReq(null);
          return true;
        } catch (err) {
          showAlert((err as Error).message);
          return false;
        }
      }}
    />
  );
  return [el, crop];
}

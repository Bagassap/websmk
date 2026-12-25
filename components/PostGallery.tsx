'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Images, X } from 'lucide-react';

export type GalleryPhoto = { src: string; alt: string };

/** Galeri foto kegiatan di bawah berita, dengan lightbox (geser di HP, tombol panah di keyboard). */
export default function PostGallery({ photos, title }: { photos: GalleryPhoto[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const touch = useRef<number | null>(null);
  const n = photos.length;
  const go = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + n) % n)), [n]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, go]);

  if (!n) return null;
  const extra = n > 5 ? n - 5 : 0;
  return (
    <section className="post-gallery" aria-label="Foto kegiatan">
      <h2><Images size={20} aria-hidden="true" />Foto Kegiatan <small>{n} foto</small></h2>
      <div className={`pg-grid pg-${Math.min(n, 5)}`}>
        {photos.slice(0, 5).map((p, i) => (
          <button type="button" key={p.src} onClick={() => setOpen(i)} aria-label={`Lihat foto ${i + 1} dari ${n}`}>
            <img src={p.src} alt={p.alt || `${title} — foto ${i + 1}`} loading="lazy" />
            {i === 4 && extra > 0 && <span className="pg-more">+{extra}</span>}
          </button>
        ))}
      </div>

      {open !== null && (
        <div
          className="lightbox" role="dialog" aria-modal="true" aria-label={`Foto ${open + 1} dari ${n}`}
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(null); }}
          onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
          onTouchEnd={(e) => {
            if (touch.current === null) return;
            const dx = e.changedTouches[0].clientX - touch.current;
            if (Math.abs(dx) > 45) go(dx < 0 ? 1 : -1);
            touch.current = null;
          }}
        >
          <button type="button" className="lb-close" onClick={() => setOpen(null)} aria-label="Tutup"><X size={22} /></button>
          {n > 1 && <button type="button" className="lb-nav prev" onClick={() => go(-1)} aria-label="Foto sebelumnya"><ChevronLeft size={26} /></button>}
          <figure>
            <img key={photos[open].src} src={photos[open].src} alt={photos[open].alt || `${title} — foto ${open + 1}`} />
            <figcaption>{open + 1} / {n}</figcaption>
          </figure>
          {n > 1 && <button type="button" className="lb-nav next" onClick={() => go(1)} aria-label="Foto berikutnya"><ChevronRight size={26} /></button>}
        </div>
      )}
    </section>
  );
}

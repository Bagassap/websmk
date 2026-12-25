'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent, type WheelEvent as RWheelEvent } from 'react';
import { createPortal } from 'react-dom';
import { Minus, Plus, Wand2 } from 'lucide-react';

/*
 * Pengatur tata letak foto sebelum diunggah: geser foto di dalam bingkai, perbesar/perkecil,
 * pilih rasio bingkai, atau tekan "Atur otomatis". Hasil dipotong di browser lalu dikirim sebagai file baru.
 */

/** Rasio = tinggi / lebar. null = mengikuti bentuk asli foto. */
export type Ratio = { label: string; value: number | null };

export const STAFF_RATIOS: Ratio[] = [{ label: 'Kartu guru', value: 1.08 }]; // sama dengan .teacher-img di website
export const POST_RATIOS: Ratio[] = [
  { label: 'Kartu berita 16:10', value: 10 / 16 }, // sama dengan .card-img di website
  { label: 'Lebar 16:9', value: 9 / 16 },
  { label: '4:3', value: 3 / 4 },
  { label: 'Persegi', value: 1 },
  { label: 'Asli', value: null },
];

/** Bingkai untuk foto Galeri. Bawaan 4:3, sama dengan kotak foto di halaman Galeri website. */
export const MEDIA_RATIOS: Ratio[] = [
  { label: 'Galeri 4:3', value: 3 / 4 },
  { label: 'Lebar 16:9', value: 9 / 16 },
  { label: 'Persegi', value: 1 },
  { label: 'Tegak 3:4', value: 4 / 3 },
  { label: 'Asli', value: null },
];

const MAX_ZOOM = 4;

type View = { scale: number; x: number; y: number };

export default function PhotoCropper({ file, title = 'Atur Foto', ratios = STAFF_RATIOS, initialRatio = 0, maxSide = 800, onCancel, onDone }: {
  file: File;
  title?: string;
  ratios?: Ratio[];
  initialRatio?: number;
  /** Sisi terpanjang hasil potongan (tidak diperbesar bila foto aslinya lebih kecil). */
  maxSide?: number;
  onCancel: () => void;
  /** Mengunggah hasil. false = gagal, pengatur tetap terbuka agar bisa dicoba lagi. */
  onDone: (cropped: File) => Promise<boolean>;
}) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [url, setUrl] = useState('');
  const [ratioIdx, setRatioIdx] = useState(initialRatio);
  const [screen, setScreen] = useState({ w: 1024, h: 768 });
  const [view, setView] = useState<View>({ scale: 1, x: 0, y: 0 });
  const [busy, setBusy] = useState(false);
  const drag = useRef<{ id: number; sx: number; sy: number; vx: number; vy: number } | null>(null);
  const pinch = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStart = useRef<{ d: number; scale: number } | null>(null);

  // Muat gambar dari file yang dipilih.
  useEffect(() => {
    const u = URL.createObjectURL(file);
    setUrl(u);
    const i = new Image();
    i.onload = () => setImg(i);
    i.src = u;
    return () => URL.revokeObjectURL(u);
  }, [file]);

  useEffect(() => {
    const fit = () => setScreen({ w: window.innerWidth, h: window.innerHeight });
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  // Ukuran bingkai mengikuti rasio dan lebar layar (HP lebih kecil).
  const ratio = ratios[ratioIdx]?.value ?? (img ? img.naturalHeight / img.naturalWidth : 1);
  const maxW = Math.max(200, Math.min(ratio < 1 ? 560 : 320, screen.w - 76));
  const maxH = Math.max(180, Math.min(440, screen.h - (ratios.length > 1 ? 380 : 320)));
  const bw = Math.round(Math.min(maxW, maxH / ratio));
  const box = { w: bw, h: Math.round(bw * ratio) };

  const minScale = img ? Math.max(box.w / img.naturalWidth, box.h / img.naturalHeight) : 1;

  /** Jaga agar foto selalu menutupi seluruh bingkai. */
  const clamp = useCallback((v: View): View => {
    if (!img) return v;
    const scale = Math.min(Math.max(v.scale, minScale), minScale * MAX_ZOOM);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    return { scale, x: Math.min(0, Math.max(box.w - w, v.x)), y: Math.min(0, Math.max(box.h - h, v.y)) };
  }, [img, minScale, box.w, box.h]);

  /**
   * Posisi otomatis: foto memenuhi bingkai, di tengah secara horizontal.
   * Bila foto lebih tinggi dari bingkai, digeser sedikit ke atas karena wajah biasanya ada di bagian atas.
   */
  const auto = useCallback(() => {
    if (!img) return;
    const w = img.naturalWidth * minScale;
    const h = img.naturalHeight * minScale;
    setView(clamp({ scale: minScale, x: (box.w - w) / 2, y: -(h - box.h) * 0.12 }));
  }, [img, minScale, box.w, box.h, clamp]);

  useEffect(() => { auto(); }, [auto]);

  const zoomTo = (scale: number, cx = box.w / 2, cy = box.h / 2) => {
    setView((v) => {
      const k = scale / v.scale;
      return clamp({ scale, x: cx - (cx - v.x) * k, y: cy - (cy - v.y) * k });
    });
  };

  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pinch.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current.size === 2) {
      const [a, b] = [...pinch.current.values()];
      pinchStart.current = { d: Math.hypot(a.x - b.x, a.y - b.y), scale: view.scale };
      drag.current = null;
    } else {
      drag.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, vx: view.x, vy: view.y };
    }
  };
  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (pinch.current.has(e.pointerId)) pinch.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinchStart.current && pinch.current.size === 2) {
      const [a, b] = [...pinch.current.values()];
      const rect = e.currentTarget.getBoundingClientRect();
      zoomTo(pinchStart.current.scale * (Math.hypot(a.x - b.x, a.y - b.y) / pinchStart.current.d), (a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top);
      return;
    }
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    setView((v) => clamp({ ...v, x: d.vx + e.clientX - d.sx, y: d.vy + e.clientY - d.sy }));
  };
  const onPointerUp = (e: RPointerEvent<HTMLDivElement>) => {
    pinch.current.delete(e.pointerId);
    if (pinch.current.size < 2) pinchStart.current = null;
    if (drag.current?.id === e.pointerId) drag.current = null;
  };
  const onWheel = (e: RWheelEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    zoomTo(view.scale * (e.deltaY < 0 ? 1.1 : 1 / 1.1), e.clientX - rect.left, e.clientY - rect.top);
  };

  // Blokir gulir halaman saat roda mouse dipakai untuk zoom di bingkai.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const stop = (e: WheelEvent) => e.preventDefault();
    el.addEventListener('wheel', stop, { passive: false });
    return () => el.removeEventListener('wheel', stop);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !busy) onCancel(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [busy, onCancel]);

  const save = async () => {
    if (!img) return;
    setBusy(true);
    // Bagian foto asli yang terlihat di bingkai.
    const sw = box.w / view.scale;
    const sh = box.h / view.scale;
    const k = Math.min(1, maxSide / Math.max(sw, sh));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(sw * k));
    c.height = Math.max(1, Math.round(sh * k));
    const ctx = c.getContext('2d');
    if (!ctx) { setBusy(false); return; }
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, -view.x / view.scale, -view.y / view.scale, sw, sh, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.95));
    if (!blob) { setBusy(false); return; }
    const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
    if (!(await onDone(new File([blob], name, { type: 'image/jpeg' })))) setBusy(false);
  };

  const zoomPct = img ? view.scale / minScale : 1;
  // Dirender di <body> dan di lapisan teratas, agar tidak tertutup dialog lain (mis. Edit guru).
  return createPortal(
    <div className="dlg-backdrop crop-backdrop">
      <div className="dlg crop-dlg" role="dialog" aria-modal="true" aria-labelledby="crop-title" style={{ width: `min(${Math.max(360, box.w + 44)}px, 100%)` }}>
        <h2 id="crop-title">{title}</h2>
        <p className="crop-hint">Geser foto untuk mengatur posisi, gunakan zoom untuk memperbesar.</p>
        {ratios.length > 1 && (
          <div className="crop-ratios" role="radiogroup" aria-label="Bentuk bingkai">
            {ratios.map((r, i) => (
              <button key={r.label} type="button" role="radio" aria-checked={i === ratioIdx} className={i === ratioIdx ? 'on' : ''} onClick={() => setRatioIdx(i)} disabled={busy}>{r.label}</button>
            ))}
          </div>
        )}
        <div
          ref={frameRef}
          className="crop-frame"
          style={{ width: box.w, height: box.h }}
          onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
          onWheel={onWheel}
        >
          {img && url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={url} alt="" draggable={false} style={{ width: img.naturalWidth * view.scale, height: img.naturalHeight * view.scale, transform: `translate(${view.x}px, ${view.y}px)` }} />
          )}
          <span className="crop-grid" aria-hidden="true" />
          {ratios === STAFF_RATIOS && <span className="crop-circle" aria-hidden="true" />}
        </div>
        <div className="crop-zoom">
          <button type="button" aria-label="Perkecil" onClick={() => zoomTo(view.scale / 1.2)} disabled={!img || zoomPct <= 1.001}><Minus size={16} /></button>
          <input type="range" min={1} max={MAX_ZOOM} step={0.01} value={zoomPct} aria-label="Zoom" onChange={(e) => zoomTo(minScale * Number(e.target.value))} disabled={!img} />
          <button type="button" aria-label="Perbesar" onClick={() => zoomTo(view.scale * 1.2)} disabled={!img || zoomPct >= MAX_ZOOM - 0.001}><Plus size={16} /></button>
        </div>
        <button type="button" className="crop-auto" onClick={auto} disabled={!img}><Wand2 size={15} aria-hidden="true" />Atur otomatis</button>
        <div className="dlg-actions">
          <button type="button" className="dlg-btn ghost" onClick={onCancel} disabled={busy}>Batal</button>
          <button type="button" className="dlg-btn primary" onClick={save} disabled={!img || busy}>{busy ? 'Mengunggah…' : 'Simpan Foto'}</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

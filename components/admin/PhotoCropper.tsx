'use client';

import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent, type WheelEvent as RWheelEvent } from 'react';
import { Minus, Plus, Wand2 } from 'lucide-react';

/*
 * Pengatur tata letak foto sebelum diunggah: geser foto di dalam bingkai, perbesar/perkecil,
 * atau tekan "Atur otomatis". Bingkai mengikuti kartu guru di website (lebar : tinggi = 1 : 1,08).
 * Hasil dipotong di browser lalu dikirim sebagai file baru.
 */

export const CROP_RATIO = 1.08; // tinggi / lebar, sama dengan .teacher-img di website
const OUT_W = 740;
const OUT_H = Math.round(OUT_W * CROP_RATIO);
const MAX_ZOOM = 4;

type View = { scale: number; x: number; y: number };

export default function PhotoCropper({ file, onCancel, onDone }: { file: File; onCancel: () => void; onDone: (cropped: File) => Promise<boolean> }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [url, setUrl] = useState('');
  const [box, setBox] = useState({ w: 300, h: Math.round(300 * CROP_RATIO) });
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

  // Ukuran bingkai mengikuti lebar layar (HP lebih kecil).
  useEffect(() => {
    const fit = () => {
      const w = Math.min(320, window.innerWidth - 80, Math.floor((window.innerHeight - 300) / CROP_RATIO));
      const ww = Math.max(200, w);
      setBox({ w: ww, h: Math.round(ww * CROP_RATIO) });
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);

  const minScale = img ? Math.max(box.w / img.naturalWidth, box.h / img.naturalHeight) : 1;

  /** Jaga agar foto selalu menutupi seluruh bingkai. */
  const clamp = useCallback((v: View): View => {
    if (!img) return v;
    const scale = Math.min(Math.max(v.scale, minScale), minScale * MAX_ZOOM);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    return { scale, x: Math.min(0, Math.max(box.w - w, v.x)), y: Math.min(0, Math.max(box.h - h, v.y)) };
  }, [img, minScale, box]);

  /**
   * Posisi otomatis: foto memenuhi bingkai, di tengah secara horizontal.
   * Foto tegak (potret) digeser ke bagian atas karena wajah biasanya ada di sepertiga atas.
   */
  const auto = useCallback(() => {
    if (!img) return;
    const s = minScale;
    const w = img.naturalWidth * s;
    const h = img.naturalHeight * s;
    setView(clamp({ scale: s, x: (box.w - w) / 2, y: -(h - box.h) * 0.12 }));
  }, [img, minScale, box, clamp]);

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
    const c = document.createElement('canvas');
    c.width = OUT_W;
    c.height = OUT_H;
    const ctx = c.getContext('2d');
    if (!ctx) { setBusy(false); return; }
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, OUT_W, OUT_H);
    ctx.imageSmoothingQuality = 'high';
    const sx = -view.x / view.scale;
    const sy = -view.y / view.scale;
    ctx.drawImage(img, sx, sy, box.w / view.scale, box.h / view.scale, 0, 0, OUT_W, OUT_H);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.95));
    if (!blob) { setBusy(false); return; }
    const name = file.name.replace(/\.[^.]+$/, '') + '.jpg';
    // onDone mengunggah; bila gagal, pengatur tetap terbuka agar bisa dicoba lagi.
    if (!(await onDone(new File([blob], name, { type: 'image/jpeg' })))) setBusy(false);
  };

  const zoomPct = img ? view.scale / minScale : 1;
  return (
    <div className="dlg-backdrop">
      <div className="dlg crop-dlg" role="dialog" aria-modal="true" aria-labelledby="crop-title">
        <h2 id="crop-title">Atur Foto Guru</h2>
        <p className="crop-hint">Geser foto untuk mengatur posisi, gunakan zoom untuk memperbesar.</p>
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
          <span className="crop-circle" aria-hidden="true" />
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
    </div>
  );
}

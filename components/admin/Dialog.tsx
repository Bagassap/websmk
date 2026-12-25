'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';

/*
 * Dialog konfirmasi dan toast admin, tampil di tengah halaman sebagai pengganti
 * window.confirm / window.alert bawaan browser.
 * Pakai askConfirm() / showAlert() / showToast() dari komponen klien mana pun;
 * <DialogHost /> dipasang sekali di layout panel admin.
 */

type Tone = 'success' | 'error' | 'info' | 'danger';
type ConfirmReq = { kind: 'confirm' | 'alert'; message: string; title?: string; okText?: string; tone: Tone; resolve: (ok: boolean) => void };
type Toast = { id: number; message: string; tone: Tone };

let pushDialog: ((r: ConfirmReq) => void) | null = null;
let pushToast: ((t: Omit<Toast, 'id'>) => void) | null = null;
let pendingToasts: Omit<Toast, 'id'>[] = [];

/** Meminta konfirmasi. Hasil true bila admin menekan tombol setuju. */
export function askConfirm(message: string, opts: { title?: string; okText?: string; tone?: Tone } = {}): Promise<boolean> {
  return new Promise((resolve) => {
    const req: ConfirmReq = { kind: 'confirm', message, tone: opts.tone ?? 'danger', title: opts.title, okText: opts.okText, resolve };
    if (pushDialog) pushDialog(req);
    else resolve(window.confirm(message));
  });
}

/** Pesan yang harus ditutup admin (misalnya unggah gagal). */
export function showAlert(message: string, opts: { title?: string; tone?: Tone } = {}): Promise<void> {
  return new Promise((resolve) => {
    const req: ConfirmReq = { kind: 'alert', message, tone: opts.tone ?? 'error', title: opts.title, resolve: () => resolve() };
    if (pushDialog) pushDialog(req);
    else { window.alert(message); resolve(); }
  });
}

/** Notifikasi singkat di tengah halaman yang hilang sendiri. */
export function showToast(message: string, tone: Tone = 'success') {
  if (pushToast) pushToast({ message, tone });
  else pendingToasts.push({ message, tone });
}

/** Menampilkan error hasil formulir (useActionState) sebagai toast setiap kali formulir dikirim ulang. */
export function useErrorToast(state: { error?: string } | null | undefined) {
  useEffect(() => { if (state?.error) showToast(state.error, 'error'); }, [state]);
}

const ICON = { success: CheckCircle2, error: XCircle, info: Info, danger: AlertTriangle };
const TITLE: Record<Tone, string> = { success: 'Berhasil', error: 'Gagal', info: 'Informasi', danger: 'Konfirmasi' };

export default function DialogHost() {
  const [queue, setQueue] = useState<ConfirmReq[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const okRef = useRef<HTMLButtonElement>(null);
  const seq = useRef(0);
  const current = queue[0];

  useEffect(() => {
    pushDialog = (r) => setQueue((q) => [...q, r]);
    pushToast = (t) => {
      const id = ++seq.current;
      setToasts((list) => [...list.slice(-2), { ...t, id }]);
      window.setTimeout(() => setToasts((list) => list.filter((x) => x.id !== id)), t.tone === 'error' ? 5000 : 3200);
    };
    pendingToasts.forEach((t) => pushToast?.(t));
    pendingToasts = [];
    return () => { pushDialog = null; pushToast = null; };
  }, []);

  const close = (ok: boolean) => {
    if (!current) return;
    current.resolve(ok);
    setQueue((q) => q.slice(1));
  };

  useEffect(() => {
    if (!current) return;
    const prev = document.activeElement as HTMLElement | null;
    okRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close(current.kind === 'alert'); } };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); prev?.focus?.(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  const Icon = current ? ICON[current.tone] : null;
  return (
    <>
      {current && Icon && (
        <div className="dlg-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) close(current.kind === 'alert'); }}>
          <div className={`dlg dlg-${current.tone}`} role={current.kind === 'confirm' ? 'alertdialog' : 'dialog'} aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-msg">
            <span className="dlg-ico"><Icon size={30} aria-hidden="true" /></span>
            <h2 id="dlg-title">{current.title ?? TITLE[current.tone]}</h2>
            <p id="dlg-msg">{current.message}</p>
            <div className="dlg-actions">
              {current.kind === 'confirm' && <button type="button" className="dlg-btn ghost" onClick={() => close(false)}>Batal</button>}
              <button ref={okRef} type="button" className={`dlg-btn ${current.tone === 'danger' ? 'danger' : 'primary'}`} onClick={() => close(true)}>
                {current.okText ?? (current.kind === 'confirm' ? 'Ya, lanjutkan' : 'Mengerti')}
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => {
          const TIcon = ICON[t.tone];
          return (
            <div key={t.id} className={`toast toast-${t.tone}`} role={t.tone === 'error' ? 'alert' : 'status'}>
              <TIcon size={22} aria-hidden="true" />
              <span>{t.message}</span>
              <button type="button" aria-label="Tutup" onClick={() => setToasts((l) => l.filter((x) => x.id !== t.id))}><X size={16} /></button>
            </div>
          );
        })}
      </div>
    </>
  );
}

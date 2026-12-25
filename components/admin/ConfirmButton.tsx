'use client';

import { useRef, type MouseEvent, type ReactNode } from 'react';
import { askConfirm } from './Dialog';

/** Tombol kirim yang meminta konfirmasi lebih dulu lewat dialog di tengah halaman. */
export default function ConfirmButton({ message, className, okText = 'Ya, hapus', children }: { message: string; className?: string; okText?: string; children: ReactNode }) {
  const confirmed = useRef(false);
  const onClick = async (e: MouseEvent<HTMLButtonElement>) => {
    if (confirmed.current) { confirmed.current = false; return; }
    e.preventDefault();
    const btn = e.currentTarget;
    if (!(await askConfirm(message, { okText }))) return;
    confirmed.current = true;
    btn.form?.requestSubmit(btn);
  };
  return <button className={className} onClick={onClick}>{children}</button>;
}

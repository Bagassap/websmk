import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** Kaki tabel gaya LMS PPLG: "1–20 dari 83" di kiri, tombol halaman di kanan. */
export default function TableFoot({ page, size, total, shown, query = {} }: { page: number; size: number; total: number; shown: number; query?: Record<string, string> }) {
  const pages = Math.max(1, Math.ceil(total / size));
  const start = total ? (page - 1) * size + 1 : 0;
  const end = (page - 1) * size + shown;
  const link = (n: number) => `?${new URLSearchParams({ ...query, ...(n > 1 ? { halaman: String(n) } : {}) })}`;
  return (
    <div className="dt-foot">
      <span>{start}–{end} dari {total}</span>
      {pages > 1 && (
        <nav className="dt-pager" aria-label="Halaman">
          {page > 1 ? <Link href={link(page - 1)} aria-label="Sebelumnya"><ChevronLeft size={15} /></Link> : <span aria-hidden="true"><ChevronLeft size={15} /></span>}
          <b>{page}/{pages}</b>
          {page < pages ? <Link href={link(page + 1)} aria-label="Berikutnya"><ChevronRight size={15} /></Link> : <span aria-hidden="true"><ChevronRight size={15} /></span>}
        </nav>
      )}
    </div>
  );
}

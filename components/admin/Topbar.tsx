'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, CornerDownLeft, Globe, KeyRound, LogOut, Menu, Newspaper, Search, X } from 'lucide-react';
import { logout } from '@/app/admin/actions';
import { SEARCH_ITEMS, pageTitle } from './menu';

/** Topbar putih: judul halaman, pencarian (Ctrl+K), tombol website, dan menu profil. Di HP ada tombol ☰. */
export default function Topbar({ name }: { name: string }) {
  const path = usePathname();
  const title = pageTitle(path);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setSearchOpen(true); }
      if (e.key === 'Escape') setMenuOpen(false);
    };
    const onClick = (e: MouseEvent) => { if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => { window.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick); };
  }, []);
  useEffect(() => { setMenuOpen(false); setSearchOpen(false); }, [path]);

  const initial = name.charAt(0).toUpperCase();
  return (
    <>
      <header className="topbar">
        <button type="button" className="top-icon top-burger" onClick={() => window.dispatchEvent(new Event('admin:menu'))} aria-label="Buka atau ciutkan menu" title="Buka/ciutkan menu" aria-controls="admin-menu"><Menu size={19} /></button>
        <Link href="/admin" className="top-brand">
          <img src="/icon.png" alt="" width={34} height={34} />
          <span><b>Admin</b><small>{path === '/admin' ? 'SMK Ma\'arif NU 01 Limpung' : title}</small></span>
        </Link>
        <h1 className="top-title">{title}</h1>
        <div className="top-space" />
        <button type="button" className="top-search" onClick={() => setSearchOpen(true)}>
          <Search size={15} /><span>Cari menu atau berita...</span><kbd>Ctrl K</kbd>
        </button>
        <button type="button" className="top-icon only-mobile" onClick={() => setSearchOpen(true)} aria-label="Cari"><Search size={17} /></button>
        <a className="top-icon" href="/" target="_blank" rel="noopener" title="Lihat website" aria-label="Lihat website"><Globe size={17} /></a>
        <div className="top-profile" ref={menuRef}>
          <button type="button" className="profile-btn" onClick={() => setMenuOpen((v) => !v)} aria-expanded={menuOpen} aria-label="Menu profil">
            <span className="avatar-badge sm">{initial}</span>
            <span className="profile-btn-name">{name}</span>
            <ChevronDown size={14} className={menuOpen ? 'up' : ''} />
          </button>
          {menuOpen && (
            <div className="dropdown" role="menu">
              <div className="dropdown-head"><b>{name}</b><small>Administrator</small></div>
              <a href="/" target="_blank" rel="noopener" role="menuitem"><Globe size={15} />Lihat website</a>
              <Link href="/admin/password" role="menuitem"><KeyRound size={15} />Ganti password</Link>
              <form action={logout}><button role="menuitem" className="logout"><LogOut size={15} />Keluar</button></form>
            </div>
          )}
        </div>
      </header>
      {searchOpen && <SearchPalette onClose={() => setSearchOpen(false)} />}
    </>
  );
}

function SearchPalette({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { input.current?.focus(); }, []);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const items = SEARCH_ITEMS.filter((s) => !q || s.label.toLowerCase().includes(q) || s.desc.toLowerCase().includes(q));
    return q ? [...items, { href: `/admin/berita?q=${encodeURIComponent(query.trim())}`, label: `Cari berita “${query.trim()}”`, desc: 'Cari judul atau ringkasan berita', icon: Newspaper }] : items;
  }, [query]);

  const go = (href: string) => { onClose(); router.push(href); };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setIndex((i) => Math.min(i + 1, results.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setIndex((i) => Math.max(i - 1, 0)); }
    if (e.key === 'Enter' && results[index]) go(results[index].href);
    if (e.key === 'Escape') onClose();
  };

  return (
    <div className="palette-wrap" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Pencarian">
        <div className="palette-input">
          <Search size={17} />
          <input ref={input} value={query} onChange={(e) => { setQuery(e.target.value); setIndex(0); }} onKeyDown={onKey} placeholder="Cari menu atau berita..." aria-label="Kata kunci" />
          <button type="button" onClick={onClose} aria-label="Tutup"><X size={16} /></button>
        </div>
        <ul className="palette-list">
          {results.map((r, i) => {
            const Icon = r.icon;
            return (
              <li key={r.href}>
                <button type="button" className={i === index ? 'on' : ''} onMouseEnter={() => setIndex(i)} onClick={() => go(r.href)}>
                  <span className="nav-tile"><Icon size={15} /></span>
                  <span className="palette-text"><b>{r.label}</b><small>{r.desc}</small></span>
                  {i === index && <CornerDownLeft size={14} className="palette-enter" />}
                </button>
              </li>
            );
          })}
        </ul>
        <p className="palette-foot"><kbd>↑</kbd><kbd>↓</kbd> pilih <kbd>Enter</kbd> buka <kbd>Esc</kbd> tutup</p>
      </div>
    </div>
  );
}

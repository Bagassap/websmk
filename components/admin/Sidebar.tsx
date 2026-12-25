'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { ChevronDown, ChevronRight, X } from 'lucide-react';
import { MENU, dailyGreeting, isActive, itemActive } from './menu';

/**
 * Sidebar putih berbentuk rail ikon yang melebar saat disorot (atau difokus dengan keyboard),
 * mengikuti alur sidebar LMS PPLG dengan warna sekolah.
 */
export default function Sidebar({ name }: { name: string }) {
  const path = usePathname();
  const search = useSearchParams().toString();
  const [open, setOpen] = useState<Set<string>>(
    () => new Set(MENU.filter((m) => m.submenu && itemActive(m, path, search)).map((m) => m.key)),
  );
  const toggle = (key: string) => setOpen((prev) => {
    const next = new Set(prev);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });

  // Di HP sidebar menjadi menu geser yang dibuka tombol ☰ di topbar.
  const [drawer, setDrawer] = useState(false);
  useEffect(() => {
    const onOpen = () => setDrawer(true);
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setDrawer(false); };
    window.addEventListener('admin:menu', onOpen);
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('admin:menu', onOpen); window.removeEventListener('keydown', onKey); };
  }, []);
  useEffect(() => { setDrawer(false); }, [path, search]);
  useEffect(() => {
    document.body.style.overflow = drawer ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [drawer]);

  return (
    <>
    {drawer && <div className="side-backdrop" onClick={() => setDrawer(false)} aria-hidden="true" />}
    <aside className={`side${drawer ? ' open' : ''}`} id="admin-menu" aria-label="Menu admin">
      <button type="button" className="side-close" onClick={() => setDrawer(false)} aria-label="Tutup menu"><X size={17} /></button>
      <div className="side-brand">
        <img className="brand-mark" src="/icon.png" alt="" width={36} height={36} />
        <span className="side-text brand-name"><b>Admin</b><small>SMK MA&apos;ARIF</small></span>
      </div>

      <div className="side-profile">
        <span className="avatar-badge" aria-hidden="true">{name.charAt(0).toUpperCase()}</span>
        <div className="side-text profile-text">
          <p className="profile-name">Halo, {name}</p>
          <p className="profile-role">Administrator · SMK Ma&apos;arif</p>
          <p className="profile-quote">&ldquo;{dailyGreeting()}&rdquo;</p>
        </div>
      </div>

      <nav className="side-nav">
        <ul>
          {MENU.map((item) => {
            const active = itemActive(item, path, search);
            const Icon = item.icon;
            const inner = (
              <>
                <span className="nav-tile"><Icon size={17} strokeWidth={1.9} /></span>
                <span className="side-text nav-label">{item.label}</span>
              </>
            );
            if (!item.submenu) {
              return (
                <li key={item.key}>
                  <Link href={item.href!} className={`nav-item${active ? ' on' : ''}`} aria-current={active ? 'page' : undefined} title={item.label}>
                    {inner}
                    <ChevronRight className="side-text nav-chev" size={14} />
                  </Link>
                </li>
              );
            }
            const expanded = open.has(item.key);
            return (
              <li key={item.key}>
                <button type="button" className={`nav-item${active ? ' on' : ''}`} aria-expanded={expanded} onClick={() => toggle(item.key)} title={item.label}>
                  {inner}
                  <ChevronDown className={`side-text nav-chev${expanded ? ' up' : ''}`} size={15} />
                </button>
                <ul className={`nav-sub${expanded ? ' open' : ''}`}>
                  {item.submenu.map((sub) => {
                    const on = isActive(sub.href, path, search);
                    const SubIcon = sub.icon;
                    return (
                      <li key={sub.href}>
                        <Link href={sub.href} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined} tabIndex={expanded ? 0 : -1}>
                          <SubIcon size={13} />{sub.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="side-foot side-text">
        <p>Panel Admin — SMK Ma&apos;arif NU 01 Limpung</p>
        <p>© {new Date().getFullYear()} Sekolah Keren</p>
      </div>
    </aside>
    </>
  );
}

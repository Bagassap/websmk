import {
  FilePen, FileText, Image, KeyRound, LayoutDashboard, Newspaper, Settings, SquarePen, Tags, Users, type LucideIcon,
} from 'lucide-react';

// Daftar menu panel admin, dipakai sidebar, navigasi HP, dan pencarian (Ctrl+K).

export type SubItem = { href: string; label: string; icon: LucideIcon; desc: string };
export type MenuItem = { key: string; label: string; icon: LucideIcon; href?: string; desc?: string; submenu?: SubItem[] };

export const MENU: MenuItem[] = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/admin', desc: 'Ringkasan website' },
  {
    key: 'berita', label: 'Berita', icon: Newspaper, submenu: [
      { href: '/admin/berita', label: 'Semua Berita', icon: Newspaper, desc: 'Kelola berita sekolah' },
      { href: '/admin/berita/baru', label: 'Tulis Berita', icon: SquarePen, desc: 'Buat berita baru' },
      { href: '/admin/berita?status=draft', label: 'Draf', icon: FilePen, desc: 'Berita yang belum tayang' },
      { href: '/admin/kategori', label: 'Kategori', icon: Tags, desc: 'Kelompokkan berita' },
    ],
  },
  { key: 'halaman', label: 'Halaman', icon: FileText, href: '/admin/halaman', desc: 'Profil, jurusan, fasilitas' },
  { key: 'media', label: 'Media', icon: Image, href: '/admin/media', desc: 'Unggah foto dan galeri' },
  { key: 'guru', label: 'Guru & Staff', icon: Users, href: '/admin/guru', desc: 'Data tenaga pendidik' },
  { key: 'pengaturan', label: 'Pengaturan', icon: Settings, href: '/admin/pengaturan', desc: 'Alamat, kontak, teks beranda' },
  { key: 'password', label: 'Password', icon: KeyRound, href: '/admin/password', desc: 'Ganti password admin' },
];

const pathOf = (href: string) => href.split('?')[0];

/** Menu aktif untuk alamat sekarang. `search` dipakai untuk membedakan Draf dari Semua Berita. */
export function isActive(href: string, path: string, search = ''): boolean {
  const [p, q] = href.split('?');
  if (p === '/admin') return path === '/admin';
  if (q) return path === p && search.includes(q);
  if (p === '/admin/berita') return (path === p && !search.includes('status=draft')) || /^\/admin\/berita\/\d+/.test(path);
  return path === p || path.startsWith(`${p}/`);
}

export const itemActive = (item: MenuItem, path: string, search = '') =>
  item.href ? isActive(item.href, path, search) : !!item.submenu?.some((s) => isActive(s.href, path, search) || path.startsWith(`${pathOf(s.href)}/`));

const TITLES: [RegExp, string][] = [
  [/^\/admin$/, 'Dashboard'],
  [/^\/admin\/berita\/baru$/, 'Tulis Berita'],
  [/^\/admin\/berita\/\d+$/, 'Edit Berita'],
  [/^\/admin\/berita/, 'Berita'],
  [/^\/admin\/halaman\/baru$/, 'Tambah Halaman'],
  [/^\/admin\/halaman\/\d+$/, 'Edit Halaman'],
  [/^\/admin\/halaman/, 'Halaman'],
  [/^\/admin\/kategori/, 'Kategori'],
  [/^\/admin\/media/, 'Media'],
  [/^\/admin\/guru/, 'Guru & Staff'],
  [/^\/admin\/pengaturan/, 'Pengaturan'],
  [/^\/admin\/password/, 'Password'],
];
export const pageTitle = (path: string) => TITLES.find(([re]) => re.test(path))?.[1] ?? 'Admin';

/** Semua tujuan untuk pencarian Ctrl+K. */
export const SEARCH_ITEMS = MENU.flatMap((m) =>
  m.submenu ? m.submenu.map((s) => ({ href: s.href, label: s.label, desc: s.desc, icon: s.icon }))
    : [{ href: m.href!, label: m.label, desc: m.desc ?? '', icon: m.icon }]);

const GREETINGS = [
  'Semoga harimu menyenangkan!',
  'Tetap semangat berkarya hari ini!',
  'Kabar baik sekolah layak dibagikan.',
  'Jangan lupa istirahat, ya!',
  'Konsisten itu kunci keberhasilan.',
  'Hari baru, semangat baru!',
  'Terus berkarya dan berkembang!',
];
const WEEKDAY: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
export const dailyGreeting = () =>
  GREETINGS[WEEKDAY[new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Jakarta', weekday: 'short' }).format(new Date())] ?? 0];

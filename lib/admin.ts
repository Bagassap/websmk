import 'server-only';
import { notFound } from 'next/navigation';

export const KINDS = {
  berita: { type: 'post', label: 'Berita' },
  halaman: { type: 'page', label: 'Halaman' },
} as const;
export type Kind = keyof typeof KINDS;
export type ContentType = (typeof KINDS)[Kind]['type'];
export type Status = 'publish' | 'draft' | 'trash';

export const STATUSES: [Status, string][] = [['publish', 'Tayang'], ['draft', 'Draf'], ['trash', 'Sampah']];
export const STATUS_NAME: Record<string, string> = Object.fromEntries(STATUSES);
export const isStatus = (v: unknown): v is Status => STATUSES.some(([s]) => s === v);

export function kindOf(value: string): Kind {
  if (value !== 'berita' && value !== 'halaman') notFound();
  return value;
}

export const SETTING_FIELDS: [string, string][] = [
  ['site_name', 'Nama sekolah'], ['tagline', 'Slogan'], ['hero_title', 'Judul beranda'], ['hero_text', 'Teks beranda'],
  ['about_text', 'Teks tentang sekolah'], ['address', 'Alamat'], ['whatsapp', 'WhatsApp'], ['email', 'Email utama'],
  ['email_2', 'Email kedua'], ['hours', 'Jam operasional'],
];

const dateFormat = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'Asia/Jakarta' });
export const fmt = (d: Date | string) => dateFormat.format(new Date(d));
export const num = (n: unknown) => Number(n || 0).toLocaleString('id-ID');

/** Nilai untuk input datetime-local dalam waktu WIB. */
export const toWibInput = (d: Date | string) => new Date(new Date(d).getTime() + 7 * 3600000).toISOString().slice(0, 16);

export type ContentRow = {
  id: number; title: string; slug: string; excerpt: string; content_html: string; status: Status;
  featured_media_id: number | null; seo_title: string; seo_description: string; published_at: string; updated_at: string;
  views: number; image: string | null;
};
export type MediaRow = { id: number; title: string; alt: string; path: string; mime: string; in_gallery: number; created_at: string };
export type StaffRow = { id: number; name: string; role: string; photo: string; position: number };

/** File unggahan yang dipakai langsung di kode website (foto cadangan beranda), jangan dihapus otomatis. */
export const PROTECTED_UPLOADS = [
  '2025/11/246.webp',
  '2025/10/223-1.webp',
  '2026/08/WhatsApp-Image-2026-08-17-at-08.18.02-3.jpeg',
];

/**
 * Syarat SQL (alias tabel media = m) untuk media yang tidak dipakai di mana pun:
 * bukan foto guru, bukan gambar utama, bukan foto kegiatan, tidak ada di isi tulisan, pengaturan, atau menu,
 * tidak tampil di Galeri, dan tidak dipakai di kode website.
 */
export const UNUSED_MEDIA_SQL = `m.in_gallery = 0
  AND NOT EXISTS (SELECT 1 FROM staff s WHERE s.photo = '/uploads/' || m.path)
  AND NOT EXISTS (SELECT 1 FROM contents c WHERE c.featured_media_id = m.id)
  AND NOT EXISTS (SELECT 1 FROM content_photos p WHERE p.media_id = m.id)
  AND NOT EXISTS (SELECT 1 FROM contents c WHERE instr(c.content_html, m.path) > 0)
  AND NOT EXISTS (SELECT 1 FROM settings st WHERE instr(st.value, m.path) > 0)
  AND NOT EXISTS (SELECT 1 FROM menu_items mi WHERE instr(COALESCE(mi.url, ''), m.path) > 0)
  AND m.path NOT IN (${PROTECTED_UPLOADS.map((p) => `'${p.replace(/'/g, "''")}'`).join(', ')})`;

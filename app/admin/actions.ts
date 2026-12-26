'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { KINDS, SETTING_FIELDS, UNUSED_MEDIA_SQL, isStatus, kindOf } from '@/lib/admin';
import { clearFailures, clientIp, createSession, destroySession, dropOtherSessions, isLimited, recordFailure, requireUser } from '@/lib/auth';
import { hasGate } from '@/lib/gate';
import { NOW, all, batch, isUniqueError, one, q } from '@/lib/db';
import type { UploadError } from '@/lib/flash';
import { cleanHtml, excerpt, slugify } from '@/lib/html';
import { hashPassword, verifyPassword } from '@/lib/password';
import { bucket, ogKey, uploadKey } from '@/lib/storage';

export type FormState = { error?: string } | null;

// Gambar sudah dikompres di browser admin (lihat lib/compress.ts), jadi batas ini untuk hasil kompresinya.
const MAX_UPLOAD = 8 * 1024 * 1024;
const MAX_OG = 1024 * 1024;
const text = (fd: FormData, key: string) => String(fd.get(key) ?? '').trim();

/** Pindah halaman setelah menyimpan, sekaligus membuang data lama dari semua halaman (admin dan website)
 *  yang pernah dibuka, agar perubahan langsung terlihat tanpa refresh. */
function done(url: string): never {
  revalidatePath('/', 'layout');
  redirect(url);
}

/* ---------- Login dan password ---------- */

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  // Login hanya bisa dari perangkat yang sudah membuka link rahasia admin.
  if (!(await hasGate())) return { error: 'Username atau password salah.' };
  const ip = await clientIp();
  if (await isLimited(ip)) return { error: 'Terlalu banyak percobaan. Coba lagi 15 menit lagi.' };
  const u = await one<{ id: number; password_hash: string; must_change_password: number }>(
    'SELECT id, password_hash, must_change_password FROM users WHERE username = $1', [text(fd, 'username')]);
  const ok = await verifyPassword(String(fd.get('password') ?? ''), u?.password_hash || 'scrypt$00$00');
  if (!u || !ok) {
    await recordFailure(ip);
    return { error: 'Username atau password salah.' };
  }
  await clearFailures(ip);
  await createSession(u.id);
  done(u.must_change_password ? '/admin/password' : '/admin');
}

export async function logout() {
  await destroySession();
  done('/admin/login');
}

export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser({ allowMustChange: true });
  const current = String(fd.get('current') ?? '');
  const next = String(fd.get('next') ?? '');
  const u = await one<{ password_hash: string }>('SELECT password_hash FROM users WHERE id = $1', [user.id]);
  if (!u || !(await verifyPassword(current, u.password_hash))) return { error: 'Password saat ini salah.' };
  if (next.length < 10) return { error: 'Password baru minimal 10 karakter.' };
  if (next !== String(fd.get('confirm') ?? '')) return { error: 'Konfirmasi password tidak sama.' };
  if (next === current) return { error: 'Password baru harus berbeda.' };
  await q('UPDATE users SET password_hash = $1, must_change_password = 0 WHERE id = $2', [await hashPassword(next), user.id]);
  await dropOtherSessions(user.id);
  done('/admin?pesan=password');
}

/* ---------- Berita dan halaman ---------- */

async function uniqueSlug(type: string, wanted: string, id: number | null) {
  const base = slugify(wanted);
  for (let n = 1; ; n += 1) {
    const slug = n === 1 ? base : `${base}-${n}`;
    if (!(await one('SELECT id FROM contents WHERE type=$1 AND slug=$2 AND id IS NOT $3', [type, slug, id]))) return slug;
  }
}

/** Tanggal dari input datetime-local dibaca sebagai WIB. */
function wibDate(value: string) {
  const d = new Date(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? `${value}:00+07:00` : value);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

export async function saveContent(kindParam: string, idParam: number | null, _: FormState, fd: FormData): Promise<FormState> {
  await requireUser();
  const kind = kindOf(kindParam);
  const { type } = KINDS[kind];
  const id = idParam || null;
  const title = text(fd, 'title').slice(0, 300);
  if (!title) return { error: 'Judul wajib diisi.' };
  const html = cleanHtml(fd.get('content_html'));
  const slug = await uniqueSlug(type, text(fd, 'slug') || title, id);
  const status = isStatus(fd.get('status')) ? fd.get('status') : 'draft';
  const values = [title, slug, text(fd, 'excerpt') || excerpt(html), html, status, Number(fd.get('featured_media_id')) || null,
    text(fd, 'seo_title'), text(fd, 'seo_description'), wibDate(text(fd, 'published_at'))];

  // Gambar lama (utama dan foto kegiatan) dicatat dulu, agar yang sudah tidak dipakai bisa dihapus setelah disimpan.
  const before = id ? await all<{ path: string; id: number }>(`SELECT m.path, m.id FROM media m WHERE m.id = (SELECT featured_media_id FROM contents WHERE id=$1)
    OR m.id IN (SELECT media_id FROM content_photos WHERE content_id=$1)`, [id]) : [];

  let savedId = id;
  if (id) {
    const r = await q(`UPDATE contents SET title=$1, slug=$2, excerpt=$3, content_html=$4, status=$5, featured_media_id=$6,
      seo_title=$7, seo_description=$8, published_at=$9, updated_at=${NOW} WHERE id=$10 AND type=$11`, [...values, id, type]);
    if (!r.changes) throw new Error('Konten tidak ditemukan.');
  } else {
    savedId = (await one<{ id: number }>(`INSERT INTO contents (title, slug, excerpt, content_html, status, featured_media_id, seo_title, seo_description, published_at, type)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`, [...values, type]))!.id;
  }
  if (type === 'post') {
    // Foto tambahan: urutan mengikuti urutan di formulir, maksimal 40 foto, tanpa duplikat.
    const photos = [...new Set(fd.getAll('photos').map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 40);
    await batch([
      [`DELETE FROM content_terms WHERE content_id=$1 AND term_id IN (SELECT id FROM terms WHERE taxonomy='category')`, [savedId]],
      ...fd.getAll('categories').map((c): [string, unknown[]] =>
        [`INSERT OR IGNORE INTO content_terms (content_id, term_id) SELECT $1, id FROM terms WHERE id=$2 AND taxonomy='category'`, [savedId, Number(c)]]),
      [`DELETE FROM content_photos WHERE content_id=$1`, [savedId]],
      ...photos.map((m, i): [string, unknown[]] =>
        [`INSERT OR IGNORE INTO content_photos (content_id, media_id, position) SELECT $1, id, $3 FROM media WHERE id=$2`, [savedId, m, i]]),
    ]);
  }
  // Foto yang diganti (misalnya hasil atur ulang tata letak) atau dilepas dari berita ikut dihapus dari R2,
  // kecuali masih dipakai di tempat lain atau tampil di Galeri.
  // Begitu juga unggahan di formulir ini yang tidak jadi dipakai (diganti atau dilepas sebelum disimpan).
  const discarded = fd.getAll('discard').map(String).filter((u) => u.startsWith('/uploads/')).slice(0, 100);
  for (const url of new Set([...before.map((m) => `/uploads/${m.path}`), ...discarded])) await removeUnusedImage(url);
  done(`/admin/${kind}/${savedId}?pesan=tersimpan`);
}

/**
 * Simpan cepat dari tabel (tombol Edit): judul, status, tanggal, ringkasan, gambar utama, dan kategori.
 * Isi berita dan foto kegiatan tidak disentuh (diubah lewat editor lengkap).
 */
export async function quickSaveContent(kindParam: string, id: number, fd: FormData) {
  await requireUser();
  const kind = kindOf(kindParam);
  const { type } = KINDS[kind];
  const back = text(fd, 'back');
  const list = back.startsWith(`/admin/${kind}`) && !back.startsWith('//') ? back : `/admin/${kind}`;
  const go = (pesan: string) => done(`${list}${list.includes('?') ? '&' : '?'}pesan=${pesan}`);
  const title = text(fd, 'title').slice(0, 300);
  if (!title) go('judul-kosong');
  const cur = await one<{ featured_media_id: number | null; path: string | null }>(
    'SELECT c.featured_media_id, m.path FROM contents c LEFT JOIN media m ON m.id = c.featured_media_id WHERE c.id=$1 AND c.type=$2', [id, type]);
  if (!cur) throw new Error('Konten tidak ditemukan.');
  const status = isStatus(fd.get('status')) ? fd.get('status') : 'draft';
  const featured = Number(fd.get('featured_media_id')) || null;
  const stmts: [string, unknown[]][] = [[
    `UPDATE contents SET title=$1, status=$2, published_at=$3, excerpt=$4, featured_media_id=$5, updated_at=${NOW} WHERE id=$6 AND type=$7`,
    [title, status, wibDate(text(fd, 'published_at')), text(fd, 'excerpt').slice(0, 1000), featured, id, type],
  ]];
  if (type === 'post' && fd.get('has_categories')) {
    stmts.push([`DELETE FROM content_terms WHERE content_id=$1 AND term_id IN (SELECT id FROM terms WHERE taxonomy='category')`, [id]]);
    for (const c of fd.getAll('categories')) {
      stmts.push([`INSERT OR IGNORE INTO content_terms (content_id, term_id) SELECT $1, id FROM terms WHERE id=$2 AND taxonomy='category'`, [id, Number(c)]]);
    }
  }
  await batch(stmts);
  // Gambar utama lama dibuang dari R2 bila sudah tidak dipakai di mana pun.
  if (cur.path && cur.featured_media_id !== featured) await removeUnusedImage(`/uploads/${cur.path}`);
  go('tersimpan');
}

export async function trashContent(kindParam: string, id: number) {
  await requireUser();
  const kind = kindOf(kindParam);
  await q(`UPDATE contents SET status='trash', updated_at=${NOW} WHERE id=$1 AND type=$2`, [id, KINDS[kind].type]);
  done(`/admin/${kind}?pesan=sampah`);
}

/* ---------- Media ---------- */

function imageType(b: Uint8Array): [string, string] | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.subarray(from, to));
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ['jpg', 'image/jpeg'];
  if (b.length > 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((x, i) => b[i] === x)) return ['png', 'image/png'];
  if (b.length > 12 && ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return ['webp', 'image/webp'];
  if (b.length > 6 && ['GIF87a', 'GIF89a'].includes(ascii(0, 6))) return ['gif', 'image/gif'];
  return null;
}

const randomHex = () => [...crypto.getRandomValues(new Uint8Array(4))].map((x) => x.toString(16).padStart(2, '0')).join('');

type Stored = { id: number; url: string } | { error: UploadError };

// Di Cloudflare, file dari form bisa berupa File milik Node (bukan File global), jadi dicek bentuknya saja.
type Upload = { size: number; name?: string; arrayBuffer(): Promise<ArrayBuffer> };
const isUpload = (v: unknown): v is Upload => typeof v === 'object' && v !== null && typeof (v as Upload).arrayBuffer === 'function';

/** Menyimpan gambar hasil kompresi browser ke R2, beserta gambar pratinjau share (og). */
async function storeImage(fd: FormData, title: string, inGallery: boolean): Promise<Stored> {
  const file = fd.get('file');
  if (!isUpload(file) || !file.size) return { error: 'gambar-kosong' };
  if (file.size > MAX_UPLOAD) return { error: 'gambar-besar' };
  const data = new Uint8Array(await file.arrayBuffer());
  const kind = imageType(data);
  if (!kind) return { error: 'gambar-format' };
  const og = fd.get('og');
  const ogData = isUpload(og) && og.size && og.size <= MAX_OG ? new Uint8Array(await og.arrayBuffer()) : null;

  const now = new Date();
  const dir = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
  const original = (text(fd, 'name') || file.name || 'gambar').replace(/\.[^.]+$/, '');
  const filePath = `${dir}/${slugify(original).slice(0, 60) || 'gambar'}-${randomHex()}.${kind[0]}`;
  const r2 = await bucket();
  await r2.put(uploadKey(filePath), data, { httpMetadata: { contentType: kind[1] } });
  if (ogData && imageType(ogData)?.[0] === 'jpg') await r2.put(ogKey(filePath), ogData, { httpMetadata: { contentType: 'image/jpeg' } });
  const label = (title || original).slice(0, 200);
  const m = await one<{ id: number; path: string }>('INSERT INTO media (title, alt, path, mime, in_gallery) VALUES ($1,$2,$3,$4,$5) RETURNING id, path',
    [label, label, filePath, kind[1], inGallery]);
  return { id: m!.id, url: `/uploads/${m!.path}` };
}

/** Dipakai editor dan form guru: mengunggah satu gambar lalu mengembalikan alamatnya. */
export async function uploadImage(fd: FormData): Promise<Stored> {
  await requireUser();
  return storeImage(fd, '', false);
}

export async function uploadMedia(fd: FormData) {
  await requireUser();
  const r = await storeImage(fd, text(fd, 'title'), fd.get('in_gallery') === 'on');
  done(`/admin/media?pesan=${'error' in r ? r.error : 'unggah'}`);
}

/**
 * Edit media: judul, teks alt, tampil di Galeri, dan (opsional) ganti file dengan hasil atur ulang tata letak.
 * File pengganti diunggah dulu lewat uploadImage (replace_id). ID media tetap sama, jadi gambar utama dan
 * foto kegiatan berita ikut berganti; alamat lama di isi halaman dan foto guru juga diperbarui. File lama dihapus dari R2.
 */
export async function updateMedia(id: number, page: number, fd: FormData) {
  await requireUser();
  const cur = await one<{ path: string }>('SELECT path FROM media WHERE id=$1', [id]);
  if (!cur) throw new Error('Media tidak ditemukan.');
  const title = text(fd, 'title').slice(0, 200);
  const alt = (text(fd, 'alt') || title).slice(0, 300);
  const stmts: [string, unknown[]][] = [['UPDATE media SET title=$1, alt=$2, in_gallery=$3 WHERE id=$4', [title, alt, fd.get('in_gallery') === 'on' ? 1 : 0, id]]];
  const replaceId = Number(fd.get('replace_id')) || 0;
  let oldPath = '';
  if (replaceId && replaceId !== id) {
    const nw = await one<{ path: string; mime: string }>('SELECT path, mime FROM media WHERE id=$1', [replaceId]);
    if (nw) {
      oldPath = cur.path;
      const from = `/uploads/${cur.path}`;
      const to = `/uploads/${nw.path}`;
      stmts.push(
        ['DELETE FROM media WHERE id=$1', [replaceId]], // baris sementara dihapus dulu karena kolom path harus unik
        ['UPDATE media SET path=$1, mime=$2 WHERE id=$3', [nw.path, nw.mime, id]],
        ['UPDATE contents SET content_html=replace(content_html, $1, $2) WHERE instr(content_html, $1) > 0', [from, to]],
        ['UPDATE staff SET photo=$1 WHERE photo=$2', [to, from]],
      );
    }
  }
  await batch(stmts);
  if (oldPath) {
    try { await (await bucket()).delete([uploadKey(oldPath), ogKey(oldPath)]); } catch (e) { console.error('Gagal menghapus file lama', oldPath, e); }
  }
  done(`/admin/media?halaman=${page}&pesan=media-simpan`);
}

/** Di mana saja sebuah media dipakai (berita/halaman, foto kegiatan, isi tulisan, foto guru). */
async function mediaUsage(id: number, path: string) {
  const url = `/uploads/${path}`;
  const r = await one<{ featured: number; photos: number; html: number; staff: number }>(`SELECT
      (SELECT count(*) FROM contents WHERE featured_media_id=$1) AS featured,
      (SELECT count(*) FROM content_photos WHERE media_id=$1) AS photos,
      (SELECT count(*) FROM contents WHERE instr(content_html, $2) > 0) AS html,
      (SELECT count(*) FROM staff WHERE photo=$3) AS staff`, [id, path, url]);
  return r ?? { featured: 0, photos: 0, html: 0, staff: 0 };
}

/** Hapus media dari pustaka dan R2. Ditolak bila foto masih dipakai, agar tidak ada gambar rusak di website. */
export async function deleteMedia(id: number, page: number) {
  await requireUser();
  const m = await one<{ path: string }>('SELECT path FROM media WHERE id=$1', [id]);
  if (!m) done(`/admin/media?halaman=${page}&pesan=media-hapus`);
  const u = await mediaUsage(id, m.path);
  if (u.featured + u.photos + u.html + u.staff > 0) done(`/admin/media?halaman=${page}&pesan=media-dipakai`);
  await q('DELETE FROM media WHERE id=$1', [id]);
  try { await (await bucket()).delete([uploadKey(m.path), ogKey(m.path)]); } catch (e) { console.error('Gagal menghapus file', m.path, e); }
  done(`/admin/media?halaman=${page}&pesan=media-hapus`);
}

/** Hapus semua media yang tidak dipakai di mana pun (lihat UNUSED_MEDIA_SQL), dari pustaka dan R2. */
export async function cleanupUnusedMedia() {
  await requireUser();
  const rows = await all<{ id: number; path: string }>(`SELECT m.id, m.path FROM media m WHERE ${UNUSED_MEDIA_SQL} LIMIT 400`);
  if (!rows.length) done('/admin/media?pesan=media-bersih-kosong');
  try {
    await (await bucket()).delete(rows.flatMap((r) => [uploadKey(r.path), ogKey(r.path)]));
  } catch (e) { console.error('Gagal menghapus sebagian file', e); }
  for (let i = 0; i < rows.length; i += 50) {
    const ids = rows.slice(i, i + 50).map((r) => r.id);
    await q(`DELETE FROM media WHERE id IN (${ids.map((_, k) => `$${k + 1}`).join(',')})`, ids);
  }
  done(`/admin/media?pesan=media-bersih&n=${rows.length}`);
}

export async function toggleGallery(id: number, page: number) {
  await requireUser();
  await q('UPDATE media SET in_gallery = 1 - in_gallery WHERE id=$1', [id]);
  done(`/admin/media?halaman=${page}&pesan=galeri-ubah`);
}

/* ---------- Kategori berita ---------- */

/** Tambah atau ubah kategori. Slug dipakai di alamat website: /berita?kategori=<slug>. */
export async function saveCategory(fd: FormData) {
  await requireUser();
  const id = Number(fd.get('id')) || 0;
  const name = text(fd, 'name').slice(0, 100);
  if (!name) done('/admin/kategori?pesan=kategori-nama');
  const slug = slugify(text(fd, 'slug') || name).slice(0, 100);
  const taken = await one('SELECT id FROM terms WHERE taxonomy=$1 AND slug=$2 AND id<>$3', ['category', slug, id]);
  if (taken) done('/admin/kategori?pesan=kategori-duplikat');
  if (id) await q(`UPDATE terms SET name=$1, slug=$2 WHERE id=$3 AND taxonomy='category'`, [name, slug, id]);
  else await q(`INSERT INTO terms (taxonomy, slug, name) VALUES ('category', $1, $2)`, [slug, name]);
  done(`/admin/kategori?pesan=${id ? 'kategori-simpan' : 'kategori-tambah'}`);
}

/** Hapus kategori. Beritanya tidak ikut terhapus, hanya label kategorinya yang dilepas. */
export async function deleteCategory(id: number) {
  await requireUser();
  const n = await one<{ n: number }>(`SELECT count(*) AS n FROM terms WHERE taxonomy='category'`);
  if ((n?.n ?? 0) <= 1) done('/admin/kategori?pesan=kategori-terakhir');
  await batch([
    ['DELETE FROM content_terms WHERE term_id=$1', [id]],
    [`DELETE FROM terms WHERE id=$1 AND taxonomy='category'`, [id]],
  ]);
  done('/admin/kategori?pesan=kategori-hapus');
}

/* ---------- Guru dan staff ---------- */

export async function saveStaff(fd: FormData) {
  await requireUser();
  const name = text(fd, 'name');
  const photo = text(fd, 'photo');
  const safePhoto = /^\/uploads\/[^\s"'<>]+$/.test(photo) ? photo : '';
  if (!name) done('/admin/guru?pesan=guru-nama');
  const id = Number(fd.get('id'));
  let pesan = 'guru-simpan';
  const cur = id ? await one<{ photo: string; position: number }>('SELECT photo, position FROM staff WHERE id=$1', [id]) : null;
  const old = safePhoto ? cur?.photo : null;
  try {
    if (id) {
      const to = Math.max(0, Math.trunc(Number(fd.get('position')) || 0));
      const from = cur?.position ?? to;
      const update: [string, unknown[]] = [`UPDATE staff SET name=$1, role=$2, photo=COALESCE(NULLIF($3,''), photo), position=$4 WHERE id=$5`, [name, text(fd, 'role'), safePhoto, to, id]];
      // Nomor urut tujuan sudah dipakai guru lain: geser guru lain satu nomor, dalam satu transaksi.
      // - pindah ke nomor lebih besar: guru di antaranya naik satu (nomornya berkurang)
      // - pindah ke nomor lebih kecil: guru di antaranya turun satu (nomornya bertambah)
      // - nomor tidak berubah tetapi ternyata dobel (data lama), atau belum punya nomor: guru lain mulai nomor itu turun satu
      const taken = await one('SELECT 1 FROM staff WHERE position=$1 AND id<>$2', [to, id]);
      let shift: [string, unknown[]] | null = null;
      if (taken) {
        if (from > 0 && to > from) shift = ['UPDATE staff SET position=position-1 WHERE position>$1 AND position<=$2 AND id<>$3', [from, to, id]];
        else if (from > 0 && to < from) shift = ['UPDATE staff SET position=position+1 WHERE position>=$1 AND position<$2 AND id<>$3', [to, from, id]];
        else shift = ['UPDATE staff SET position=position+1 WHERE position>=$1 AND id<>$2', [to, id]];
      }
      await batch(shift ? [shift, update] : [update]);
    } else await q('INSERT INTO staff (name, role, photo, position) VALUES ($1,$2,$3,(SELECT COALESCE(max(position),0)+1 FROM staff))', [name, text(fd, 'role'), safePhoto]);
    } catch (e) {
    if (!isUniqueError(e)) throw e;
    pesan = 'guru-duplikat';
  }
  if (old && old !== safePhoto && pesan === 'guru-simpan') await removeUnusedImage(old);
  done(`/admin/guru?pesan=${pesan}`);
}

export async function deleteStaff(id: number) {
  await requireUser();
  const old = await one<{ photo: string }>('SELECT photo FROM staff WHERE id=$1', [id]);
  await q('DELETE FROM staff WHERE id=$1', [id]);
  if (old?.photo) await removeUnusedImage(old.photo);
  done('/admin/guru?pesan=guru-hapus');
}

/**
 * Menghapus gambar lama dari R2 dan pustaka media jika tidak dipakai di tempat lain
 * (guru lain, gambar utama/foto berita, isi halaman, atau galeri), agar penyimpanan tidak terus bertambah.
 */
async function removeUnusedImage(url: string) {
  const m = /^\/uploads\/([^\s"'<>?#]+)$/.exec(url);
  if (!m) return;
  const path = decodeURI(m[1]);
  const media = await one<{ id: number }>('SELECT id FROM media WHERE path=$1', [path]);
  if (media) {
    // Aturan yang sama dengan tombol "Hapus semua yang tidak terpakai" di menu Media.
    if (!(await one(`SELECT 1 FROM media m WHERE m.id=$1 AND ${UNUSED_MEDIA_SQL}`, [media.id]))) return;
  } else if (await one(`SELECT 1 FROM staff WHERE photo=$1 UNION ALL SELECT 1 FROM contents WHERE instr(content_html, $2) > 0`, [url, path])) {
    return;
  }
  try {
    const r2 = await bucket();
    await r2.delete([uploadKey(path), ogKey(path)]);
    if (media) await q('DELETE FROM media WHERE id=$1', [media.id]);
  } catch (e) {
    // Gagal membersihkan tidak boleh menggagalkan penyimpanan data guru.
    console.error('Gagal menghapus gambar lama', path, e);
  }
}

/* ---------- Pengaturan ---------- */

export async function saveSettings(fd: FormData) {
  await requireUser();
  for (const [key] of SETTING_FIELDS) {
    await q('INSERT INTO settings (key, value) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value', [key, text(fd, key)]);
  }
  done('/admin/pengaturan?pesan=pengaturan');
}

import type { Metadata } from 'next';
import { toggleGallery } from '@/app/admin/actions';
import MediaEdit from '@/components/admin/MediaEdit';
import MediaUpload from '@/components/admin/MediaUpload';
import AdminPager from '@/components/admin/Pager';
import type { MediaRow } from '@/lib/admin';
import { requireUser } from '@/lib/auth';
import { all, one } from '@/lib/db';
import { pageNumber } from '@/lib/format';

export const metadata: Metadata = { title: 'Media' };
const SIZE = 30;

export default async function MediaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requireUser();
  const page = pageNumber((await searchParams).halaman);
  const total = (await one<{ total: number }>(`SELECT count(*) AS total FROM media WHERE mime LIKE 'image/%'`))?.total ?? 0;
  const rows = await all<MediaRow & { featured: number; in_post: number }>(`SELECT m.*,
      EXISTS (SELECT 1 FROM contents WHERE featured_media_id = m.id) AS featured,
      (EXISTS (SELECT 1 FROM contents WHERE featured_media_id = m.id) OR EXISTS (SELECT 1 FROM content_photos WHERE media_id = m.id)) AS in_post
    FROM media m WHERE m.mime LIKE 'image/%' ORDER BY m.created_at DESC, m.id DESC LIMIT ${SIZE} OFFSET ${(page - 1) * SIZE}`);
  return (
    <>
      <div className="bar"><h1>Media ({total} gambar)</h1></div>
      <MediaUpload />
      <div className="media-grid">
        {rows.map((m) => (
          <figure key={m.id}>
            <img src={`/uploads/${m.path}`} alt={m.alt || m.title} loading="lazy" />
            <figcaption>{m.title}</figcaption>
            <div className="media-actions">
              <MediaEdit page={page} item={{ id: m.id, title: m.title, alt: m.alt, path: m.path, mime: m.mime, inGallery: !!m.in_gallery, inPost: !!m.in_post, featured: !!m.featured }} />
              <form action={toggleGallery.bind(null, m.id, page)}>
                <button className="linkish">{m.in_gallery ? 'Keluarkan dari Galeri' : 'Masukkan ke Galeri'}</button>
              </form>
            </div>
          </figure>
        ))}
      </div>
      <AdminPager page={page} pages={Math.max(1, Math.ceil(total / SIZE))} />
    </>
  );
}

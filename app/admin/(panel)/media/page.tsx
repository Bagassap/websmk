import type { Metadata } from 'next';
import { toggleGallery } from '@/app/admin/actions';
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
  const rows = await all<MediaRow>(`SELECT * FROM media WHERE mime LIKE 'image/%' ORDER BY created_at DESC, id DESC LIMIT ${SIZE} OFFSET ${(page - 1) * SIZE}`);
  return (
    <>
      <div className="bar"><h1>Media ({total} gambar)</h1></div>
      <MediaUpload />
      <div className="media-grid">
        {rows.map((m) => (
          <figure key={m.id}>
            <img src={`/uploads/${m.path}`} alt={m.alt || m.title} loading="lazy" />
            <figcaption>{m.title}</figcaption>
            <form action={toggleGallery.bind(null, m.id, page)}>
              <button className="linkish">{m.in_gallery ? 'Keluarkan dari Galeri' : 'Masukkan ke Galeri'}</button>
            </form>
          </figure>
        ))}
      </div>
      <AdminPager page={page} pages={Math.max(1, Math.ceil(total / SIZE))} />
    </>
  );
}

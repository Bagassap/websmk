import type { Metadata } from 'next';
import Link from 'next/link';
import { CalendarDays, ExternalLink, Eye, FileText, Newspaper, Plus, Search, Trash2 } from 'lucide-react';
import { trashContent } from '@/app/admin/actions';
import ConfirmButton from '@/components/admin/ConfirmButton';
import ContentQuickEdit from '@/components/admin/ContentQuickEdit';
import TableFoot from '@/components/admin/TableFoot';
import { KINDS, STATUSES, STATUS_NAME, fmt, isStatus, kindOf, num, toWibInput, type Status } from '@/lib/admin';
import { requireUser } from '@/lib/auth';
import { all } from '@/lib/db';
import { pageNumber, textParam } from '@/lib/format';

type Props = { params: Promise<{ kind: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
type Row = { id: number; title: string; slug: string; status: Status; published_at: string; views: number; thumb: string | null; excerpt: string; featured_media_id: number | null; cats: string | null };
const SIZE = 20;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: KINDS[kindOf((await params).kind)].label };
}

// Tabel mengikuti gaya tabel LMS PPLG: kartu putih, kepala kolom abu-abu, pil status, tombol aksi berwarna.
// Di HP baris tabel berubah menjadi daftar.
export default async function ContentListPage({ params, searchParams }: Props) {
  await requireUser();
  const kind = kindOf((await params).kind);
  const { type, label } = KINDS[kind];
  const sp = await searchParams;
  const page = pageNumber(sp.halaman);
  const search = textParam(sp.q);
  const rawStatus = textParam(sp.status);
  const status: Status | '' = isStatus(rawStatus) ? rawStatus : '';

  const values: unknown[] = [type];
  let base = 'c.type = $1';
  if (search) { values.push(`%${search.replace(/[\\%_]/g, '\\$&')}%`); base += ` AND c.title LIKE $${values.length} ESCAPE '\\'`; }
  const where = status ? `${base} AND c.status = '${status}'` : `${base} AND c.status <> 'trash'`;
  const [counts, rows, categories] = await Promise.all([
    all<{ status: Status; n: number }>(`SELECT c.status, count(*) AS n FROM contents c WHERE ${base} GROUP BY c.status`, values),
    all<Row>(`SELECT c.id, c.title, c.slug, c.status, c.published_at, c.views, m.path AS thumb, c.excerpt, c.featured_media_id,
        (SELECT group_concat(ct.term_id) FROM content_terms ct JOIN terms t ON t.id = ct.term_id AND t.taxonomy = 'category' WHERE ct.content_id = c.id) AS cats
      FROM contents c LEFT JOIN media m ON m.id = c.featured_media_id
      WHERE ${where} ORDER BY c.published_at DESC LIMIT ${SIZE} OFFSET ${(page - 1) * SIZE}`, values),
    type === 'post' ? all<{ id: number; name: string }>(`SELECT id, name FROM terms WHERE taxonomy='category' ORDER BY name`) : Promise.resolve([]),
  ]);
  const count = (s: Status) => counts.find((c) => c.status === s)?.n ?? 0;
  const all_ = count('publish') + count('draft');
  const total = status ? count(status) : all_;
  const query = { ...(search ? { q: search } : {}), ...(status ? { status } : {}) };
  const tabHref = (s: string) => `?${new URLSearchParams({ ...(search ? { q: search } : {}), ...(s ? { status: s } : {}) })}`;
  const publicUrl = (r: Row) => (type === 'post' ? `/berita/${r.slug}` : `/${r.slug}`);
  const KindIcon = type === 'post' ? Newspaper : FileText;

  const thumb = (r: Row) => (
    <span className="dt-thumb">
      {r.thumb ? <img src={`/uploads/${r.thumb}`} alt="" loading="lazy" /> : <KindIcon size={16} />}
    </span>
  );
  const actions = (r: Row) => (
    <div className="dt-actions">
      <ContentQuickEdit kind={kind} label={label} isPost={type === 'post'} categories={categories} item={{
        id: r.id, title: r.title, status: r.status, publishedAt: toWibInput(r.published_at), excerpt: r.excerpt || '',
        featuredId: r.featured_media_id, image: r.thumb, categories: (r.cats || '').split(',').filter(Boolean).map(Number),
      }} />
      {r.status === 'publish' && <a className="act view" href={publicUrl(r)} target="_blank" rel="noopener"><ExternalLink size={13} />Lihat</a>}
      {r.status !== 'trash' && (
        <form action={trashContent.bind(null, kind, r.id)}>
          <ConfirmButton className="act del" okText="Ya, pindahkan" message={`Pindahkan "${r.title}" ke Sampah?`}><Trash2 size={13} />Hapus</ConfirmButton>
        </form>
      )}
    </div>
  );

  return (
    <>
      <div className="bar">
        <div><p className="bar-kicker">Konten</p><h1>{label}</h1></div>
        <Link className="btn" href={`/admin/${kind}/baru`}><Plus size={16} />Tambah {label}</Link>
      </div>

      <div className="dtable">
        <div className="dt-tools">
          <nav className="seg" aria-label="Saring status">
            <Link href={tabHref('')} className={!status ? 'on' : ''}>Semua <b>{all_}</b></Link>
            {STATUSES.map(([v, l]) => <Link key={v} href={tabHref(v)} className={status === v ? 'on' : ''}>{l} <b>{count(v)}</b></Link>)}
          </nav>
          <form className="dt-search">
            {status && <input type="hidden" name="status" value={status} />}
            <Search size={15} />
            <input name="q" defaultValue={search} placeholder={`Cari judul ${label.toLowerCase()}...`} aria-label="Cari judul" />
          </form>
        </div>

        {rows.length === 0 ? (
          <div className="dt-empty">
            <span><KindIcon size={24} /></span>
            <p>{search ? `Tidak ada ${label.toLowerCase()} yang cocok dengan “${search}”` : `Belum ada ${label.toLowerCase()} di sini`}</p>
          </div>
        ) : (
          <>
            <div className="dt-scroll">
              <table>
                <thead><tr><th>Judul</th><th>Status</th><th>Tanggal</th>{type === 'post' && <th>Dibaca</th>}<th>Aksi</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div className="dt-name">
                          {thumb(r)}
                          <div><Link href={`/admin/${kind}/${r.id}`}>{r.title}</Link><small>{publicUrl(r)}</small></div>
                        </div>
                      </td>
                      <td><span className={`pill ${r.status}`}>{STATUS_NAME[r.status] || r.status}</span></td>
                      <td className="dt-muted">{fmt(r.published_at)}</td>
                      {type === 'post' && <td className="dt-muted"><span className="dt-views"><Eye size={13} />{num(r.views)}</span></td>}
                      <td>{actions(r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="dt-list">
              {rows.map((r) => (
                <li key={r.id}>
                  <div className="dt-name">
                    {thumb(r)}
                    <div><Link href={`/admin/${kind}/${r.id}`}>{r.title}</Link><small>{publicUrl(r)}</small></div>
                    <span className={`pill ${r.status}`}>{STATUS_NAME[r.status] || r.status}</span>
                  </div>
                  <div className="dt-meta">
                    <span><CalendarDays size={12} />{fmt(r.published_at)}</span>
                    {type === 'post' && <span><Eye size={12} />{num(r.views)} dibaca</span>}
                  </div>
                  {actions(r)}
                </li>
              ))}
            </ul>
          </>
        )}

        <TableFoot page={page} size={SIZE} total={total} shown={rows.length} query={query} />
      </div>
    </>
  );
}

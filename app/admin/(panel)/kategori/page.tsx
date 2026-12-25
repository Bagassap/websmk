import type { Metadata } from 'next';
import { ExternalLink, Plus, Tags, Trash2 } from 'lucide-react';
import { deleteCategory, saveCategory } from '@/app/admin/actions';
import CategoryEdit from '@/components/admin/CategoryEdit';
import ConfirmButton from '@/components/admin/ConfirmButton';
import { requireUser } from '@/lib/auth';
import { all } from '@/lib/db';
import { num } from '@/lib/admin';

export const metadata: Metadata = { title: 'Kategori' };

type Row = { id: number; name: string; slug: string; posts: number };

// Kategori berita: tambah, edit (nama & slug), dan hapus. Menghapus kategori tidak menghapus beritanya.
export default async function CategoryPage() {
  await requireUser();
  const rows = await all<Row>(`SELECT t.id, t.name, t.slug,
      (SELECT count(*) FROM content_terms ct JOIN contents c ON c.id = ct.content_id AND c.status <> 'trash' WHERE ct.term_id = t.id) AS posts
    FROM terms t WHERE t.taxonomy = 'category' ORDER BY t.name`);
  const last = rows.length <= 1;

  const actions = (r: Row) => (
    <div className="dt-actions">
      <CategoryEdit id={r.id} name={r.name} slug={r.slug} />
      <a className="act view" href={`/berita?kategori=${encodeURIComponent(r.slug)}`} target="_blank" rel="noopener"><ExternalLink size={13} />Lihat</a>
      {!last && (
        <form action={deleteCategory.bind(null, r.id)}>
          <ConfirmButton className="act del" message={r.posts
            ? `Hapus kategori "${r.name}"? ${r.posts} berita akan kehilangan kategori ini, tetapi beritanya tetap ada.`
            : `Hapus kategori "${r.name}"?`}><Trash2 size={13} />Hapus</ConfirmButton>
        </form>
      )}
    </div>
  );

  return (
    <>
      <div className="bar"><div><p className="bar-kicker">Berita</p><h1>Kategori</h1></div></div>

      <form action={saveCategory} className="panel staff-form cat-form">
        <p className="panel-title"><Plus size={16} />Tambah Kategori</p>
        <label>Nama<input name="name" required maxLength={100} placeholder="mis. Prestasi" /></label>
        <label>Alamat (slug, boleh kosong)<input name="slug" maxLength={100} pattern="[a-z0-9\-]*" placeholder="prestasi" /></label>
        <button className="btn">Tambah</button>
      </form>

      <div className="dtable">
        <div className="dt-tools"><p className="dt-title"><span className="card-ico"><Tags size={14} /></span>Daftar Kategori</p></div>
        {rows.length === 0 ? (
          <div className="dt-empty"><span><Tags size={24} /></span><p>Belum ada kategori</p></div>
        ) : (
          <>
            <div className="dt-scroll">
              <table>
                <thead><tr><th>Nama</th><th>Alamat</th><th>Jumlah berita</th><th>Aksi</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id}>
                      <td><div className="dt-name"><span className="dt-avatar initials"><Tags size={15} /></span><strong>{r.name}</strong></div></td>
                      <td className="dt-muted">/berita?kategori={r.slug}</td>
                      <td><span className="dt-no">{num(r.posts)}</span></td>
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
                    <span className="dt-avatar initials"><Tags size={15} /></span>
                    <div className="dt-fields"><strong>{r.name}</strong><span className="dt-muted">/berita?kategori={r.slug}</span></div>
                    <span className="dt-no" title="Jumlah berita">{num(r.posts)}</span>
                  </div>
                  {actions(r)}
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="dt-foot"><span>{rows.length} kategori</span><span className="dt-hint">{last ? 'Kategori terakhir tidak bisa dihapus' : 'Menghapus kategori tidak menghapus beritanya'}</span></div>
      </div>
    </>
  );
}

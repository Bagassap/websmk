import type { Metadata } from 'next';
import { Search, Trash2, UserPlus, Users } from 'lucide-react';
import { deleteStaff, saveStaff } from '@/app/admin/actions';
import ConfirmButton from '@/components/admin/ConfirmButton';
import StaffEdit from '@/components/admin/StaffEdit';
import StaffPhoto from '@/components/admin/StaffPhoto';
import type { StaffRow } from '@/lib/admin';
import { requireUser } from '@/lib/auth';
import { all } from '@/lib/db';
import { textParam } from '@/lib/format';

export const metadata: Metadata = { title: 'Guru & Staff' };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const initials = (name: string) => name.replace(/[^A-Za-z\s]/g, ' ').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

// Tabel gaya LMS PPLG. Tombol Edit membuka formulir untuk mengubah nama, jabatan, nomor urut, dan foto.
export default async function StaffPage({ searchParams }: Props) {
  await requireUser();
  const search = textParam((await searchParams).q);
  const rows = search
    ? await all<StaffRow>(`SELECT * FROM staff WHERE name LIKE $1 ESCAPE '\\' OR role LIKE $1 ESCAPE '\\' ORDER BY position, id`, [`%${search.replace(/[\\%_]/g, '\\$&')}%`])
    : await all<StaffRow>('SELECT * FROM staff ORDER BY position, id');

  const avatar = (s: StaffRow) => (s.photo
    ? <img className="dt-avatar" src={s.photo} alt="" loading="lazy" />
    : <span className="dt-avatar initials">{initials(s.name)}</span>);
  const actions = (s: StaffRow) => (
    <div className="dt-actions">
      <StaffEdit staff={{ id: s.id, name: s.name, role: s.role, position: s.position, photo: s.photo }} />
      <form action={deleteStaff.bind(null, s.id)}>
        <ConfirmButton className="act del" message={`Hapus data ${s.name}?`}><Trash2 size={13} />Hapus</ConfirmButton>
      </form>
    </div>
  );

  return (
    <>
      <div className="bar"><div><p className="bar-kicker">Data Sekolah</p><h1>Guru &amp; Staff</h1></div></div>

      <form action={saveStaff} className="panel staff-form">
        <p className="panel-title"><UserPlus size={16} />Tambah Guru / Staff</p>
        <input type="hidden" name="photo" />
        <label>Nama<input name="name" required /></label>
        <label>Jabatan / Mapel<input name="role" /></label>
        <StaffPhoto />
        <button className="btn">Tambah</button>
      </form>

      <div className="dtable">
        <div className="dt-tools">
          <p className="dt-title"><span className="card-ico"><Users size={14} /></span>Daftar Guru &amp; Staff</p>
          <form className="dt-search">
            <Search size={15} />
            <input name="q" defaultValue={search} placeholder="Cari nama atau jabatan..." aria-label="Cari nama atau jabatan" />
          </form>
        </div>

        {rows.length === 0 ? (
          <div className="dt-empty"><span><Users size={24} /></span><p>{search ? `Tidak ada yang cocok dengan “${search}”` : 'Belum ada data guru & staff'}</p></div>
        ) : (
          <>
            <div className="dt-scroll">
              <table>
                <thead><tr><th>Nama</th><th>Jabatan / Mapel</th><th>Urutan</th><th>Aksi</th></tr></thead>
                <tbody>
                  {rows.map((s) => (
                    <tr key={s.id}>
                      <td><div className="dt-name">{avatar(s)}<strong>{s.name}</strong></div></td>
                      <td className="dt-muted">{s.role || '—'}</td>
                      <td><span className="dt-no">{s.position}</span></td>
                      <td>{actions(s)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="dt-list">
              {rows.map((s) => (
                <li key={s.id}>
                  <div className="dt-name">
                    {avatar(s)}
                    <div className="dt-fields"><strong>{s.name}</strong><span className="dt-muted">{s.role || '—'}</span></div>
                    <span className="dt-no" title="Nomor urut">No. {s.position}</span>
                  </div>
                  {actions(s)}
                </li>
              ))}
            </ul>
          </>
        )}
        <div className="dt-foot"><span>{rows.length} orang{search ? ` cocok dengan “${search}”` : ''}</span><span className="dt-hint">Tekan Edit untuk mengubah data atau foto</span></div>
      </div>
    </>
  );
}

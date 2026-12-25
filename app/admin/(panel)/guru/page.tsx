import type { Metadata } from 'next';
import { Camera, Save, Search, Trash2, UserPlus, Users } from 'lucide-react';
import { deleteStaff, saveStaff } from '@/app/admin/actions';
import ConfirmButton from '@/components/admin/ConfirmButton';
import StaffPhoto from '@/components/admin/StaffPhoto';
import type { StaffRow } from '@/lib/admin';
import { requireUser } from '@/lib/auth';
import { all } from '@/lib/db';
import { textParam } from '@/lib/format';

export const metadata: Metadata = { title: 'Guru & Staff' };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const initials = (name: string) => name.replace(/[^A-Za-z\s]/g, ' ').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

// Tabel gaya LMS PPLG. Nama, jabatan, dan urutan bisa langsung diubah di baris lalu tekan Simpan.
export default async function StaffPage({ searchParams }: Props) {
  await requireUser();
  const search = textParam((await searchParams).q);
  const rows = search
    ? await all<StaffRow>(`SELECT * FROM staff WHERE name LIKE $1 ESCAPE '\\' OR role LIKE $1 ESCAPE '\\' ORDER BY position, id`, [`%${search.replace(/[\\%_]/g, '\\$&')}%`])
    : await all<StaffRow>('SELECT * FROM staff ORDER BY position, id');

  const avatar = (s: StaffRow) => (s.photo
    ? <img className="dt-avatar" src={s.photo} alt="" loading="lazy" />
    : <span className="dt-avatar initials">{initials(s.name)}</span>);
  const actions = (s: StaffRow, f: string) => (
    <div className="dt-actions">
      <form id={f} action={saveStaff}>
        <input type="hidden" name="id" value={s.id} /><input type="hidden" name="photo" />
        <StaffPhoto asLink className="act view"><Camera size={13} />Foto</StaffPhoto>
      </form>
      <button form={f} className="act edit"><Save size={13} />Simpan</button>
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
                  {rows.map((s) => {
                    const f = `s${s.id}`;
                    return (
                      <tr key={s.id}>
                        <td><div className="dt-name">{avatar(s)}<input className="dt-input strong" form={f} name="name" defaultValue={s.name} required aria-label="Nama" /></div></td>
                        <td><input className="dt-input" form={f} name="role" defaultValue={s.role} aria-label="Jabatan" /></td>
                        <td><input className="dt-input num" form={f} name="position" type="number" defaultValue={s.position} aria-label="Urutan" /></td>
                        <td>{actions(s, f)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <ul className="dt-list">
              {rows.map((s) => {
                const f = `m${s.id}`;
                return (
                  <li key={s.id}>
                    <div className="dt-name">
                      {avatar(s)}
                      <div className="dt-fields">
                        <input className="dt-input strong" form={f} name="name" defaultValue={s.name} required aria-label="Nama" />
                        <input className="dt-input" form={f} name="role" defaultValue={s.role} aria-label="Jabatan" placeholder="Jabatan / mapel" />
                      </div>
                      <label className="dt-order">No.<input className="dt-input num" form={f} name="position" type="number" defaultValue={s.position} aria-label="Urutan" /></label>
                    </div>
                    {actions(s, f)}
                  </li>
                );
              })}
            </ul>
          </>
        )}
        <div className="dt-foot"><span>{rows.length} orang{search ? ` cocok dengan “${search}”` : ''}</span><span className="dt-hint">Ubah langsung di baris, lalu tekan Simpan</span></div>
      </div>
    </>
  );
}

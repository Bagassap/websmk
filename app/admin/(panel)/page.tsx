import type { Metadata } from 'next';
import Link from 'next/link';
import type { CSSProperties, ReactNode } from 'react';
import {
  Activity, ChevronRight, Eye, FilePen, FileText, Flame, History, Image, ImagePlus, Newspaper, SquarePen,
  TrendingDown, TrendingUp, Users, type LucideIcon,
} from 'lucide-react';
import { AreaChart, RadialGauge } from '@/components/admin/Charts';
import CountUp from '@/components/admin/CountUp';
import { STATUS_NAME, fmt, num, type Status } from '@/lib/admin';
import { requireUser } from '@/lib/auth';
import { all, one } from '@/lib/db';

export const metadata: Metadata = { title: 'Dashboard' };

// Alur dashboard mengikuti LMS PPLG (sapaan, statistik, grafik, akses cepat, kartu bagian),
// dengan warna sekolah.

type Stats = { posts: number; pages: number; media: number; staff: number; drafts: number; trash: number; gallery: number; views: number };
type Recent = { id: number; title: string; status: Status; type: 'post' | 'page'; updated_at: string };
type Popular = { id: number; title: string; views: number; published_at: string };
type LogRow = { kind: 'content' | 'media'; title: string; status: Status | null; type: string | null; at: string };

const TZ = 'Asia/Jakarta';
const timeFmt = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: TZ });
const dayFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', timeZone: TZ });

function greeting(hour: number) {
  if (hour < 5) return ['🌙', 'Selamat Malam'];
  if (hour < 11) return ['☀️', 'Selamat Pagi'];
  if (hour < 15) return ['🌤️', 'Selamat Siang'];
  if (hour < 18) return ['🌅', 'Selamat Sore'];
  return ['🌙', 'Selamat Malam'];
}

function StatCard({ icon: Icon, label, value, sub, delay }: { icon: LucideIcon; label: string; value: number; sub: string; delay: number }) {
  return (
    <div className="stat" style={{ '--d': `${delay}ms` } as CSSProperties}>
      <span className="stat-ico"><Icon size={26} strokeWidth={1.8} /></span>
      <div className="stat-body">
        <strong><CountUp value={value} /></strong>
        <p>{label}</p>
        <small>{sub}</small>
      </div>
    </div>
  );
}

function Card({ title, icon: Icon, action, children, className = '' }: { title: string; icon: LucideIcon; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      <div className="card-head">
        <span className="card-title"><span className="card-ico"><Icon size={14} /></span>{title}</span>
        {action}
      </div>
      <div className="card-body">{children}</div>
    </section>
  );
}

const ViewAll = ({ href }: { href: string }) => <Link className="view-all" href={href}>Lihat Semua <ChevronRight size={13} /></Link>;

export default async function DashboardPage() {
  const user = await requireUser();
  const [stats, recent, published, popular, log] = await Promise.all([
    one<Stats>(`SELECT
      (SELECT count(*) FROM contents WHERE type='post' AND status='publish') AS posts,
      (SELECT count(*) FROM contents WHERE type='page' AND status='publish') AS pages,
      (SELECT count(*) FROM media) AS media,
      (SELECT count(*) FROM staff) AS staff,
      (SELECT count(*) FROM contents WHERE status='draft') AS drafts,
      (SELECT count(*) FROM contents WHERE status='trash') AS trash,
      (SELECT count(*) FROM media WHERE in_gallery) AS gallery,
      (SELECT COALESCE(sum(views), 0) FROM contents WHERE type='post' AND status='publish') AS views`),
    all<Recent>(`SELECT id, title, status, type, updated_at FROM contents ORDER BY updated_at DESC LIMIT 5`),
    all<{ published_at: string }>(`SELECT published_at FROM contents WHERE type='post' AND status='publish' AND published_at >= $1`,
      [new Date(Date.now() - 220 * 86400000)]),
    all<Popular>(`SELECT id, title, views, published_at FROM contents WHERE type='post' AND status='publish' ORDER BY views DESC, published_at DESC LIMIT 5`),
    all<LogRow>(`SELECT * FROM (SELECT 'content' AS kind, title, status, type, updated_at AS at FROM contents ORDER BY updated_at DESC LIMIT 8)
      UNION ALL
      SELECT * FROM (SELECT 'media' AS kind, title, NULL AS status, NULL AS type, created_at AS at FROM media ORDER BY created_at DESC LIMIT 8)
      ORDER BY at DESC LIMIT 8`),
  ]);
  const s = stats!;

  const now = new Date();
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: TZ }).format(now));
  const [emoji, hello] = greeting(hour);
  const today = new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeZone: TZ }).format(now);
  const name = user.name || 'Admin';

  // Berita per bulan (WIB) selama 7 bulan terakhir.
  const monthKey = (d: Date) => new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', timeZone: TZ }).format(d).slice(0, 7);
  const [y, mo] = monthKey(now).split('-').map(Number);
  const months = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(Date.UTC(y, mo - 1 - (6 - i), 1));
    return { key: monthKey(d), label: new Intl.DateTimeFormat('id-ID', { month: 'short', timeZone: 'UTC' }).format(d), value: 0 };
  });
  for (const p of published) {
    const m = months.find((x) => x.key === monthKey(new Date(p.published_at)));
    if (m) m.value += 1;
  }
  const thisMonth = months.at(-1)!.value;
  const lastMonth = months.at(-2)!.value;
  const growth = lastMonth ? ((thisMonth - lastMonth) / lastMonth) * 100 : thisMonth ? 100 : 0;
  const schoolYear = mo >= 7 ? `${y}/${y + 1}` : `${y - 1}/${y}`;

  const quick: { href: string; label: string; value: string; icon: LucideIcon; tone: string }[] = [
    { href: '/admin/berita/baru', label: 'Tulis Berita', value: `${num(s.drafts)} draf`, icon: SquarePen, tone: 'green' },
    { href: '/admin/media', label: 'Unggah Foto', value: `${num(s.gallery)} galeri`, icon: ImagePlus, tone: 'blue' },
    { href: '/admin/guru', label: 'Guru & Staff', value: `${num(s.staff)} orang`, icon: Users, tone: 'lime' },
    { href: '/admin/halaman', label: 'Halaman', value: `${num(s.pages)} halaman`, icon: FileText, tone: 'deep' },
  ];

  return (
    <div className="dash">
      <section className="hero-card">
        <span className="hero-emoji" aria-hidden="true">{emoji}</span>
        <div>
          <h1>{hello}, <span>{name}!</span> <em className="role-badge">Admin</em></h1>
          <p>{today}</p>
        </div>
      </section>

      <div className="stats">
        <StatCard icon={Newspaper} label="Berita Tayang" value={s.posts} sub="Tampil di website" delay={50} />
        <StatCard icon={FileText} label="Halaman" value={s.pages} sub="Profil, jurusan, fasilitas" delay={100} />
        <StatCard icon={Image} label="File Media" value={s.media} sub={`${num(s.gallery)} tampil di galeri`} delay={150} />
        <StatCard icon={Users} label="Guru & Staff" value={s.staff} sub="Data tenaga pendidik" delay={200} />
        <StatCard icon={Eye} label="Total Dibaca" value={s.views} sub="Dari semua berita" delay={250} />
      </div>

      <div className="grid-12">
        <section className="card pad span-4">
          <h2 className="card-h2">Statistik Konten</h2>
          <RadialGauge
            centerLabel="Berita tayang"
            items={[
              { label: 'Berita', value: s.posts, color: '#03AA12' },
              { label: 'Halaman', value: s.pages, color: '#22546D' },
              { label: 'Draf', value: s.drafts, color: '#F59E0B' },
              { label: 'Sampah', value: s.trash, color: '#E5484D' },
            ]}
          />
        </section>
        <section className="card pad span-8 chart-box">
          <div className="chart-top">
            <div>
              <h2 className="card-h2">Overview Berita</h2>
              <p className="muted-sm">{num(months.reduce((a, m) => a + m.value, 0))} berita dalam 7 bulan terakhir</p>
            </div>
            <span className={`growth${growth < 0 ? ' down' : ''}`} title="Dibanding bulan lalu">
              {growth < 0 ? <TrendingDown size={14} /> : <TrendingUp size={14} />}{growth >= 0 ? '+' : ''}{growth.toFixed(1)}%
            </span>
          </div>
          <AreaChart points={months.map((m) => ({ label: m.label, value: m.value }))} />
        </section>
      </div>

      <div className="quick">
        {quick.map((q, i) => (
          <Link key={q.href} href={q.href} className={`qcard ${q.tone}`} style={{ '--d': `${300 + i * 70}ms` } as CSSProperties}>
            <div className="qcard-top">
              <div><small>Akses Cepat</small><b>{q.label}</b></div>
              <span className="qcard-ico"><q.icon size={17} /></span>
            </div>
            <strong>{q.value}</strong>
            <div className="qcard-foot">
              <div><small>Tahun Ajaran</small><span>{schoolYear}</span></div>
              <div><small>Pengelola</small><span>Admin SMK</span></div>
            </div>
          </Link>
        ))}
      </div>

      <div className="grid-12">
        <Card title="Berita Terpopuler" icon={Flame} action={<ViewAll href="/admin/berita" />} className="span-7">
          {popular.length ? (
            <ol className="rank-list">
              {popular.map((p, i) => (
                <li key={p.id}>
                  <Link href={`/admin/berita/${p.id}`}>
                    <span className={`rank r${i + 1}`}>{i + 1}</span>
                    <span className="rank-body"><b>{p.title}</b><small>{dayFmt.format(new Date(p.published_at))}</small></span>
                    <span className="rank-views"><Eye size={13} />{num(p.views)}</span>
                  </Link>
                </li>
              ))}
            </ol>
          ) : <p className="empty">Belum ada berita.</p>}
        </Card>
        <Card title="Terakhir Diperbarui" icon={History} action={<ViewAll href="/admin/berita" />} className="span-5">
          <ul className="row-list">
            {recent.map((r) => (
              <li key={r.id}>
                <Link href={`/admin/${r.type === 'post' ? 'berita' : 'halaman'}/${r.id}`}>
                  <span className={`row-ico ${r.status}`}>{r.status === 'draft' ? <FilePen size={15} /> : r.type === 'post' ? <Newspaper size={15} /> : <FileText size={15} />}</span>
                  <span className="row-body"><b>{r.title}</b><small>{r.type === 'post' ? 'Berita' : 'Halaman'} · {fmt(r.updated_at)}</small></span>
                  <span className={`tag ${r.status}`}>{STATUS_NAME[r.status] || r.status}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Log Aktivitas" icon={Activity}>
        {log.length ? (
          <ul className="timeline">
            {log.map((e, i) => (
              <li key={i}>
                <span className={`tl-dot ${e.kind}`} />
                <span className="tl-text">
                  {e.kind === 'media'
                    ? <>Foto diunggah: <b>{e.title || 'tanpa judul'}</b></>
                    : <>{e.type === 'post' ? 'Berita' : 'Halaman'} {e.status === 'publish' ? 'diperbarui' : `disimpan sebagai ${STATUS_NAME[e.status || ''] || e.status}`}: <b>{e.title}</b></>}
                </span>
                <time>{dayFmt.format(new Date(e.at))}, {timeFmt.format(new Date(e.at))}</time>
              </li>
            ))}
          </ul>
        ) : <p className="empty">Belum ada aktivitas.</p>}
      </Card>
    </div>
  );
}

import type { Metadata } from 'next';
import { ArrowRight, BrainCircuit, ClipboardPen, Clock, IdCard, MessageCircle, Phone, type LucideIcon } from 'lucide-react';
import PageHero from '@/components/PageHero';
import { getSite } from '@/lib/data';
import { waLink } from '@/lib/format';
import { SPMB_STEPS } from '@/lib/school';

export const metadata: Metadata = {
  title: 'SPMB — Pendaftaran Siswa Baru',
  description: 'Sistem Penerimaan Murid Baru SMK Ma\'arif NU 01 Limpung: pendaftaran, tes kemampuan dasar (TKD), dan pengisian biodata.',
  alternates: { canonical: '/spmb' },
};

const ICONS: Record<string, LucideIcon> = { ClipboardPen, BrainCircuit, IdCard };

/** Gerbang SPMB: pengunjung masuk lewat smklimpung.id, lalu diarahkan ke web SPMB sesuai tahapnya. */
export default async function SpmbPage() {
  const site = await getSite();
  const now = new Date();
  const y = now.getFullYear() + (now.getMonth() >= 6 ? 1 : 0);
  return (
    <>
      <PageHero title={`SPMB ${y}/${y + 1}`} eyebrow="Penerimaan Murid Baru" crumbs={[{ label: 'SPMB' }]}>
        <p className="spmb-lead" data-reveal="up" style={{ '--d': '220ms' }}>
          Ikuti tiga tahap berikut secara berurutan. Setiap tombol membuka web SPMB resmi {site.site_name}.
        </p>
      </PageHero>

      <section className="section"><div className="wrap">
        <ol className="spmb-steps" data-stagger="up">
          {SPMB_STEPS.map((s, i) => {
            const Icon = ICONS[s.icon];
            return (
              <li key={s.href} className="spmb-step">
                <span className="spmb-no" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <span className="spmb-ico"><Icon size={28} aria-hidden="true" /></span>
                <p className="spmb-tahap">Tahap {i + 1}</p>
                <h2>{s.title}</h2>
                <p>{s.text}</p>
                <a className={`btn ${i === 0 ? 'btn-lime' : 'btn-green'}`} href={s.href} target="_blank" rel="noopener">
                  {s.cta} <ArrowRight size={17} aria-hidden="true" />
                </a>
              </li>
            );
          })}
        </ol>

        <div className="spmb-help" data-reveal="up">
          <div>
            <h2>Butuh bantuan pendaftaran?</h2>
            <ul>
              <li><Clock size={18} aria-hidden="true" />{site.hours}</li>
              <li><Phone size={18} aria-hidden="true" />{site.whatsapp}</li>
            </ul>
          </div>
          <a className="btn btn-green" href={waLink(site.whatsapp)} target="_blank" rel="noopener noreferrer"><MessageCircle size={17} aria-hidden="true" />Chat Admin SPMB</a>
        </div>
      </div></section>
    </>
  );
}

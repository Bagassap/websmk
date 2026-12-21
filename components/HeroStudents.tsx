import Image from 'next/image';
import { hasFoto } from '@/lib/foto';

const STUDENTS = [
  { file: 'siswi-hero.webp', className: 'student-a', alt: 'Siswi SMK Ma\'arif NU 01 Limpung berseragam putih abu-abu', width: 838, height: 930 },
  { file: 'siswa-hero.webp', className: 'student-b', alt: 'Siswa SMK Ma\'arif NU 01 Limpung membawa buku dan tas', width: 807, height: 1022 },
];

export default function HeroStudents() {
  const available = STUDENTS.filter((s) => hasFoto(s.file));
  if (!available.length) return null;
  return (
    <div className="hero-students">
      <span className="students-glow" aria-hidden="true" />
      {available.map((s) => (
        <div className={`student ${s.className}`} key={s.file}>
          <Image src={`/foto/${s.file}`} alt={s.alt} width={s.width} height={s.height} sizes="(max-width:1120px) 45vw, 340px" priority />
        </div>
      ))}
    </div>
  );
}

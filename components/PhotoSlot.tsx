import { GraduationCap } from 'lucide-react';
import { findFoto } from '@/lib/foto';
import SchoolImage from './SchoolImage';


// Foto siswa dibaca dari public/foto. Selama belum ada, tampil latar bergradasi.
// `fallback` dipakai selama belum ada file khusus bernama `name` di folder foto.
type Props = { name: string; alt?: string; sizes?: string; priority?: boolean; className?: string; fallback?: string };

export default function PhotoSlot({ name, alt = '', sizes = '100vw', priority = false, className = '', fallback }: Props) {
  const file = findFoto(name);
  const src = file ? `/foto/${file}` : fallback;
  return (
    <div className={`photo ${className}`}>
      {src
        ? <SchoolImage src={src} alt={alt} sizes={sizes} priority={priority} />
        : <span className="photo-empty" aria-hidden="true"><GraduationCap size={54} strokeWidth={1.2} /></span>}
    </div>
  );
}

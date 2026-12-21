import Image from 'next/image';

// Gambar sudah dikompres saat diunggah, jadi ditampilkan apa adanya (images.unoptimized).
type Props = { src?: string | null; alt?: string; sizes?: string; priority?: boolean };

export default function SchoolImage({ src, alt = '', sizes = '100vw', priority = false }: Props) {
  if (!src) return null;
  return <Image src={src.startsWith('/') ? encodeURI(decodeURI(src)) : src} alt={alt} fill sizes={sizes} priority={priority} />;
}

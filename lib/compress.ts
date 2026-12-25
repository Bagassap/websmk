// Kompres gambar di browser admin sebelum diunggah, karena Cloudflare Workers tidak bisa menjalankan sharp.
// - Foto dikecilkan sampai sisi terpanjang 1920 px lalu disimpan sebagai WebP (atau JPEG
//   jika browser tidak bisa membuat WebP, misalnya Safari lama).
// - Dibuat juga gambar pratinjau share 1200x630 JPEG untuk WhatsApp dan Facebook.
// - GIF dikirim apa adanya agar animasinya tidak hilang.

const MAX_SIDE = 1920;
const QUALITY = 0.8;
const OG_W = 1200;
const OG_H = 630;

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Gambar gagal diproses.'))), type, quality));
}

function canvasOf(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('Browser tidak mendukung pengolahan gambar.');
  return [c, ctx] as const;
}

async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('File bukan gambar yang bisa dibaca. Pakai JPG, PNG, WebP, atau GIF.');
  }
}

type Options = { maxSide?: number; og?: boolean };

/**
 * Mengisi FormData dengan `file` (hasil kompresi), `og` (pratinjau share), dan `name` (nama asli).
 * `maxSide` membatasi sisi terpanjang; `og: false` melewatkan gambar share (misalnya foto guru).
 */
export async function compressImage(file: File, fd = new FormData(), { maxSide = MAX_SIDE, og: withOg = true }: Options = {}): Promise<FormData> {
  const img = await decode(file);
  try {
    fd.set('name', file.name);
    if (file.type === 'image/gif') {
      fd.set('file', file, file.name);
    } else {
      const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
      const [c, ctx] = canvasOf(Math.round(img.width * scale), Math.round(img.height * scale));
      ctx.imageSmoothingQuality = 'high';
      // Latar putih agar bagian transparan PNG tidak menjadi hitam jika jatuh ke JPEG.
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      let blob = await toBlob(c, 'image/webp', QUALITY);
      if (blob.type !== 'image/webp') blob = await toBlob(c, 'image/jpeg', QUALITY);
      const ext = blob.type === 'image/webp' ? 'webp' : 'jpg';
      fd.set('file', blob, `${file.name.replace(/\.[^.]+$/, '')}.${ext}`);
    }

    if (!withOg) return fd;
    // Pratinjau share: dipotong di tengah agar pas 1200x630.
    const ratio = Math.max(OG_W / img.width, OG_H / img.height);
    const w = img.width * ratio;
    const h = img.height * ratio;
    const [og, octx] = canvasOf(OG_W, OG_H);
    octx.imageSmoothingQuality = 'high';
    octx.fillStyle = '#fff';
    octx.fillRect(0, 0, OG_W, OG_H);
    octx.drawImage(img, (OG_W - w) / 2, (OG_H - h) / 2, w, h);
    fd.set('og', await toBlob(og, 'image/jpeg', 0.78), 'og.jpg');
    return fd;
  } finally {
    img.close();
  }
}

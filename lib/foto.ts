import { FOTO_FILES } from './foto.generated';

// Foto sekolah ada di public/foto dan tampil di alamat /foto/<nama file>.
const available = new Set(FOTO_FILES);

export const hasFoto = (file: string) => available.has(file);

/** Mencari foto bernama `name` dengan ekstensi .webp, .jpg, .jpeg, atau .png. */
export const findFoto = (name: string) => ['webp', 'jpg', 'jpeg', 'png'].map((e) => `${name}.${e}`).find(hasFoto);

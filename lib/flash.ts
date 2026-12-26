// Pesan singkat yang ditampilkan setelah aksi admin, dikirim lewat ?pesan=kode.
export const FLASH: Record<string, { text: string; error?: boolean }> = {
  tersimpan: { text: 'Perubahan tersimpan.' },
  'judul-kosong': { text: 'Judul wajib diisi.', error: true },
  sampah: { text: 'Dipindahkan ke Sampah. Data masih bisa dipulihkan.' },
  password: { text: 'Password berhasil diganti.' },
  unggah: { text: 'Gambar diunggah dan dikompres ke WebP.' },
  'media-simpan': { text: 'Media tersimpan.' },
  'galeri-ubah': { text: 'Tampilan di galeri diperbarui.' },
  'media-hapus': { text: 'Media dihapus.' },
  'media-bersih': { text: 'Semua media yang tidak terpakai sudah dihapus.' },
  'media-bersih-kosong': { text: 'Tidak ada media yang perlu dibersihkan.' },
  'media-dipakai': { text: 'Foto masih dipakai di website, jadi tidak dihapus.', error: true },
  'gambar-kosong': { text: 'Pilih file gambar.', error: true },
  'gambar-besar': { text: 'Ukuran gambar setelah dikompres maksimal 8 MB. GIF yang terlalu besar tidak bisa diunggah.', error: true },
  'gambar-format': { text: 'Format harus JPG, PNG, WEBP, atau GIF.', error: true },
  'kategori-tambah': { text: 'Kategori ditambahkan.' },
  'kategori-simpan': { text: 'Kategori tersimpan.' },
  'kategori-hapus': { text: 'Kategori dihapus. Beritanya tetap ada.' },
  'kategori-nama': { text: 'Nama kategori wajib diisi.', error: true },
  'kategori-duplikat': { text: 'Alamat (slug) kategori sudah dipakai kategori lain.', error: true },
  'kategori-terakhir': { text: 'Minimal harus ada satu kategori.', error: true },
  'guru-simpan': { text: 'Data guru tersimpan.' },
  'guru-hapus': { text: 'Data guru dihapus.' },
  'guru-nama': { text: 'Nama wajib diisi.', error: true },
  'guru-duplikat': { text: 'Nama dan jabatan yang sama sudah ada.', error: true },
  pengaturan: { text: 'Pengaturan tersimpan.' },
};

export const UPLOAD_ERRORS = {
  'gambar-kosong': FLASH['gambar-kosong'].text,
  'gambar-besar': FLASH['gambar-besar'].text,
  'gambar-format': FLASH['gambar-format'].text,
} as const;
export type UploadError = keyof typeof UPLOAD_ERRORS;

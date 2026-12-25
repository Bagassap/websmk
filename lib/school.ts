export const FOUNDED = 2003;
export const VIDEO_ID = 'VFZLOky6AkA';

export const SOCIALS: { key: 'facebook' | 'instagram' | 'youtube' | 'x'; label: string; url: string }[] = [
  { key: 'facebook', label: 'Facebook', url: 'https://www.facebook.com/smklimpung' },
  { key: 'instagram', label: 'Instagram', url: 'https://www.instagram.com/smk_maarifnu01_limpung/' },
  { key: 'youtube', label: 'YouTube', url: 'https://youtube.com/@smkmaarifnu01limpung' },
  { key: 'x', label: 'X', url: 'https://x.com/sekolahkeren_' },
];

export const PROGRAMS = [
  { slug: 'akuntansi', code: 'AKL', icon: 'Calculator', name: 'Akuntansi dan Keuangan Lembaga', text: 'Keterampilan mengelola keuangan, pencatatan transaksi, pajak, dan layanan perbankan.', tracks: 'Akuntansi · Layanan Perbankan' },
  { slug: 'pemasaran', code: 'PM', icon: 'Megaphone', name: 'Pemasaran', text: 'Prinsip ekonomi serta keterampilan menjual produk dan layanan jasa marketing.', tracks: 'Bisnis · Digital Marketing' },
  { slug: 'teknik-otomotif', code: 'TO', icon: 'Wrench', name: 'Teknik Otomotif', text: 'Perawatan dan pengembangan mesin sepeda motor melalui praktik di bengkel.', tracks: 'Teknik Sepeda Motor' },
  { slug: 'pplg', code: 'PPLG', icon: 'CodeXml', name: 'Pengembangan Perangkat Lunak dan GIM', text: 'Program keahlian yang berkonsentrasi pada bidang informatika, aplikasi, dan gim.', tracks: 'Perangkat Lunak · GIM' },
];

export const FEATURES = [
  { icon: 'Trophy', title: 'Beasiswa Prestasi', text: 'Apresiasi bagi peserta didik berprestasi akademik dan nonakademik.', href: '/berita?q=beasiswa' },
  { icon: 'Users', title: 'Guru Berpengalaman', text: 'Tenaga pendidik dan kependidikan yang mendampingi setiap siswa.', href: '/guru-dan-staff' },
  { icon: 'Building2', title: 'Fasilitas Lengkap', text: 'Ruang praktik, Nusa Sport Center, musholla, dan pondok pesantren.', href: '/fasilitas' },
  { icon: 'Handshake', title: 'Mitra Industri', text: 'Dipercaya oleh berbagai industri dan organisasi kelas nasional.', href: '/tentang-kami' },
];

export const FACILITIES = [
  { slug: 'nusa-sport-center', title: 'Nusa Sport Center', text: 'Sarana olahraga modern untuk siswa yang aktif dan sehat.' },
  { slug: 'laboratorium-akl', title: 'Ruang Praktik AKL', text: 'Dirancang dengan standar industri untuk praktik siswa AKL.' },
  { slug: 'business-center', title: 'Business Center', text: 'Tempat siswa mempraktikkan bisnis di lingkungan nyata.' },
  { slug: 'laboratorium-to', title: 'Ruang Praktik Otomotif', text: 'Menyerupai bengkel profesional dengan peralatan praktik.' },
  { slug: 'laboratorium-pplg', title: 'Ruang Praktik PPLG', text: 'Laboratorium untuk belajar membangun perangkat lunak.' },
  { slug: 'asrama', title: 'Pondok Al-Hasani', text: 'Membentuk generasi mandiri, disiplin, dan berakhlak mulia.' },
];

// Foto terbaru dari sekolah, menggantikan foto bawaan WordPress.
export const FACILITY_PHOTOS: Record<string, string> = {
  asrama: '/foto/fasilitas-alhasani.webp',
  'laboratorium-akl': '/foto/fasilitas-akl.webp',
  'business-center': '/foto/fasilitas-business-center.webp',
  'laboratorium-to': '/foto/fasilitas-otomotif.webp',
  'laboratorium-pplg': '/foto/fasilitas-pplg.webp',
};

export const MISSIONS = [
  'Membentuk peserta didik untuk rajin dalam beribadah',
  'Membentuk peserta didik berkompetensi di bidangnya',
  'Membentuk peserta didik berprestasi di bidang nonakademik',
  'Membentuk peserta didik berjiwa jujur, disiplin, dan bertanggung jawab',
];
export const VISION = 'Menghasilkan sumber daya manusia yang bertakwa, profesional, berdaya saing global, dan berakhlakul karimah.';

export const TESTIMONIALS = [
  { name: 'H. Yaqut Cholil Qoumas', role: 'Menteri Agama Kabinet Indonesia Maju', text: "Dari SMK Ma'arif NU 01 Limpung, mari kibarkan semangat membangun peradaban untuk Indonesia Maju." },
  { name: 'Dr. H. Wihaji, S.Ag., M.Pd', role: 'Menteri Kependudukan Kabinet Merah Putih', text: "SMK Ma'arif NU 01 Limpung mempunyai anak didik luar biasa dan diberikan keterampilan-keterampilan yang cukup sehingga sekarang alumninya menyebar ke mana-mana." },
  { name: 'Septiana Tahani, S.Sos', role: 'Alumni & Influencer', text: 'Sekolah ini tidak hanya memberikan saya pengetahuan akademik, tetapi juga membantu saya mengembangkan karakter, percaya diri, dan kemampuan sosial yang sangat berguna dalam menghadapi dunia nyata.' },
];

// Logo mitra industri disimpan di public/mitra (ikut repo, bukan di R2).
export const PARTNERS = [
  ['BNI', 'bni'], ['BRI', 'bri'], ['Google', 'google'], ['Honda', 'honda'], ['PT Astra Honda Motor', 'ahm'],
  ['Alfamart', 'alfamart'], ['Ramayana', 'ramayana'], ['Dinustek', 'dinustek'], ['Grand Batang City', 'grand-batang-city'],
  ['LPK Mitsu Gakuen', 'lpk-mitsu-gakuen'],
].map(([name, file]) => ({ name, src: `/mitra/${file}.webp` }));

// Alur SPMB: pengunjung membuka smklimpung.id/spmb dulu, lalu masuk ke web SPMB (SIMO) sesuai tahapnya.
export const SPMB_HOST = 'https://simo.smklimpung.id';
/** Admin SPMB yang bisa dihubungi lewat WhatsApp. */
export const SPMB_ADMINS = [
  { name: 'Munir', phone: '0823-2891-8255' },
  { name: 'Wahyu', phone: '0851-7432-8495' },
] as const;

export const SPMB_STEPS = [
  { icon: 'ClipboardPen', title: 'Pendaftaran', text: 'Isi formulir pendaftaran calon peserta didik baru dan pilih program keahlian.', href: `${SPMB_HOST}/pendaftaran`, cta: 'Daftar Sekarang' },
  { icon: 'BrainCircuit', title: 'Tes Kemampuan Dasar (TKD)', text: 'Kerjakan tes kemampuan dasar secara online setelah pendaftaran diterima.', href: `${SPMB_HOST}/tkd`, cta: 'Mulai TKD' },
  { icon: 'IdCard', title: 'Biodata', text: 'Lengkapi biodata siswa, data orang tua, dan berkas pendukung.', href: `${SPMB_HOST}/biodata`, cta: 'Isi Biodata' },
] as const;

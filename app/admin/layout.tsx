import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import DialogHost from '@/components/admin/Dialog';
import LiveRefresh from '@/components/LiveRefresh';
import { getUser } from '@/lib/auth';
import { getSite } from '@/lib/data';
import { hasGate } from '@/lib/gate';
import './admin.css';

// Judul "| Admin" hanya untuk perangkat yang boleh masuk; selain itu tidak ada tanda halaman admin.
export async function generateMetadata(): Promise<Metadata> {
  const robots = { index: false, follow: false };
  // Tanpa akses: judul selalu sama dengan halaman 404 website biasa. Template tanpa %s sengaja dipakai
  // agar judul halaman admin (Masuk, Dashboard, ...) yang dikirim belakangan tidak ikut terbaca.
  if (!(await hasGate()) && !(await getUser())) {
    const t = `Halaman tidak ditemukan | ${(await getSite()).site_name}`;
    return { title: { template: t, default: t }, robots };
  }
  return { title: { default: 'Admin', template: '%s | Admin' }, robots };
}

// Tanpa cookie gerbang (dari link rahasia) dan tanpa sesi login, semua halaman admin tampil sebagai 404.
export default async function AdminLayout({ children }: { children: ReactNode }) {
  if (!(await hasGate()) && !(await getUser())) notFound();
  return <>{children}<DialogHost /><LiveRefresh /></>;
}

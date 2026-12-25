import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import DialogHost from '@/components/admin/Dialog';
import './admin.css';

export const metadata: Metadata = {
  title: { default: 'Admin', template: '%s | Admin' },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <>{children}<DialogHost /></>;
}

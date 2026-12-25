import { Suspense, type ReactNode } from 'react';
import DialogHost from '@/components/admin/Dialog';
import Flash from '@/components/admin/Flash';
import Sidebar from '@/components/admin/Sidebar';
import Topbar from '@/components/admin/Topbar';
import { requireUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

// Kerangka panel admin mengikuti alur LMS PPLG: sidebar rail dan topbar.
// Di HP memakai pola web biasa: tombol ☰ membuka menu geser.
export default async function PanelLayout({ children }: { children: ReactNode }) {
  const user = await requireUser({ allowMustChange: true });
  const name = user.name || 'Admin';
  return (
    <div className="shell">
      <Suspense><Sidebar name={name} /></Suspense>
      <div className="shell-body">
        <Topbar name={name} />
        <main className="main">
          <Suspense><Flash /></Suspense>
          {children}
        </main>
      </div>
      <DialogHost />
    </div>
  );
}

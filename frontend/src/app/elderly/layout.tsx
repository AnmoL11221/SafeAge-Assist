'use client';

import { Sidebar } from '@/components/shared/Sidebar';
import { mockElderlyUser } from '@/lib/mock-data';

export default function ElderlyLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar role="elderly" userName={mockElderlyUser.fullName} />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}

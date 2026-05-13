'use client';

import { Sidebar } from '@/components/shared/Sidebar';
import { mockCurrentUser } from '@/lib/mock-data';

export default function CaregiverLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar role="caregiver" userName={mockCurrentUser.name} />
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}

import React from 'react';
import { Navbar } from '@/components/layout/Navbar';
import { Sidebar } from '@/components/layout/Sidebar';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { MobileNav } from '@/components/layout/MobileNav';
import { TourGuide } from '@/components/onboarding/TourGuide';
import { requireAuth } from '@/lib/session';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAuth();

  return (
    <div className="min-h-screen flex flex-col bg-background pb-14 md:pb-0">
      <Navbar />
      <div className="flex-1 flex w-full">
        <Sidebar />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          <Breadcrumbs />
          {children}
        </main>
      </div>
      <MobileNav />
      <TourGuide />
    </div>
  );
}

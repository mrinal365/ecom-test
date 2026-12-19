import React from 'react';
import { Sidebar } from '@/components/shell/Sidebar';
import { Topbar } from '@/components/shell/Topbar';

/** Renders only after the client-side admin check; see (token)/layout.tsx. */
export const instant = false;

export default function MainLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen w-full bg-canvas text-ink antialiased font-sans">
      <Sidebar />
      <div className="lg:pl-72 flex flex-col min-h-screen">
        <Topbar />
        {/* Fills the space beside the sidebar with equal padding on both sides; only very large monitors center it. */}
        <main className="flex-1 w-full max-w-[1840px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">{children}</main>
      </div>
    </div>
  );
}

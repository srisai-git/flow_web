import { useState, type ReactNode } from 'react';
import { MobileBottomBar } from './MobileBottomBar';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';

export function AppShellLayout({ children }: { children: ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-bg text-text">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar onOpenMenu={() => setMobileMenuOpen(true)} />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 pb-24 sm:px-6 md:pb-8 lg:px-8">
          <div className="ff-animate-in">{children}</div>
        </main>
      </div>

      <MobileBottomBar />
    </div>
  );
}

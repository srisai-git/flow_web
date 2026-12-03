import type { ReactNode } from 'react';

export function BaseLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-dark-bg text-dark-text antialiased">
      <main className="mx-auto flex min-h-screen max-w-4xl flex-col justify-center px-6 py-12">
        {children}
      </main>
    </div>
  );
}

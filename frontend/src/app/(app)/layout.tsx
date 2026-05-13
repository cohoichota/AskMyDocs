'use client';

import { useAuthStore } from '@/store/authStore';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Sidebar } from '@/components/layout/Sidebar';

export default function AppLayout({ children }) {
  const { isAuthenticated, hasHydrated } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    // Only redirect after the store has finished reading from localStorage
    if (hasHydrated && !isAuthenticated) {
      router.push('/login');
    }
  }, [hasHydrated, isAuthenticated, router]);

  // Show nothing while rehydrating to avoid a flash of the login redirect
  if (!hasHydrated) return null;
  if (!isAuthenticated) return null;

  return (
    <div className="flex h-screen bg-background overflow-hidden relative">
      <div className="absolute inset-0 bg-[url('/noise.png')] opacity-20 pointer-events-none mix-blend-overlay"></div>
      
      {/* Sidebar - fixed width */}
      <div className="w-72 flex-shrink-0 z-10 glass border-r border-white/10 h-full flex flex-col">
        <Sidebar />
      </div>

      {/* Main Content */}
      <div className="flex-1 z-10 flex flex-col h-full relative">
        {/* Glow effects for ambiance */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[128px] pointer-events-none" />
        {children}
      </div>
    </div>
  );
}

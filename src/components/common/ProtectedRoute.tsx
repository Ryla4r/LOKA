'use client';

import React, { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireAdmin = false,
}) => {
  const { user, isAdmin, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      const nextParam = pathname ? `?from=${encodeURIComponent(pathname)}` : '';
      router.replace(`/login${nextParam}`);
    } else if (requireAdmin && !isAdmin) {
      router.replace('/');
    }
  }, [loading, user, isAdmin, requireAdmin, router, pathname]);

  if (loading || !user || (requireAdmin && !isAdmin)) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center p-6">
        <div className="w-10 h-10 border-3 border-[#3D5238] border-t-transparent rounded-full animate-spin mb-4" />
        <p className="text-xs font-heading font-medium text-stone-500 tracking-wide">
          Memeriksa sesi LOKA...
        </p>
      </div>
    );
  }

  return <>{children}</>;
};

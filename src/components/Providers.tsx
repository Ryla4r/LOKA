'use client';

import React from 'react';
import { AuthProvider } from '../context/AuthContext';
import { FavoritesProvider } from '../context/FavoritesContext';
import { Navbar } from './layout/Navbar';
import { Footer } from './layout/Footer';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <FavoritesProvider>
        <div className="min-h-screen flex flex-col bg-[#FEFCF3] text-stone-800 antialiased">
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </div>
      </FavoritesProvider>
    </AuthProvider>
  );
}

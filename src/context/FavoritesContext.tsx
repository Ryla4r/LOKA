'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from './AuthContext';

interface FavoritesContextType {
  favorites: string[];
  isFavorite: (placeId: string) => boolean;
  toggleFavorite: (placeId: string) => Promise<boolean>;
  loading: boolean;
}

const FavoritesContext = createContext<FavoritesContextType | undefined>(undefined);
const GUEST_KEYS = ['loka_guest_favorites', 'jakita_guest_favorites'];

function readGuestFavorites(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    for (const key of GUEST_KEYS) {
      const raw = localStorage.getItem(key);
      if (raw) {
        const value: unknown = JSON.parse(raw);
        if (Array.isArray(value)) return [...new Set(value.filter((v): v is string => typeof v === 'string'))];
      }
    }
  } catch (error) {
    console.warn('Could not read guest favorites:', error);
  }
  return [];
}

function writeGuestFavorites(ids: string[]) {
  try {
    localStorage.setItem('loka_guest_favorites', JSON.stringify(ids));
    localStorage.removeItem('jakita_guest_favorites');
  } catch (error) {
    console.warn('Could not save guest favorites:', error);
  }
}

export const FavoritesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    if (!user || !isSupabaseConfigured) {
      setFavorites(readGuestFavorites());
      setLoading(false);
      return;
    }

    setLoading(true);

    // Muat favorit akun, lalu pindahkan favorit tamu (localStorage) ke akun.
    const loadAndMigrate = async () => {
      try {
        const { data, error } = await supabase
          .from('favorites')
          .select('place_id')
          .eq('user_id', user.id);

        if (error) throw error;

        const ids = new Set<string>(
          (data ?? [])
            .map((row) => row.place_id)
            .filter((id): id is string => typeof id === 'string' && id.trim() !== '')
        );

        const guestIds = readGuestFavorites().filter((id) => !ids.has(id));

        if (guestIds.length > 0) {
          const { error: migrateError } = await supabase
            .from('favorites')
            .upsert(
              guestIds.map((placeId) => ({ user_id: user.id, place_id: placeId })),
              { onConflict: 'user_id,place_id', ignoreDuplicates: true }
            );

          if (migrateError) throw migrateError;

          guestIds.forEach((id) => ids.add(id));
        }

        // Hapus data tamu hanya setelah berhasil dipindah.
        GUEST_KEYS.forEach((key) => localStorage.removeItem(key));

        if (!cancelled) setFavorites([...ids]);
      } catch (error) {
        console.error('Error loading/migrating favorites:', error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadAndMigrate();

    return () => {
      cancelled = true;
    };
  }, [user]);

  const isFavorite = (placeId: string) => favorites.includes(placeId);

  const toggleFavorite = async (placeId: string): Promise<boolean> => {
    if (!placeId || !placeId.trim()) return false;
    const currentlyFavorite = favorites.includes(placeId);

    // Tamu: simpan di perangkat.
    if (!user) {
      const next = currentlyFavorite ? favorites.filter((id) => id !== placeId) : [...favorites, placeId];
      setFavorites(next);
      writeGuestFavorites(next);
      return !currentlyFavorite;
    }

    if (currentlyFavorite) {
      setFavorites((prev) => prev.filter((id) => id !== placeId));

      const { error } = await supabase
        .from('favorites')
        .delete()
        .eq('user_id', user.id)
        .eq('place_id', placeId);

      if (error) {
        console.error('Error deleting favorite:', error);
        setFavorites((prev) => (prev.includes(placeId) ? prev : [...prev, placeId]));
        return true;
      }

      return false;
    }

    setFavorites((prev) => (prev.includes(placeId) ? prev : [...prev, placeId]));

    const { error } = await supabase
      .from('favorites')
      .upsert(
        { user_id: user.id, place_id: placeId },
        { onConflict: 'user_id,place_id', ignoreDuplicates: true }
      );

    if (error) {
      console.error('Error saving favorite:', error);
      setFavorites((prev) => prev.filter((id) => id !== placeId));
      return false;
    }

    return true;
  };

  return (
    <FavoritesContext.Provider value={{ favorites, isFavorite, toggleFavorite, loading }}>
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (!context) throw new Error('useFavorites must be used within a FavoritesProvider');
  return context;
};
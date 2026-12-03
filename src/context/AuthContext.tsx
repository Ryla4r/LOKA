'use client';

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { UserProfile } from '../types';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  loading: boolean;

  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, pass: string) => Promise<void>;
  signUpWithEmail: (
    email: string,
    pass: string,
    name: string
  ) => Promise<void>;

  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;

  uploadProfilePhoto: (file: File) => Promise<string>;
  updateDisplayName: (name: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{
  children: React.ReactNode;
}> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const toProfile = (row: any): UserProfile => ({
    uid: row.uid,
    email: row.email || '',
    displayName: row.display_name || 'Warga LOKA',
    photoURL: row.photo_url || '',
    role: row.role === 'admin' ? 'admin' : 'user',
    createdAt: row.created_at || new Date().toISOString(),
  });

  /**
   * Membaca profile dari tabel public.users.
   *
   * Baris profile dibuat OTOMATIS oleh trigger database saat akun dibuat,
   * termasuk penentuan role admin. Browser tidak boleh membuat profile
   * atau mengubah role sendiri (itu celah keamanan).
   */
  const fetchOrCreateProfile = async (
    supabaseUser: User
  ): Promise<UserProfile> => {
    for (let attempt = 0; attempt < 4; attempt++) {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('uid', supabaseUser.id)
        .maybeSingle();

      if (error) {
        console.error('Failed to load profile:', error);
        throw error;
      }

      if (data) {
        return toProfile(data);
      }

      // Beri waktu singkat untuk trigger database.
      await new Promise((resolve) => setTimeout(resolve, 400));
    }

    // Fallback jika baris belum dibuat oleh trigger
    const fallbackName =
      supabaseUser.user_metadata?.full_name ||
      supabaseUser.user_metadata?.name ||
      supabaseUser.email?.split('@')[0] ||
      'Warga LOKA';
    const fallbackPhoto = supabaseUser.user_metadata?.avatar_url || '';

    const { data: inserted } = await supabase
      .from('users')
      .upsert(
        {
          uid: supabaseUser.id,
          email: supabaseUser.email || '',
          display_name: fallbackName,
          photo_url: fallbackPhoto,
          role: 'user',
        },
        { onConflict: 'uid' }
      )
      .select('*')
      .maybeSingle();

    if (inserted) {
      return toProfile(inserted);
    }

    return {
      uid: supabaseUser.id,
      email: supabaseUser.email || '',
      displayName: fallbackName,
      photoURL: fallbackPhoto,
      role: 'user',
      createdAt: supabaseUser.created_at || new Date().toISOString(),
    };
  };

  /**
   * Mengecek session Supabase saat aplikasi pertama dibuka.
   */
  useEffect(() => {
    let mounted = true;

    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    const initializeAuth = async () => {
      try {
        const {
          data: { session },
          error,
        } = await supabase.auth.getSession();

        if (error) {
          console.error('Failed to get Supabase session:', error);

          if (mounted) {
            setUser(null);
            setProfile(null);
          }

          return;
        }

        if (!mounted) return;

        if (session?.user) {
          setUser(session.user);

          try {
            const prof = await fetchOrCreateProfile(session.user);

            if (mounted) {
              setProfile(prof);
            }
          } catch (profileError) {
            console.error(
              'Failed to initialize user profile:',
              profileError
            );

            if (mounted) {
              setProfile(null);
            }
          }
        } else {
          setUser(null);
          setProfile(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initializeAuth();

    /**
     * Supabase akan memanggil callback ini ketika:
     * - login
     * - logout
     * - refresh session
     * - OAuth selesai
     */
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;

      const currentUser = session?.user || null;

      setUser(currentUser);

      if (!currentUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      try {
        const prof = await fetchOrCreateProfile(currentUser);

        if (mounted) {
          setProfile(prof);
        }
      } catch (error) {
        console.error(
          'Failed to load profile after auth change:',
          error
        );

        if (mounted) {
          setProfile(null);
        }
      }

      if (mounted) {
        setLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  /**
   * Login Google melalui Supabase OAuth.
   */
  const signInWithGoogle = async (): Promise<void> => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: window.location.origin,
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });

    if (error) {
      console.error('Google Sign-in failed:', error);
      throw error;
    }
  };

  /**
   * Login Email + Password.
   */
  const signInWithEmail = async (
    email: string,
    pass: string
  ): Promise<void> => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password: pass,
    });

    if (error) {
      console.error('Email sign-in failed:', error);
      throw error;
    }

    if (data.user) {
      setUser(data.user);

      const prof = await fetchOrCreateProfile(data.user);
      setProfile(prof);
    }
  };

  /**
   * Register Email + Password.
   */
  const signUpWithEmail = async (
    email: string,
    pass: string,
    name: string
  ): Promise<void> => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password: pass,
      options: {
        data: {
          full_name: name,
          name,
        },
      },
    });

    if (error) {
      console.error('Email sign-up failed:', error);
      throw error;
    }

    /**
     * Jika email confirmation dimatikan,
     * user langsung tersedia.
     */
    if (data.user) {
      setUser(data.user);

      if (data.session) {
        const prof = await fetchOrCreateProfile(data.user);
        setProfile(prof);
      }
    }
  };

  /**
   * Logout.
   */
  const logout = async (): Promise<void> => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error('Logout failed:', error);
      throw error;
    }

    setUser(null);
    setProfile(null);
  };

  /**
   * Ambil ulang profile dari database.
   */
  const refreshProfile = async (): Promise<void> => {
    if (!user) return;

    try {
      const prof = await fetchOrCreateProfile(user);
      setProfile(prof);
    } catch (error) {
      console.error('Failed to refresh profile:', error);
      throw error;
    }
  };

  /**
   * Upload foto langsung dari:
   * - Galeri HP
   * - File Explorer laptop/PC
   *
   * Tidak perlu memasukkan link.
   */
  const uploadProfilePhoto = async (
    file: File
  ): Promise<string> => {
    if (!user) {
      throw new Error('Kamu harus login terlebih dahulu.');
    }

    if (!file.type.startsWith('image/')) {
      throw new Error('File harus berupa gambar.');
    }

    const maxSize = 5 * 1024 * 1024;

    if (file.size > maxSize) {
      throw new Error('Ukuran foto maksimal 5 MB.');
    }

    const extension =
      file.name.split('.').pop()?.toLowerCase() || 'jpg';

    const filePath = `${user.id}/profile.${extension}`;

    /**
     * Upload ke bucket "avatars".
     */
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
        contentType: file.type,
      });

    if (uploadError) {
      console.error('Profile photo upload failed:', uploadError);
      throw uploadError;
    }

    /**
     * Ambil URL public.
     */
    const {
      data: { publicUrl: basePublicUrl },
    } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath);

    /* Nama file sama dipakai ulang, jadi tambahkan ?v= supaya browser memuat foto terbaru. */
    const publicUrl = `${basePublicUrl}?v=${Date.now()}`;

    /**
     * Simpan URL ke tabel users.
     */
    const { error: updateError } = await supabase
      .from('users')
      .update({
        photo_url: publicUrl,
      })
      .eq('uid', user.id);

    if (updateError) {
      console.error(
        'Failed to save profile photo URL:',
        updateError
      );
      throw updateError;
    }

    /**
     * Update metadata user juga.
     */
    await supabase.auth.updateUser({
      data: {
        avatar_url: publicUrl,
      },
    });

    setProfile((current) =>
      current
        ? {
            ...current,
            photoURL: publicUrl,
          }
        : current
    );

    return publicUrl;
  };

  /**
   * Ganti nama profile.
   */
  const updateDisplayName = async (
    name: string
  ): Promise<void> => {
    if (!user) {
      throw new Error('Kamu harus login terlebih dahulu.');
    }

    const cleanName = name.trim();

    if (!cleanName) {
      throw new Error('Nama tidak boleh kosong.');
    }

    const { error: authError } =
      await supabase.auth.updateUser({
        data: {
          full_name: cleanName,
          name: cleanName,
        },
      });

    if (authError) {
      console.error(
        'Failed to update auth name:',
        authError
      );
      throw authError;
    }

    const { error: dbError } = await supabase
      .from('users')
      .update({
        display_name: cleanName,
      })
      .eq('uid', user.id);

    if (dbError) {
      console.error(
        'Failed to update profile name:',
        dbError
      );
      throw dbError;
    }

    setProfile((current) =>
      current
        ? {
            ...current,
            displayName: cleanName,
          }
        : current
    );
  };

  const isAdmin = profile?.role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        isAdmin,
        loading,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        logout,
        refreshProfile,
        uploadProfilePhoto,
        updateDisplayName,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within an AuthProvider'
    );
  }

  return context;
};
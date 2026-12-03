import { createClient } from '@supabase/supabase-js';

/* =========================================================
   SUPABASE CLIENT

   Isi di file .env (lokal) DAN di Environment Variables hosting:
     VITE_SUPABASE_URL=https://xxxx.supabase.co
     VITE_SUPABASE_ANON_KEY=eyJ...   (anon / public key)

   Jangan pernah memakai service_role key di frontend.
========================================================= */

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as
  | string
  | undefined;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Supabase belum dikonfigurasi: isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY (di .env dan di Environment Variables hosting), lalu build ulang.'
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

/* =========================================================
   LOGIN GOOGLE

   Supabase memakai redirect (bukan popup seperti Firebase).
   Browser pindah ke Google, lalu kembali ke redirectTo.
========================================================= */

export async function signInWithGoogle(): Promise<void> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
      queryParams: { prompt: 'select_account' },
    },
  });

  if (error) {
    throw error;
  }
}

/* =========================================================
   ERROR DATABASE
   Nama lama (handleFirestoreError, OperationType, testFirestoreConnection)
   tetap tersedia supaya file lain tidak perlu diubah sekaligus.
========================================================= */

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface DbErrorInfo {
  error: string;
  code?: string;
  operationType: OperationType;
  path: string | null;
}

export function handleDbError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const err = error as { message?: string; code?: string } | null;

  const info: DbErrorInfo = {
    error: err?.message ?? String(error),
    code: err?.code,
    operationType,
    path,
  };

  console.warn('Database Operation Error: ', JSON.stringify(info));
  throw new Error(JSON.stringify(info));
}

/** Alias lama. */
export const handleFirestoreError = handleDbError;

export async function testDbConnection(): Promise<boolean> {
  try {
    const { error } = await supabase.from('places').select('id').limit(1);

    /* Error dari server (mis. RLS) tetap berarti koneksi hidup. */
    return !error || Boolean(error.code);
  } catch {
    return false;
  }
}

/** Alias lama. */
export const testFirestoreConnection = testDbConnection;
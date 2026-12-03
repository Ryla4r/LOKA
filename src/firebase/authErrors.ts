/* =========================================================
   ERROR LOGIN (SUPABASE AUTH)
   Nama fungsi sama seperti versi Firebase.
========================================================= */

type AuthLikeError = {
  code?: string;
  error_code?: string;
  error?: string;
  message?: string;
  status?: number;
  name?: string;
};

/* Saat user menekan "Batal" di layar Google, Supabase kembali dengan access_denied. */
export const AUTH_CANCELLATION_CODES = new Set([
  'access_denied',
  'user_cancelled',
]);

function getCode(error: unknown): string {
  if (!error || typeof error !== 'object') return '';

  const err = error as AuthLikeError;

  return err.code || err.error_code || err.error || '';
}

export function isAuthCancelledError(error: unknown): boolean {
  const code = getCode(error);

  return Boolean(code && AUTH_CANCELLATION_CODES.has(code));
}

/*
 * Login Google memakai redirect. Kalau gagal, Supabase mengembalikan
 * user ke situs dengan ?error=...&error_code=...&error_description=...
 * Panggil ini sekali saat aplikasi dimuat (mis. di AuthContext).
 * URL dibersihkan setelah dibaca.
 */
export function readOAuthErrorFromUrl(): AuthLikeError | null {
  if (typeof window === 'undefined') return null;

  const params = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ''));

  const error = params.get('error') || hash.get('error');

  if (!error) return null;

  const result: AuthLikeError = {
    error,
    code: params.get('error_code') || hash.get('error_code') || error,
    message:
      params.get('error_description') ||
      hash.get('error_description') ||
      undefined,
  };

  window.history.replaceState(
    null,
    '',
    window.location.pathname
  );

  return result;
}

export function getGoogleAuthErrorMessage(error: unknown): string | null {
  if (isAuthCancelledError(error)) {
    return null;
  }

  const err = (error ?? {}) as AuthLikeError;
  const code = getCode(error);
  const message = (err.message || '').toLowerCase();

  /* Masalah alamat redirect adalah penyebab paling umum setelah hosting. */
  if (message.includes('redirect')) {
    return 'Alamat situs ini belum diizinkan di Supabase. Buka Supabase → Authentication → URL Configuration, lalu isi Site URL dan Redirect URLs dengan alamat hosting kamu.';
  }

  switch (code) {
    case 'provider_disabled':
    case 'oauth_provider_not_supported':
      return 'Login dengan Google belum diaktifkan di Supabase (Authentication → Providers → Google).';
    case 'bad_oauth_callback':
    case 'bad_oauth_state':
    case 'flow_state_not_found':
    case 'flow_state_expired':
      return 'Sesi masuk dengan Google kedaluwarsa atau tidak valid. Silakan coba masuk lagi.';
    case 'email_exists':
    case 'user_already_exists':
    case 'identity_already_exists':
      return 'Email ini sudah terdaftar. Silakan masuk dengan metode yang pernah kamu pakai.';
    case 'invalid_credentials':
      return 'Email atau kata sandi salah.';
    case 'email_not_confirmed':
      return 'Email kamu belum diverifikasi. Cek kotak masuk untuk tautan verifikasi.';
    case 'signup_disabled':
      return 'Pendaftaran akun baru sedang dinonaktifkan.';
    case 'user_banned':
      return 'Akun pengguna ini telah dinonaktifkan.';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit':
      return 'Terlalu banyak percobaan. Tunggu beberapa saat sebelum mencoba lagi.';
    default:
      if (
        err.name === 'AuthRetryableFetchError' ||
        message.includes('failed to fetch') ||
        message.includes('network')
      ) {
        return 'Gagal terhubung ke server autentikasi. Periksa koneksi internet kamu.';
      }

      if (message.includes('supabase belum dikonfigurasi')) {
        return err.message || null;
      }

      return code
        ? `Gagal masuk dengan Google (${code}). Silakan coba lagi.`
        : 'Gagal masuk dengan Google. Silakan periksa koneksi dan konfigurasi Supabase kamu.';
  }
}
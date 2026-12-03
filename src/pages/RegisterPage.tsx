import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getGoogleAuthErrorMessage, isAuthCancelledError } from '../firebase/authErrors';
import { Mail, Lock, User as UserIcon, UserPlus, AlertCircle, CheckCircle2 } from 'lucide-react';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { signUpWithEmail, signInWithGoogle, user, loading: authLoading } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Return target after successful registration (default to home or original destination)
  const fromState = (location.state as any)?.from;
  const from =
    typeof fromState === 'string'
      ? fromState
      : fromState?.pathname
      ? `${fromState.pathname}${fromState.search || ''}${fromState.hash || ''}`
      : '/';

  useEffect(() => {
    if (user && !authLoading && fromState) {
      navigate(from, { replace: true });
    }
  }, [user, authLoading, fromState, navigate, from]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }

    setError('');
    setLoading(true);
    try {
      await signUpWithEmail(email, password, name);
      navigate(from, { replace: true });
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/email-already-in-use') {
        setError('Email ini sudah terdaftar. Silakan login.');
      } else if (err.code === 'auth/invalid-email') {
        setError('Format email tidak valid.');
      } else if (err.code === 'auth/network-request-failed') {
        setError('Gagal terhubung ke server. Periksa koneksi internet kamu.');
      } else {
        setError('Gagal mendaftar. Pastikan format email sudah benar.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    try {
      await signInWithGoogle();
      navigate(from, { replace: true });
    } catch (err: unknown) {
      if (isAuthCancelledError(err)) {
        // User intentionally cancelled Google account selection; return safely without error
        setError('');
        return;
      }
      const message = getGoogleAuthErrorMessage(err);
      if (message) {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="bg-white rounded-3xl p-8 border border-stone-200/80 shadow-md space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[#F9DFDF] mx-auto flex items-center justify-center text-[#3D5238] font-bold text-xl shadow-xs">
            L
          </div>
          <h1 className="text-2xl font-bold text-stone-900">
            Daftar Akun LOKA
          </h1>
          <p className="text-xs text-stone-500">
            Mulai petualangan menjelajah tempat menarik & hidden gem di Jakarta.
          </p>
        </div>

        {!authLoading && user && !loading && (
          <div className="p-3.5 rounded-2xl bg-[#EBF1EA] text-[#3D5238] text-xs border border-[#3D5238]/20 space-y-2">
            <div className="flex items-start gap-2 font-semibold">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              <span>
                Kamu sedang masuk sebagai <span className="font-bold">{user.email || user.displayName}</span>. Kamu bisa melanjutkan sesi ini atau memilih akun Google lain di bawah.
              </span>
            </div>
            <div className="flex items-center gap-3 pl-6">
              <Link to={from} className="font-bold underline hover:text-[#2F402B]">
                Lanjutkan ke Beranda
              </Link>
              <Link to="/profile" className="font-bold underline hover:text-[#2F402B]">
                Buka Profil
              </Link>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3.5 rounded-2xl bg-red-50 text-red-700 text-xs font-semibold flex items-center gap-2 border border-red-200">
            <AlertCircle size={16} className="shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Google Sign In Button */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full py-3 px-4 rounded-2xl border border-stone-200 hover:bg-stone-50 font-bold text-xs text-stone-700 flex items-center justify-center gap-2.5 transition-colors shadow-2xs"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Daftar Cepat dengan Google</span>
        </button>

        <div className="relative flex items-center justify-center">
          <div className="border-t border-stone-200 w-full" />
          <span className="bg-white px-3 text-[11px] font-semibold text-stone-400 uppercase">
            Atau dengan formulir
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-700">Nama Lengkap</label>
            <div className="relative">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: Rifdah Warga Jakarta"
                className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#4E6548]/30"
              />
              <UserIcon size={16} className="absolute left-3.5 top-3 text-stone-400" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-700">Email</label>
            <div className="relative">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#4E6548]/30"
              />
              <Mail size={16} className="absolute left-3.5 top-3 text-stone-400" />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-stone-700">Kata Sandi (Min. 6 Karakter)</label>
            <div className="relative">
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-[#FEFCF3] border border-stone-200 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#4E6548]/30"
              />
              <Lock size={16} className="absolute left-3.5 top-3 text-stone-400" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-2xl bg-[#3D5238] hover:bg-[#32432E] text-white font-semibold text-xs shadow-xs transition-colors flex items-center justify-center gap-2"
          >
            <UserPlus size={15} />
            {loading ? 'Membuat Akun...' : 'Daftar Sekarang'}
          </button>
        </form>

        <div className="text-center pt-2">
          <p className="text-xs text-stone-500">
            Sudah punya akun?{' '}
            <Link
              to="/login"
              state={location.state}
              className="font-semibold text-[#3D5238] hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

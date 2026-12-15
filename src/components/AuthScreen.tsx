import React, { useState } from 'react';
import { ArrowRight, Loader2, LogIn, UserPlus } from 'lucide-react';
import { TopBar } from './LayoutShell';
import type { UserAccount } from '../types/kontenly';
import { authRepository } from '../services/repository';

interface AuthScreenProps {
  onAuthenticated: (user: UserAccount) => void;
}

export function AuthScreen({ onAuthenticated }: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (mode === 'register' && name.trim().length < 2) {
      setError('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (!emailPattern.test(trimmedEmail)) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    if (password.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }
    if (mode === 'register' && password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak sama.');
      return;
    }

    setLoading(true);
    try {
      const user =
        mode === 'register'
          ? await authRepository.register({
              name: name.trim(),
              email: trimmedEmail,
              password,
            })
          : await authRepository.login({
              email: trimmedEmail,
              password,
            });
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh bg-white flex flex-col">
      <TopBar />

      <main className="flex-1 px-5 py-6 flex flex-col justify-between">
        <div>
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[13px] font-semibold text-[#171E19]">
                Smart Planning, Better Posting
              </p>
              <h1 className="text-[26px] font-extrabold text-[#0F0F0F] tracking-tight leading-tight mt-0.5">
                Plan it, Post it, Track it.
              </h1>
            </div>
            <div className="w-12 h-12 rounded-[14px] border-2 border-[#0F0F0F] bg-[#FFE17C] flex items-center justify-center shrink-0">
              {mode === 'login' ? (
                <LogIn className="w-5 h-5 text-[#0F0F0F]" />
              ) : (
                <UserPlus className="w-5 h-5 text-[#0F0F0F]" />
              )}
            </div>
          </div>

          <div className="mt-4 bg-[#E9EEEC] kontenly-card px-4 py-3 text-[13px] font-medium text-[#171E19] flex items-center justify-between gap-2">
            <span>Rencanakan</span>
            <ArrowRight className="w-4 h-4 shrink-0 text-[#0F0F0F]" />
            <span>Publikasikan</span>
            <ArrowRight className="w-4 h-4 shrink-0 text-[#0F0F0F]" />
            <span>Evaluasi</span>
          </div>

          <div className="grid grid-cols-2 gap-2 mt-5">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2.5 px-3 rounded-[12px] border-2 border-[#0F0F0F] text-[13px] font-extrabold transition-colors ${
                mode === 'login' ? 'bg-[#FFE17C] text-[#0F0F0F]' : 'bg-white text-[#0F0F0F]'
              }`}
            >
              Masuk
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2.5 px-3 rounded-[12px] border-2 border-[#0F0F0F] text-[13px] font-extrabold transition-colors ${
                mode === 'register' ? 'bg-[#FFE17C] text-[#0F0F0F]' : 'bg-white text-[#0F0F0F]'
              }`}
            >
              Daftar Akun
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 kontenly-card bg-white p-4 space-y-3.5">
            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
                >
                  Nama
                </label>
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contoh: Tim Konten Nusantara"
                  className="kontenly-input"
                  autoComplete="name"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
              >
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="kontenly-input"
                autoComplete="email"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
              >
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="kontenly-input"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </div>

            {mode === 'register' && (
              <div>
                <label
                  htmlFor="auth-confirm-password"
                  className="block text-[13px] font-bold text-[#0F0F0F] mb-1.5"
                >
                  Konfirmasi Password
                </label>
                <input
                  id="auth-confirm-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password"
                  className="kontenly-input"
                  autoComplete="new-password"
                />
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="rounded-[12px] border-2 border-[#0F0F0F] bg-[#FEE2E2] px-3.5 py-2.5 text-[13px] font-bold text-[#991B1B]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 text-[15px] font-extrabold kontenly-btn-primary flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login' ? 'Masuk ke Kontenly' : 'Daftar & Mulai'}
            </button>
          </form>
        </div>

        <div className="mt-6 bg-[#FFF0BD] kontenly-card px-4 py-3 text-[12px] font-medium text-[#171E19]">
          Data tersimpan aman per akun di perangkat ini dan siap disambungkan ke cloud kapan saja.
        </div>
      </main>
    </div>
  );
}

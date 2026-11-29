import React, { useState } from 'react';
import {
  User,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  Shield,
  Crown,
  Globe,
  HelpCircle,
  Loader2,
} from 'lucide-react';
import type { Language, MasterAccount } from '../types';
import { authenticateMaster } from '../utils/apiConfig';
import { t } from '../i18n/masterStrings';

interface MasterLoginPageProps {
  lang: Language;
  onToggleLang: () => void;
  onLoginSuccess: (master: MasterAccount, token: string) => void;
}

export const MasterLoginPage: React.FC<MasterLoginPageProps> = ({
  lang,
  onToggleLang,
  onLoginSuccess,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<{ km: string; en: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const trimmed = username.trim();
    if (!trimmed || !password) {
      setErrorMsg({
        km: 'សូមបញ្ចូលឈ្មោះអ្នកប្រើប្រាស់ និងពាក្យសម្ងាត់!',
        en: 'Please enter both username and password!',
      });
      return;
    }

    setIsLoading(true);
    const result = await authenticateMaster(trimmed, password);
    setIsLoading(false);

    if (!result.ok || !result.master || !result.token) {
      setErrorMsg({
        km: result.errorKm,
        en: result.errorEn,
      });
      return;
    }

    onLoginSuccess(result.master, result.token);
  };

  return (
    <div className="min-h-screen w-full bg-[#09071a] text-white flex flex-col justify-between relative overflow-x-hidden">
      <div
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background:
            'radial-gradient(circle at 50% 20%, rgba(124, 58, 237, 0.28) 0%, rgba(46, 16, 101, 0.35) 45%, rgba(9, 7, 26, 0.98) 100%)',
        }}
      />

      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 p-0.5 shadow-lg shadow-amber-500/20">
            <img
              src="/assets/aistudio/f8a5d8e0_4k.jpg"
              alt="Lottery12KH"
              className="w-full h-full object-cover rounded-[10px]"
            />
          </div>
          <div>
            <div className="text-sm font-black tracking-wide text-amber-300 font-['Cinzel',serif]">
              LOTTERY12KH
            </div>
            <div className="text-[10px] text-purple-300/80 uppercase tracking-widest">
              masterlotto12.win
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleLang}
          data-testid="login-lang-toggle"
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#1a153b]/90 hover:bg-[#251e52] border border-purple-500/35 text-purple-100 text-xs font-semibold transition-all cursor-pointer"
        >
          <Globe className="w-3.5 h-3.5 text-amber-400" />
          <span>{lang === 'km' ? 'ភាសាខ្មែរ / EN' : 'English / ខ្មែរ'}</span>
        </button>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md rounded-3xl bg-[#140f33]/95 border border-purple-500/35 shadow-2xl shadow-purple-950/70 p-6 sm:p-8 backdrop-blur-md">
          <div className="flex flex-col items-center text-center mb-6">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-purple-700 p-0.5 shadow-xl shadow-amber-500/20 mb-3 flex items-center justify-center">
              <div className="w-full h-full rounded-[14px] bg-[#140f33] flex items-center justify-center overflow-hidden">
                <img
                  src="/assets/aistudio/f8a5d8e0_4k.jpg"
                  alt="Lottery12KH Logo"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-[11px] font-bold tracking-wider uppercase mb-2">
              <Crown className="w-3 h-3" />
              <span>MASTER MANAGEMENT</span>
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-white">
              {t(lang, 'ចូលប្រព័ន្ធគ្រប់គ្រង Master', 'Master Portal Sign In')}
            </h1>
            <p className="text-xs text-purple-200/75 mt-1">
              {t(
                lang,
                'សម្រាប់គណនី Master 1 និង Master 2 ដែលបានអនុញ្ញាតប៉ុណ្ណោះ',
                'Authorized Master 1 & Master 2 accounts only'
              )}
            </p>
          </div>

          {errorMsg && (
            <div
              data-testid="login-error-box"
              className="mb-5 rounded-xl p-3.5 border text-xs flex items-start gap-2.5 bg-rose-500/15 border-rose-400/40 text-rose-200"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">{lang === 'km' ? errorMsg.km : errorMsg.en}</div>
                <div className="text-[11px] opacity-80 mt-0.5">
                  {lang === 'km' ? errorMsg.en : errorMsg.km}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="master-username"
                className="block text-xs font-bold text-purple-200 mb-1.5"
              >
                {t(lang, 'ឈ្មោះអ្នកប្រើប្រាស់ (Username)', 'Username')}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-purple-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="master-username"
                  data-testid="master-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={t(lang, 'បញ្ចូលឈ្មោះគណនី Master...', 'Enter Master username...')}
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#1c1545] border border-purple-500/35 text-sm text-white placeholder:text-purple-300/40 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="master-password"
                className="block text-xs font-bold text-purple-200 mb-1.5"
              >
                {t(lang, 'ពាក្យសម្ងាត់ (Password)', 'Password')}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-purple-300/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="master-password"
                  data-testid="master-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t(lang, 'បញ្ចូលពាក្យសម្ងាត់...', 'Enter password...')}
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#1c1545] border border-purple-500/35 text-sm text-white placeholder:text-purple-300/40 focus:outline-none focus:border-amber-400"
                />
                <button
                  type="button"
                  data-testid="toggle-password-visibility"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-300/75 hover:text-amber-300 cursor-pointer p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              data-testid="master-login-submit"
              disabled={isLoading}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 disabled:opacity-60 text-[#120b2e] font-black text-sm shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{t(lang, 'កំពុងផ្ទៀងផ្ទាត់...', 'Authenticating...')}</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>{t(lang, 'ចូលប្រព័ន្ធ (Login)', 'Login to Master Portal')}</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-purple-500/20 text-xs text-purple-200/80 space-y-2">
            <div className="flex items-start gap-2">
              <Shield className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <span>
                {t(
                  lang,
                  'គ្មានការចុះឈ្មោះជាសាធារណៈទេ។ តួនាទី (Master 1 / Master 2) ត្រូវបានកំណត់ដោយម៉ាស៊ីនមេប៉ុណ្ណោះ។',
                  'No public registration. Account role (Master 1 / Master 2) is assigned exclusively by the backend.'
                )}
              </span>
            </div>
            <div className="flex items-start gap-2 text-purple-300/80">
              <HelpCircle className="w-4 h-4 text-purple-300 shrink-0 mt-0.5" />
              <span>
                {t(
                  lang,
                  'ត្រូវការគណនី ឬប្តូរពាក្យសម្ងាត់? សូមទាក់ទងអ្នកគ្រប់គ្រងម្ចាស់ប្រព័ន្ធ (adminlotto12.win)។',
                  'Need account provisioning or password reset? Contact Owner Administrator (adminlotto12.win).'
                )}
              </span>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 text-center py-4 px-4 text-[11px] text-purple-300/60">
        © {new Date().getFullYear()} Lottery12KH Master Management • Protected Portal
      </footer>
    </div>
  );
};

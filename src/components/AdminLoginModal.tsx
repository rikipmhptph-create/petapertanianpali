import React, { useState } from 'react';
import { ShieldCheck, Lock, User, AlertCircle, CheckCircle2, X, KeyRound, Building2 } from 'lucide-react';

export interface AdminUser {
  email: string;
  name: string;
  role: string;
  nip?: string;
  department?: string;
}

interface AdminLoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginSuccess: (user: AdminUser) => void;
}

// Pre-registered official admin accounts
export const REGISTERED_ADMINS: (AdminUser & { password: string })[] = [
  {
    email: 'admin@pali.go.id',
    password: 'pali2026',
    name: 'Drs. H. Ahmad Fauzi, M.Si',
    role: 'Administrator Utama GIS',
    nip: '19780512 200212 1 003',
    department: 'Dinas Pertanian Kab. PALI'
  },
  {
    email: 'gis.pali@pali.go.id',
    password: 'gis123',
    name: 'Rian Hidayat, S.Kom',
    role: 'Operator Pemetaan Spatial',
    nip: '19920814 201801 1 001',
    department: 'Bidang Sarana & Prasarana GIS'
  },
  {
    email: 'dinas.pertanian@pali.go.id',
    password: 'cetaksawah2026',
    name: 'Ir. Budi Santoso',
    role: 'Kabid Prasarana & Cetak Sawah',
    nip: '19810325 200604 1 002',
    department: 'Dinas Pertanian Kab. Penukal Abab Lematang Ilir'
  }
];

export const AdminLoginModal: React.FC<AdminLoginModalProps> = ({
  isOpen,
  onClose,
  onLoginSuccess
}) => {
  const [email, setEmail] = useState<string>('admin@pali.go.id');
  const [password, setPassword] = useState<string>('pali2026');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    setTimeout(() => {
      const found = REGISTERED_ADMINS.find(
        (acc) => acc.email.toLowerCase() === email.trim().toLowerCase() && acc.password === password
      );

      if (found) {
        setLoading(false);
        onLoginSuccess({
          email: found.email,
          name: found.name,
          role: found.role,
          nip: found.nip,
          department: found.department
        });
      } else {
        setLoading(false);
        setErrorMsg('Email atau Password tidak terdaftar sebagai Akun Administrator resmi.');
      }
    }, 400);
  };

  const handleSelectQuickAccount = (acc: typeof REGISTERED_ADMINS[0]) => {
    setEmail(acc.email);
    setPassword(acc.password);
    setErrorMsg(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-md w-full p-6 shadow-2xl text-slate-100 relative overflow-hidden">
        {/* Top Header */}
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-amber-500/20 border border-amber-500/30 text-amber-400 rounded-xl">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-white">Login Admin Terdaftar</h3>
              <p className="text-xs text-slate-400">Autentikasi Hak Akses Edit &amp; Kelola Data Spatial</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Select Preset Registered Users */}
        <div className="mb-5 bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-2">
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-amber-400" />
            <span>Pilih Akun Admin Terdaftar (Demo Quick-Login):</span>
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {REGISTERED_ADMINS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => handleSelectQuickAccount(acc)}
                className={`text-left p-2 rounded-lg border text-xs transition-all cursor-pointer flex items-center justify-between ${
                  email === acc.email
                    ? 'bg-amber-950/40 border-amber-600/80 text-amber-200 font-semibold'
                    : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
                }`}
              >
                <div>
                  <p className="font-medium">{acc.name}</p>
                  <p className="text-[10px] text-slate-400 font-mono">{acc.email} • {acc.role}</p>
                </div>
                <KeyRound className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              </button>
            ))}
          </div>
        </div>

        {/* Form Login */}
        <form onSubmit={handleLogin} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Email Akun Terdaftar
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="misal: admin@pali.go.id"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Password / Kata Sandi
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan kata sandi..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-500 transition-colors font-mono"
              />
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-amber-950/50 flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <span>Memverifikasi...</span>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Masuk Administrator</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

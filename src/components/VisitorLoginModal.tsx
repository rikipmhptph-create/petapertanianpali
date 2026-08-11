import React, { useState } from 'react';
import { UserCheck, Mail, Phone, Briefcase, User, Sparkles, AlertCircle, ShieldCheck, CheckCircle2, Lock, FileSpreadsheet } from 'lucide-react';
import { VisitorUser, OCCUPATION_OPTIONS } from '../types/visitor';
import { setActiveVisitor, getVisitorLogs } from '../utils/visitorStorage';
import { getCachedAccessToken, syncVisitorsToGoogleDriveSheet } from '../utils/googleSheets';

interface VisitorLoginModalProps {
  isOpen: boolean;
  onSuccess: (visitor: VisitorUser) => void;
  onOpenAdminLogin: () => void;
}

export const VisitorLoginModal: React.FC<VisitorLoginModalProps> = ({
  isOpen,
  onSuccess,
  onOpenAdminLogin
}) => {
  const [name, setName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [occupation, setOccupation] = useState<string>(OCCUPATION_OPTIONS[0]);
  const [phone, setPhone] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validation
    if (!name.trim()) {
      setErrorMsg('Nama lengkap wajib diisi.');
      return;
    }

    if (!email.trim() || !email.includes('@') || !email.includes('.')) {
      setErrorMsg('Email aktif tidak valid. Pastikan format email benar (contoh: nama@domain.com).');
      return;
    }

    if (!occupation) {
      setErrorMsg('Pilih pekerjaan dari daftar dropdown.');
      return;
    }

    if (!phone.trim() || phone.trim().length < 8) {
      setErrorMsg('Nomor Handphone / WhatsApp wajib diisi minimal 8 digit.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Save visitor locally in system database
      const visitor = setActiveVisitor({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        occupation,
        phone: phone.trim()
      });

      setIsSubmitting(false);
      onSuccess(visitor);
    } catch (err: any) {
      setIsSubmitting(false);
      setErrorMsg(err.message || 'Gagal menyimpan data pengunjung.');
    }
  };


  // Preset demo visitor option for rapid testing
  const handleAutofillDemo = () => {
    setName('Budi Pratama, S.P.');
    setEmail('budi.pratama@gmail.com');
    setOccupation('Penyuluh Pertanian / PPL');
    setPhone('081234567890');
    setErrorMsg(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-lg w-full p-6 sm:p-7 shadow-2xl text-slate-100 relative overflow-hidden">
        {/* Subtle Decorative Background Accent */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-48 h-48 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Top Header */}
        <div className="flex items-start gap-3.5 pb-4 mb-5 border-b border-slate-800">
          <div className="p-3 bg-gradient-to-tr from-emerald-600 to-teal-500 text-white rounded-xl shadow-lg shadow-emerald-950/50 shrink-0">
            <UserCheck className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-extrabold text-lg text-white tracking-tight">
                Akses Pengunjung Laman WebGIS
              </h3>
              <span className="bg-emerald-950 border border-emerald-700 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span>Pengunjung Laman</span>
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1.5 leading-relaxed bg-slate-950/80 border border-slate-800 p-2.5 rounded-xl">
              <strong>Ketentuan Akses:</strong> Semua data spasial &amp; peta GIS yang diunggah oleh Administrator ke dalam dashboard ini dapat dilihat dan diakses oleh pengunjung apabila pengunjung menginputkan data diri secara lengkap sesuai ketentuan di bawah ini.
            </p>
          </div>
        </div>

        {/* Quick Demo Autofill Banner */}
        <div className="mb-5 bg-slate-950/80 border border-emerald-900/60 rounded-xl p-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="text-[11px] text-slate-400">Ingin isi data cepat untuk mencoba?</span>
          </div>
          <button
            type="button"
            onClick={handleAutofillDemo}
            className="px-2.5 py-1 bg-emerald-900/60 hover:bg-emerald-800 border border-emerald-700/80 text-emerald-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer shrink-0"
          >
            Autofill Contoh Data
          </button>
        </div>

        {/* Visitor Registration Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-800/80 text-rose-300 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 1. Nama Lengkap */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-emerald-400" />
              <span>Nama Lengkap *</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Masukkan nama lengkap Anda..."
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50 transition-colors"
            />
          </div>

          {/* 2. Email Aktif */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-emerald-400" />
              <span>Email Aktif *</span>
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="contoh: nama.anda@gmail.com"
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50 transition-colors"
            />
          </div>

          {/* 3. Pekerjaan (Dropdown list) */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1.5">
              <Briefcase className="w-3.5 h-3.5 text-emerald-400" />
              <span>Pekerjaan (Pilih Profesi / Sektor) *</span>
            </label>
            <select
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50 transition-colors cursor-pointer"
            >
              {OCCUPATION_OPTIONS.map((opt) => (
                <option key={opt} value={opt} className="bg-slate-900 text-slate-100">
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* 4. No HP / WhatsApp */}
          <div>
            <label className="block text-xs font-bold text-slate-300 mb-1 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-emerald-400" />
              <span>No. Handphone / WhatsApp *</span>
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="contoh: 081234567890"
              className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50 transition-colors"
            />
          </div>

          {/* Status info note */}
          <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-3 text-[11px] text-slate-400 flex items-center justify-between gap-2">
            <div>
              <span className="text-slate-300 font-semibold">Status Ditetapkan:</span>{' '}
              <span className="text-emerald-400 font-mono font-bold">Pengunjung Laman</span>
            </div>
            <div className="flex items-center gap-1 text-[10px] text-slate-400 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              <span>Direkam ke Sistem (Upload Drive oleh Admin)</span>
            </div>
          </div>

          {/* Submit Action */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 px-4 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-950/50 transition-all cursor-pointer flex items-center justify-center gap-2 mt-2"
          >
            {isSubmitting ? (
              <span>Memproses Data Pengunjung...</span>
            ) : (
              <>
                <UserCheck className="w-4 h-4" />
                <span>Simpan &amp; Buka Tampilan Dashboard</span>
              </>
            )}
          </button>
        </form>

        {/* Footer Admin Switch */}
        <div className="mt-5 pt-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>Pengelola / Petugas Resmi?</span>
          <button
            type="button"
            onClick={onOpenAdminLogin}
            className="text-amber-400 hover:text-amber-300 font-bold flex items-center gap-1 transition-colors cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Login sebagai Administrator</span>
          </button>
        </div>
      </div>
    </div>
  );
};

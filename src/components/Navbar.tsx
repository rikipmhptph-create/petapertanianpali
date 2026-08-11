import React, { useState } from 'react';
import { Sprout, Upload, Printer, Search, ShieldCheck, Lock, Unlock, LogOut, User, Edit3, Save, X, UserCheck, Users, RefreshCw, FileSpreadsheet, Code2 } from 'lucide-react';
import { AdminUser } from './AdminLoginModal';
import { VisitorUser } from '../types/visitor';

interface NavbarProps {
  onOpenQgisImporter: () => void;
  onOpenPrintLayout: () => void;
  onOpenGoogleSheets: () => void;
  onOpenGitHubModal?: () => void;
  onSearchField: (query: string) => void;
  searchQuery: string;
  totalHa: number;
  featureCount: number;
  isAdmin: boolean;
  adminUser: AdminUser | null;
  visitorUser: VisitorUser | null;
  onOpenAdminLogin: () => void;
  onLogoutAdmin: () => void;
  onOpenVisitorGate: () => void;
  onOpenVisitorLogs: () => void;
  dashboardTitle: string;
  dashboardSubtitle: string;
  onUpdateDashboardTitle: (newTitle: string, newSubtitle: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenQgisImporter,
  onOpenPrintLayout,
  onOpenGoogleSheets,
  onOpenGitHubModal,
  onSearchField,
  searchQuery,
  totalHa,
  featureCount,
  isAdmin,
  adminUser,
  visitorUser,
  onOpenAdminLogin,
  onLogoutAdmin,
  onOpenVisitorGate,
  onOpenVisitorLogs,
  dashboardTitle,
  dashboardSubtitle,
  onUpdateDashboardTitle
}) => {
  const [showAdminMenu, setShowAdminMenu] = useState<boolean>(false);
  const [showVisitorMenu, setShowVisitorMenu] = useState<boolean>(false);
  const [isEditingTitleModal, setIsEditingTitleModal] = useState<boolean>(false);
  const [editTitleInput, setEditTitleInput] = useState<string>(dashboardTitle);
  const [editSubtitleInput, setEditSubtitleInput] = useState<string>(dashboardSubtitle);

  const handleSaveTitle = (e: React.FormEvent) => {
    e.preventDefault();
    if (editTitleInput.trim()) {
      onUpdateDashboardTitle(editTitleInput.trim(), editSubtitleInput.trim());
      setIsEditingTitleModal(false);
    }
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xl z-20 sticky top-0">
      {/* Brand Identity */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white shadow-lg shadow-emerald-950/50">
          <Sprout className="w-6 h-6" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-extrabold text-base text-white tracking-tight">
              {dashboardTitle}
            </h1>

            {isAdmin && (
              <button
                onClick={() => {
                  setEditTitleInput(dashboardTitle);
                  setEditSubtitleInput(dashboardSubtitle);
                  setIsEditingTitleModal(true);
                }}
                title="Edit Nama Dashboard (Khusus Admin)"
                className="p-1 rounded bg-amber-950/80 hover:bg-amber-900 border border-amber-600/80 text-amber-300 transition-colors cursor-pointer"
              >
                <Edit3 className="w-3 h-3" />
              </button>
            )}

            <span className="bg-emerald-950 border border-emerald-800 text-emerald-400 text-[10px] font-mono px-2 py-0.5 rounded-full font-semibold hidden lg:inline-block">
              qgis2web &amp; SHP
            </span>

            {/* User Status Badge */}
            <button
              onClick={() => {
                if (visitorUser) {
                  setShowVisitorMenu((prev) => !prev);
                } else {
                  onOpenVisitorGate();
                }
              }}
              title="Status Akses Laman - Klik untuk detail data pengunjung"
              className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 transition-all cursor-pointer ${
                isAdmin 
                  ? 'bg-amber-950/80 border-amber-700 text-amber-300 hover:bg-amber-900' 
                  : visitorUser
                  ? 'bg-emerald-950/90 border-emerald-700 text-emerald-300 hover:bg-emerald-900'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:bg-slate-700'
              }`}
            >
              {isAdmin ? (
                <ShieldCheck className="w-3 h-3 text-amber-400" />
              ) : (
                <UserCheck className="w-3 h-3 text-emerald-400" />
              )}
              <span>
                {isAdmin
                  ? `Admin: ${adminUser?.name.split(' ')[0] || 'Terdaftar'}`
                  : visitorUser
                  ? `Pengunjung Laman: ${visitorUser.name.split(' ')[0]}`
                  : 'Belum Terdaftar'}
              </span>
            </button>
          </div>
          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <span>{dashboardSubtitle}</span>
            <span>•</span>
            <span className="text-emerald-400 font-medium">{featureCount} Bidang ({totalHa.toFixed(1)} Ha)</span>
          </p>
        </div>
      </div>


      {/* Quick Search */}
      <div className="relative flex-1 max-w-xs hidden md:block">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchField(e.target.value)}
          placeholder="Cari NIB, Petani, Desa, Atribut..."
          className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 transition-colors"
        />
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2 relative">
        {/* Visitor Info & Logs Button */}
        <button
          onClick={onOpenVisitorLogs}
          className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
          title="Lihat Rekaman Data Pengunjung Laman WebGIS"
        >
          <Users className="w-3.5 h-3.5 text-emerald-400" />
          <span className="hidden xl:inline">Rekaman Pengunjung</span>
        </button>

        {/* Visitor Profile Dropdown */}
        {visitorUser && !isAdmin && (
          <div className="relative">
            <button
              onClick={() => setShowVisitorMenu((prev) => !prev)}
              className="px-3 py-2 text-xs font-semibold rounded-xl transition-all flex items-center gap-1.5 border bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border-emerald-800 cursor-pointer"
              title="Profil Sesi Pengunjung Laman"
            >
              <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{visitorUser.name.split(' ')[0]}</span>
            </button>

            {showVisitorMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-700/80 rounded-xl p-3 shadow-2xl z-30 text-xs animate-in fade-in duration-150 space-y-2">
                <div className="pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2 text-emerald-400 font-bold mb-0.5">
                    <UserCheck className="w-4 h-4" />
                    <span>{visitorUser.name}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-mono">{visitorUser.email}</p>
                  <p className="text-[10px] text-emerald-300/90 font-medium mt-1">
                    Pekerjaan: {visitorUser.occupation}
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono">No HP: {visitorUser.phone}</p>
                  <div className="mt-1.5 inline-block bg-emerald-950 border border-emerald-800 text-emerald-400 text-[9.5px] font-bold px-2 py-0.5 rounded">
                    Status: {visitorUser.status}
                  </div>
                </div>

                <button
                  onClick={() => {
                    setShowVisitorMenu(false);
                    onOpenVisitorGate();
                  }}
                  className="w-full py-1.5 px-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Ubah Data Pengunjung</span>
                </button>
              </div>
            )}
          </div>
        )}

        {/* Admin Login / Logout Switcher Button */}
        {isAdmin ? (
          <div className="relative">
            <button
              onClick={() => setShowAdminMenu((prev) => !prev)}
              className="px-3 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 border bg-amber-600 hover:bg-amber-500 text-white border-amber-400/50 shadow-lg shadow-amber-950/40 cursor-pointer"
              title="Akses Mode Admin Terautentikasi"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Admin ({adminUser?.name.split(' ')[0] || 'Aktif'})</span>
            </button>

            {/* Admin Profile & Logout Dropdown */}
            {showAdminMenu && (
              <div className="absolute right-0 mt-2 w-64 bg-slate-900 border border-slate-700/80 rounded-xl p-3 shadow-2xl z-30 text-xs animate-in fade-in duration-150 space-y-2">
                <div className="pb-2 border-b border-slate-800">
                  <div className="flex items-center gap-2 text-amber-400 font-bold mb-0.5">
                    <User className="w-4 h-4" />
                    <span>{adminUser?.name || 'Administrator'}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-mono">{adminUser?.email}</p>
                  <p className="text-[10px] text-amber-300/80 font-medium">{adminUser?.role}</p>
                  {adminUser?.nip && (
                    <p className="text-[10px] text-slate-500 font-mono">NIP: {adminUser.nip}</p>
                  )}
                </div>

                <button
                  onClick={() => {
                    setShowAdminMenu(false);
                    onLogoutAdmin();
                  }}
                  className="w-full py-1.5 px-2 bg-rose-950/60 hover:bg-rose-900 border border-rose-800/80 text-rose-300 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar Mode Admin</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <button
            onClick={onOpenAdminLogin}
            title="Login Akun Admin Terdaftar untuk Akses Edit & Hapus Data"
            className="px-3 py-2 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 border bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700 cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>Login Admin</span>
          </button>
        )}

        <button
          onClick={() => {
            if (!isAdmin) {
              onOpenAdminLogin();
            } else {
              onOpenQgisImporter();
            }
          }}
          title={!isAdmin ? "Akses Impor Terkunci - Login Admin Diperlukan" : "Impor Berkas QGIS / SHP"}
          className={`px-3.5 py-2 text-xs font-semibold rounded-xl transition-all shadow-lg flex items-center gap-2 cursor-pointer ${
            !isAdmin 
              ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700' 
              : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-950/40'
          }`}
        >
          {!isAdmin ? <Lock className="w-4 h-4 text-amber-400" /> : <Upload className="w-4 h-4" />}
          <span className="hidden sm:inline">Impor QGIS / SHP</span>
          <span className="sm:hidden">Impor</span>
          {!isAdmin && <span className="text-[10px] bg-amber-950 border border-amber-800 text-amber-300 px-1.5 py-0.5 rounded font-mono font-bold">Admin Only</span>}
        </button>

        <button
          onClick={onOpenGoogleSheets}
          className="px-3.5 py-2 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 text-xs font-semibold rounded-xl border border-emerald-800 transition-all flex items-center gap-2 cursor-pointer shadow-md"
          title="Ekspor & Integrasi Google Sheets API"
        >
          <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
          <span className="hidden sm:inline">Google Sheets</span>
        </button>

        {onOpenGitHubModal && (
          <button
            onClick={onOpenGitHubModal}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-all flex items-center gap-2 cursor-pointer shadow-md"
            title="Ekspor & Impor Format GitHub GeoJSON"
          >
            <Code2 className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">GitHub GeoJSON</span>
          </button>
        )}

        <button
          onClick={onOpenPrintLayout}
          className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-all flex items-center gap-2 cursor-pointer"
        >
          <Printer className="w-4 h-4 text-emerald-400" />
          <span className="hidden sm:inline">Cetak Layout</span>
        </button>
      </div>

      {/* Edit Dashboard Title Modal (Admin Only) */}
      {isEditingTitleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl text-slate-100 relative">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <Edit3 className="w-4 h-4" />
                <span>Edit Nama &amp; Subjudul Dashboard</span>
              </div>
              <button
                onClick={() => setIsEditingTitleModal(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveTitle} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nama Utama Dashboard
                </label>
                <input
                  type="text"
                  required
                  value={editTitleInput}
                  onChange={(e) => setEditTitleInput(e.target.value)}
                  placeholder="Misal: Dashboard Cetak Sawah GIS PALI"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 font-medium"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Subjudul Dashboard
                </label>
                <input
                  type="text"
                  required
                  value={editSubtitleInput}
                  onChange={(e) => setEditSubtitleInput(e.target.value)}
                  placeholder="Misal: Sistem Informasi Geografis Bidang Pertanian"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500 font-medium"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditingTitleModal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan Judul</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </header>
  );
};

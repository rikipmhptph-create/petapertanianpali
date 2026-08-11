import React, { useState, useEffect } from 'react';
import { X, Table, FileSpreadsheet, ExternalLink, Download, CheckCircle2, AlertCircle, LogOut, Loader2, Database, Users, Sparkles, Lock, ShieldCheck } from 'lucide-react';
import { User } from 'firebase/auth';
import { LayerConfig } from '../types/gis';
import { VisitorUser } from '../types/visitor';
import { getVisitorLogs } from '../utils/visitorStorage';
import {
  signInWithGoogle,
  googleSignOut,
  initGoogleAuth,
  getCachedAccessToken,
  createGoogleSpreadsheet,
  readGoogleSpreadsheet,
  formatLayerToSpreadsheetData,
  formatVisitorsToSpreadsheetData
} from '../utils/googleSheets';

interface GoogleSheetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  layers: LayerConfig[];
  isAdmin: boolean;
  onOpenAdminLogin: () => void;
}

export const GoogleSheetsModal: React.FC<GoogleSheetsModalProps> = ({
  isOpen,
  onClose,
  layers,
  isAdmin,
  onOpenAdminLogin
}) => {
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Export State
  const [selectedExportType, setSelectedExportType] = useState<'layer' | 'visitors'>('layer');
  const [selectedLayerId, setSelectedLayerId] = useState<string>(layers[0]?.id || '');
  const [customSheetTitle, setCustomSheetTitle] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportedSheetUrl, setExportedSheetUrl] = useState<string | null>(null);
  const [exportSuccessMsg, setExportSuccessMsg] = useState<string | null>(null);

  // Import / Read State
  const [spreadsheetIdInput, setSpreadsheetIdInput] = useState<string>('');
  const [isReading, setIsReading] = useState<boolean>(false);
  const [previewRows, setPreviewRows] = useState<(string | number)[][] | null>(null);

  // Confirmation Modal
  const [showConfirmDialog, setShowConfirmDialog] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      const unsubscribe = initGoogleAuth(
        (user, token) => {
          setGoogleUser(user);
          setAccessToken(token);
        },
        () => {
          setGoogleUser(null);
          setAccessToken(null);
        }
      );
      return () => unsubscribe();
    }
  }, [isOpen]);

  useEffect(() => {
    if (layers.length > 0 && !selectedLayerId) {
      setSelectedLayerId(layers[0].id);
    }
  }, [layers, selectedLayerId]);

  if (!isOpen) return null;

  const handleSignIn = async () => {
    setIsAuthenticating(true);
    setAuthError(null);
    try {
      const res = await signInWithGoogle();
      if (res) {
        setGoogleUser(res.user);
        setAccessToken(res.accessToken);
      }
    } catch (err: any) {
      console.error(err);
      setAuthError(err.message || 'Gagal login dengan akun Google. Silakan coba lagi.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleSignOut = async () => {
    await googleSignOut();
    setGoogleUser(null);
    setAccessToken(null);
    setExportedSheetUrl(null);
    setExportSuccessMsg(null);
  };

  const selectedLayer = layers.find((l) => l.id === selectedLayerId);

  // Trigger export confirmation modal
  const handleRequestExport = () => {
    setAuthError(null);
    if (!isAdmin) {
      setAuthError('Akses Ditolak: Hanya Administrator resmi yang diizinkan untuk membuat dan mengunggah data ke Google Drive.');
      return;
    }
    if (!accessToken) {
      setAuthError('Anda harus Sign in dengan Google terlebih dahulu.');
      return;
    }
    setShowConfirmDialog(true);
  };

  // Perform actual Google Spreadsheet creation
  const handleConfirmExport = async () => {
    setShowConfirmDialog(false);
    if (!accessToken) return;

    setIsExporting(true);
    setAuthError(null);
    setExportSuccessMsg(null);
    setExportedSheetUrl(null);

    try {
      let title = '';
      let headers: string[] = [];
      let rows: (string | number)[][] = [];

      if (selectedExportType === 'layer') {
        if (!selectedLayer) {
          throw new Error('Pilih layer GIS terlebih dahulu.');
        }
        title = customSheetTitle.trim() || `Data GIS - ${selectedLayer.name} (${new Date().toLocaleDateString('id-ID')})`;
        const formatted = formatLayerToSpreadsheetData(selectedLayer);
        headers = formatted.headers;
        rows = formatted.rows;
      } else {
        const visitorLogs = getVisitorLogs();
        title = customSheetTitle.trim() || `Rekaman Pengunjung WebGIS PALI (${new Date().toLocaleDateString('id-ID')})`;
        const formatted = formatVisitorsToSpreadsheetData(visitorLogs);
        headers = formatted.headers;
        rows = formatted.rows;
      }

      const res = await createGoogleSpreadsheet(title, headers, rows, accessToken);
      setExportedSheetUrl(res.spreadsheetUrl);
      setExportSuccessMsg(`Google Spreadsheet "${title}" berhasil dibuat dan diisi data!`);
    } catch (err: any) {
      console.error(err);
      setAuthError(err.message || 'Gagal mengeksport data ke Google Sheets.');
    } finally {
      setIsExporting(false);
    }
  };

  // Read data from spreadsheet ID
  const handleReadSpreadsheet = async () => {
    if (!spreadsheetIdInput.trim()) {
      setAuthError('Masukkan ID Spreadsheet atau Link Google Sheets.');
      return;
    }

    if (!accessToken) {
      setAuthError('Silakan Sign in dengan Google terlebih dahulu untuk membaca Spreadsheet.');
      return;
    }

    // Extract ID from full URL if user pasted a link
    let spId = spreadsheetIdInput.trim();
    if (spId.includes('/d/')) {
      const match = spId.match(/\/d\/([a-zA-Z0-9-_]+)/);
      if (match && match[1]) {
        spId = match[1];
      }
    }

    setIsReading(true);
    setAuthError(null);
    setPreviewRows(null);

    try {
      const data = await readGoogleSpreadsheet(spId, 'A1:Z50', accessToken);
      setPreviewRows(data);
    } catch (err: any) {
      console.error(err);
      setAuthError(err.message || 'Gagal membaca data dari Google Spreadsheet tersebut.');
    } finally {
      setIsReading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-3xl w-full max-h-[92vh] flex flex-col shadow-2xl text-slate-100 relative overflow-hidden">
        {/* Decorative Top Bar */}
        <div className="h-1.5 bg-gradient-to-r from-emerald-500 via-teal-400 to-green-500 w-full" />

        {/* Modal Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between gap-3 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-xl">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base sm:text-lg text-white tracking-tight">
                  Integrasi Google Sheets API
                </h3>
                <span className="bg-emerald-950 border border-emerald-800 text-emerald-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full">
                  Official Google Workspace
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Ekspor data spasial &amp; data pengunjung langsung ke akun Google Drive / Google Sheets Anda
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Container */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {!isAdmin && (
            <div className="p-4 rounded-2xl bg-amber-950/80 border border-amber-700/80 text-amber-200 text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in">
              <div className="flex items-start gap-2.5">
                <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-300">Akses Terkunci (Khusus Administrator)</p>
                  <p className="text-[11px] text-amber-200/80 mt-0.5">
                    Fitur membuat file dan mengunggah data ke Google Drive / Google Sheets hanya dapat dilakukan oleh Administrator resmi.
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  onClose();
                  onOpenAdminLogin();
                }}
                className="px-3.5 py-1.5 bg-amber-600 hover:bg-amber-500 text-slate-950 font-bold text-xs rounded-xl shadow transition-colors shrink-0 cursor-pointer flex items-center gap-1.5"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Login Admin</span>
              </button>
            </div>
          )}

          {authError && (
            <div className="p-3.5 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-200 text-xs flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-semibold">Perhatian / Error</p>
                <p className="text-[11px] text-rose-300/90 mt-0.5">{authError}</p>
              </div>
            </div>
          )}

          {/* 1. Google OAuth Account Section */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {googleUser ? (
                <img
                  src={googleUser.photoURL || 'https://lh3.googleusercontent.com/a/default-user'}
                  alt={googleUser.displayName || 'User'}
                  className="w-11 h-11 rounded-full border-2 border-emerald-500 object-cover shrink-0"
                />
              ) : (
                <div className="p-3 bg-slate-800 text-slate-400 rounded-full shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
              )}

              <div>
                <div className="text-xs font-bold text-slate-200">
                  {googleUser ? (
                    <span className="flex items-center gap-1.5 text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{googleUser.displayName || googleUser.email}</span>
                    </span>
                  ) : (
                    <span className="text-slate-300">Hubungkan Akun Google Anda</span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {googleUser
                    ? `Terhubung: ${googleUser.email}`
                    : 'Diperlukan untuk membuat dan menyimpan spreadsheet langsung ke Google Drive Anda.'}
                </p>
              </div>
            </div>

            {/* Google Sign-In Official Material Button Styling */}
            {googleUser ? (
              <button
                onClick={handleSignOut}
                className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5 shrink-0"
              >
                <LogOut className="w-3.5 h-3.5 text-slate-400" />
                <span>Keluar Google</span>
              </button>
            ) : (
              <button
                onClick={handleSignIn}
                disabled={isAuthenticating}
                className="px-4 py-2.5 bg-white hover:bg-slate-100 text-slate-800 font-bold text-xs rounded-xl shadow-md transition-all cursor-pointer flex items-center gap-2.5 shrink-0 border border-slate-300"
              >
                {isAuthenticating ? (
                  <Loader2 className="w-4 h-4 animate-spin text-slate-600" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 48 48">
                    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                  </svg>
                )}
                <span>Sign in with Google</span>
              </button>
            )}
          </div>

          {/* Export Result Banner */}
          {exportSuccessMsg && exportedSheetUrl && (
            <div className="p-4 rounded-2xl bg-emerald-950/80 border border-emerald-700/80 text-emerald-200 text-xs space-y-2 animate-in zoom-in-95">
              <div className="flex items-center gap-2 font-bold text-emerald-300">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>{exportSuccessMsg}</span>
              </div>
              <p className="text-[11px] text-emerald-200/80">
                Spreadsheet baru telah secara otomatis disimpan di Google Drive Anda. Anda dapat membukanya langsung dengan mengeklik tombol di bawah ini:
              </p>
              <a
                href={exportedSheetUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow transition-colors text-xs"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Buka Google Sheets di Tab Baru</span>
              </a>
            </div>
          )}

          {/* 2. Form Export Ke Google Sheets */}
          <div className="border border-slate-800 rounded-2xl p-4 sm:p-5 bg-slate-900/60 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-100">
                <Download className="w-4 h-4 text-emerald-400" />
                <span>Ekspor Data ke Google Sheets Baru</span>
              </div>
              <span className="text-[10px] text-slate-400 bg-slate-800 px-2.5 py-1 rounded-full font-mono">
                Autocreate Spreadsheet
              </span>
            </div>

            {/* Select Export Category */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedExportType('layer')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                  selectedExportType === 'layer'
                    ? 'bg-emerald-950/60 border-emerald-600 text-emerald-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800'
                }`}
              >
                <Database className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <p className="font-bold text-xs text-slate-100">Data Tabular Layer GIS</p>
                  <p className="text-[10px] text-slate-400">Atribut fitur spasial peta</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedExportType('visitors')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-3 ${
                  selectedExportType === 'visitors'
                    ? 'bg-emerald-950/60 border-emerald-600 text-emerald-200'
                    : 'bg-slate-950 border-slate-800 text-slate-400 hover:bg-slate-800'
                }`}
              >
                <Users className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <p className="font-bold text-xs text-slate-100">Data Rekaman Pengunjung</p>
                  <p className="text-[10px] text-slate-400">Daftar pengguna terdaftar</p>
                </div>
              </button>
            </div>

            {/* Layer Selection dropdown if 'layer' chosen */}
            {selectedExportType === 'layer' && (
              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1">
                  Pilih Layer GIS yang Akan Diekspor:
                </label>
                <select
                  value={selectedLayerId}
                  onChange={(e) => setSelectedLayerId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 focus:outline-none focus:border-emerald-500"
                >
                  {layers.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.name} ({l.geoJsonData?.features?.length || 0} fitur)
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Custom Spreadsheet Title */}
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                Judul File Google Spreadsheet (Opsional):
              </label>
              <input
                type="text"
                value={customSheetTitle}
                onChange={(e) => setCustomSheetTitle(e.target.value)}
                placeholder={
                  selectedExportType === 'layer'
                    ? `Contoh: Data GIS ${selectedLayer?.name || 'PALI'}`
                    : 'Contoh: Rekaman Pengunjung WebGIS PALI'
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            {/* Export Trigger Button */}
            <button
              onClick={handleRequestExport}
              disabled={isExporting}
              className={`w-full py-3 px-4 text-xs font-bold rounded-xl shadow transition-all cursor-pointer flex items-center justify-center gap-2 ${
                !isAdmin
                  ? 'bg-amber-950/80 border border-amber-700/80 text-amber-300 hover:bg-amber-900'
                  : 'bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white'
              }`}
            >
              {isExporting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Membuat Google Spreadsheet...</span>
                </>
              ) : !isAdmin ? (
                <>
                  <Lock className="w-4 h-4 text-amber-400" />
                  <span>Ekspor ke Google Drive (Khusus Admin)</span>
                </>
              ) : (
                <>
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>Ekspor Data ke Google Sheets Baru</span>
                </>
              )}
            </button>
          </div>

          {/* 3. Read Data from Existing Google Sheet */}
          <div className="border border-slate-800 rounded-2xl p-4 sm:p-5 bg-slate-900/60 space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 font-bold text-sm text-slate-100">
                <Table className="w-4 h-4 text-emerald-400" />
                <span>Baca Data dari Google Spreadsheet</span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">Google Sheets Reader</span>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={spreadsheetIdInput}
                onChange={(e) => setSpreadsheetIdInput(e.target.value)}
                placeholder="Tempelkan URL Google Sheets atau Spreadsheet ID di sini..."
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                onClick={handleReadSpreadsheet}
                disabled={isReading}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs rounded-xl border border-slate-700 transition-colors cursor-pointer shrink-0 flex items-center gap-1.5"
              >
                {isReading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Table className="w-3.5 h-3.5 text-emerald-400" />}
                <span>Pratinjau Data</span>
              </button>
            </div>

            {/* Preview Spreadsheet Table */}
            {previewRows && (
              <div className="mt-3 border border-slate-800 rounded-xl overflow-hidden bg-slate-950">
                <div className="p-2.5 bg-slate-900 text-[11px] font-bold text-slate-300 border-b border-slate-800 flex items-center justify-between">
                  <span>Hasil Pembacaan Data ({previewRows.length} baris)</span>
                  <span className="text-[10px] text-emerald-400 font-mono">A1:Z50</span>
                </div>
                <div className="max-h-56 overflow-auto">
                  <table className="w-full text-left text-[10.5px] text-slate-300">
                    <tbody className="divide-y divide-slate-800">
                      {previewRows.map((row, rIdx) => (
                        <tr key={rIdx} className={rIdx === 0 ? 'bg-slate-900/90 font-bold text-slate-100' : 'hover:bg-slate-900/40'}>
                          <td className="px-3 py-2 font-mono text-slate-500 bg-slate-900/50 w-8">{rIdx + 1}</td>
                          {row.map((cell, cIdx) => (
                            <td key={cIdx} className="px-3 py-2 border-r border-slate-800/60 whitespace-nowrap">
                              {String(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 text-xs text-slate-400 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Izin Akses: Google Drive &amp; Google Spreadsheets</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>

      {/* Confirmation Dialog before performing Google Drive write action */}
      {showConfirmDialog && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-in fade-in duration-150">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl text-slate-100 space-y-4">
            <div className="flex items-center gap-3 text-emerald-400">
              <div className="p-2.5 bg-emerald-500/20 border border-emerald-500/30 rounded-xl">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <h4 className="font-extrabold text-base text-white">Konfirmasi Ekspor Google Sheets</h4>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Apakah Anda yakin ingin membuat Google Spreadsheet baru di Google Drive Anda?
            </p>

            <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs space-y-1">
              <div className="text-slate-400">
                Kategori Data:{' '}
                <strong className="text-white">
                  {selectedExportType === 'layer' ? `Layer GIS (${selectedLayer?.name})` : 'Rekaman Pengunjung WebGIS'}
                </strong>
              </div>
              <div className="text-slate-400">
                Akun Google:{' '}
                <strong className="text-emerald-400 font-mono">{googleUser?.email}</strong>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                onClick={() => setShowConfirmDialog(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleConfirmExport}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Ya, Lanjutkan Ekspor</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

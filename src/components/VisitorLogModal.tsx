import React, { useState, useEffect } from 'react';
import { X, Users, Search, Download, Briefcase, Mail, Phone, Calendar, ShieldCheck, UserCheck, Trash2, FileSpreadsheet, ExternalLink, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { VisitorUser } from '../types/visitor';
import { getVisitorLogs } from '../utils/visitorStorage';
import { signInWithGoogle, getCachedAccessToken, syncVisitorsToGoogleDriveSheet } from '../utils/googleSheets';

interface VisitorLogModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentVisitor: VisitorUser | null;
  isAdmin: boolean;
}

export const VisitorLogModal: React.FC<VisitorLogModalProps> = ({
  isOpen,
  onClose,
  currentVisitor,
  isAdmin
}) => {
  const [logs, setLogs] = useState<VisitorUser[]>([]);
  const [search, setSearch] = useState<string>('');
  const [filterOccupation, setFilterOccupation] = useState<string>('all');

  // Google Sheets Upload States
  const [isUploadingToDrive, setIsUploadingToDrive] = useState<boolean>(false);
  const [uploadSuccessUrl, setUploadSuccessUrl] = useState<string | null>(null);
  const [uploadErrorMsg, setUploadErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setLogs(getVisitorLogs());
      setUploadErrorMsg(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Upload visitor logs directly to Google Drive as Google Spreadsheet
  const handleUploadToDrive = async () => {
    if (!isAdmin) {
      setUploadErrorMsg('Akses Ditolak: Hanya Administrator resmi yang diizinkan untuk mengunggah data ke Google Drive.');
      return;
    }

    setIsUploadingToDrive(true);
    setUploadErrorMsg(null);
    setUploadSuccessUrl(null);

    try {
      let token = getCachedAccessToken();
      if (!token) {
        const authRes = await signInWithGoogle();
        if (authRes) {
          token = authRes.accessToken;
        }
      }

      if (!token) {
        throw new Error('Gagal mendapatkan sesi Google OAuth.');
      }

      const res = await syncVisitorsToGoogleDriveSheet(logs, token);
      setUploadSuccessUrl(res.spreadsheetUrl);
    } catch (err: any) {
      console.error(err);
      setUploadErrorMsg(err.message || 'Gagal mengunggah data pengunjung ke Google Drive.');
    } finally {
      setIsUploadingToDrive(false);
    }
  };


  // Filter logs based on search and occupation
  const filteredLogs = logs.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.email.toLowerCase().includes(search.toLowerCase()) ||
      item.phone.includes(search);
    const matchesOccupation = filterOccupation === 'all' || item.occupation === filterOccupation;
    return matchesSearch && matchesOccupation;
  });

  // Unique list of occupations in logs for filter
  const uniqueOccupations = Array.from(new Set(logs.map((l) => l.occupation)));

  // Export to CSV
  const handleExportCsv = () => {
    if (logs.length === 0) return;

    const headers = ['ID', 'Nama Lengkap', 'Email', 'Pekerjaan', 'No HP/WA', 'Status', 'Waktu Akses'];
    const rows = logs.map((l) => [
      l.id,
      `"${l.name.replace(/"/g, '""')}"`,
      `"${l.email}"`,
      `"${l.occupation}"`,
      `"${l.phone}"`,
      `"${l.status}"`,
      `"${new Date(l.createdAt).toLocaleString('id-ID')}"`
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `rekaman_pengunjung_gis_pali_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col shadow-2xl text-slate-100 relative overflow-hidden">
        {/* Top Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 flex items-center justify-between gap-3 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 rounded-xl">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base sm:text-lg text-white">
                  Rekaman Data Pengunjung Laman
                </h3>
                <span className="bg-emerald-950 border border-emerald-800 text-emerald-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full">
                  {logs.length} Terekam
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Daftar pengunjung terdaftar yang mengakses Dashboard WebGIS Kabupaten PALI
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleUploadToDrive}
              disabled={isUploadingToDrive}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-xl shadow transition-all cursor-pointer flex items-center gap-1.5 ${
                !isAdmin
                  ? 'bg-amber-950/80 border border-amber-700/80 text-amber-300 hover:bg-amber-900'
                  : 'bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white'
              }`}
              title={
                isAdmin
                  ? 'Upload dan buat Google Spreadsheet di Google Drive'
                  : 'Akses Terkunci: Hanya Administrator yang dapat mengunggah ke Google Drive'
              }
            >
              {isUploadingToDrive ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : !isAdmin ? (
                <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <FileSpreadsheet className="w-3.5 h-3.5" />
              )}
              <span>{isAdmin ? 'Upload ke Google Drive' : 'Upload Drive (Khusus Admin)'}</span>
            </button>

            <button
              onClick={handleExportCsv}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer flex items-center gap-1.5"
              title="Download rekaman pengunjung format CSV"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Upload Success Banner */}
        {uploadSuccessUrl && (
          <div className="px-5 py-3 bg-emerald-950/90 border-b border-emerald-700 text-emerald-200 text-xs flex items-center justify-between gap-3 animate-in fade-in">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong>Berhasil!</strong> Spreadsheet rekaman pengunjung telah dibuat dan diupload ke Google Drive.
              </span>
            </div>
            <a
              href={uploadSuccessUrl}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] rounded-lg flex items-center gap-1 transition-colors shrink-0"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Buka Google Sheets</span>
            </a>
          </div>
        )}

        {/* Upload Error Banner */}
        {uploadErrorMsg && (
          <div className="px-5 py-2.5 bg-rose-950/80 border-b border-rose-800 text-rose-200 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <span>{uploadErrorMsg}</span>
          </div>
        )}


        {/* Filters & Search Bar */}
        <div className="p-4 border-b border-slate-800 bg-slate-900/80 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, email, atau no handphone..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center gap-2">
            <select
              value={filterOccupation}
              onChange={(e) => setFilterOccupation(e.target.value)}
              className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500"
            >
              <option value="all">Semua Pekerjaan ({logs.length})</option>
              {uniqueOccupations.map((occ) => (
                <option key={occ} value={occ}>
                  {occ}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Current Active Visitor Info Banner */}
        {currentVisitor && (
          <div className="px-5 py-2.5 bg-emerald-950/40 border-b border-emerald-900/50 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <UserCheck className="w-4 h-4 text-emerald-400" />
              <span>
                Sesi Aktif Anda: <strong className="text-white">{currentVisitor.name}</strong> ({currentVisitor.occupation})
              </span>
            </div>
            <span className="text-[10px] text-emerald-400 font-mono bg-emerald-900/80 px-2 py-0.5 rounded border border-emerald-700">
              {currentVisitor.email}
            </span>
          </div>
        )}

        {/* Visitor Logs Table */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-xs space-y-2">
              <Users className="w-8 h-8 mx-auto text-slate-600" />
              <p>Tidak ada rekaman data pengunjung yang sesuai filter.</p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 uppercase font-mono text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="px-4 py-3 font-semibold">No</th>
                    <th className="px-4 py-3 font-semibold">Pengunjung Laman</th>
                    <th className="px-4 py-3 font-semibold">Pekerjaan</th>
                    <th className="px-4 py-3 font-semibold">No. HP / WA</th>
                    <th className="px-4 py-3 font-semibold">Status Akses</th>
                    <th className="px-4 py-3 font-semibold">Waktu Terdaftar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 bg-slate-900/60">
                  {filteredLogs.map((item, idx) => {
                    const isSelf = currentVisitor && currentVisitor.id === item.id;
                    return (
                      <tr
                        key={item.id}
                        className={`hover:bg-slate-800/50 transition-colors ${
                          isSelf ? 'bg-emerald-950/30 font-medium' : ''
                        }`}
                      >
                        <td className="px-4 py-3 font-mono text-slate-500">{idx + 1}</td>
                        <td className="px-4 py-3">
                          <div className="font-bold text-slate-100 flex items-center gap-1.5">
                            <span>{item.name}</span>
                            {isSelf && (
                              <span className="text-[9px] bg-emerald-900 text-emerald-300 px-1.5 py-0.2 rounded">
                                Anda
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400 flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3 text-emerald-400 shrink-0" />
                            <span>{item.email}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 text-[11px] text-slate-300 font-medium bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-700/80">
                            <Briefcase className="w-3 h-3 text-slate-400 shrink-0" />
                            {item.occupation}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-slate-300">
                          <div className="flex items-center gap-1 text-[11px]">
                            <Phone className="w-3 h-3 text-teal-400 shrink-0" />
                            <span>{item.phone}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className="bg-emerald-950 border border-emerald-800 text-emerald-400 text-[10px] font-bold font-mono px-2 py-0.5 rounded-full inline-block">
                            {item.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[10.5px] text-slate-400 font-mono">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-slate-500 shrink-0" />
                            <span>{new Date(item.createdAt).toLocaleString('id-ID')}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 text-xs text-slate-400 flex items-center justify-between">
          <span>
            Total pengunjung terekam: <strong className="text-white">{logs.length}</strong>
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

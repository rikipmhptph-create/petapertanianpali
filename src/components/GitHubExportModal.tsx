import React, { useState } from 'react';
import { 
  X, 
  Download, 
  Copy, 
  Check, 
  ExternalLink, 
  Globe, 
  FileCode, 
  Layers, 
  CheckCircle2, 
  AlertCircle, 
  Loader2, 
  Code2, 
  HardDrive,
  Sparkles,
  Info
} from 'lucide-react';
import { LayerConfig } from '../types/gis';

interface GitHubExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  layers: LayerConfig[];
  onImportFromGitHubUrl: (name: string, geojson: any) => void;
  isAdmin: boolean;
}

export const GitHubExportModal: React.FC<GitHubExportModalProps> = ({
  isOpen,
  onClose,
  layers,
  onImportFromGitHubUrl,
  isAdmin
}) => {
  const [activeTab, setActiveTab] = useState<'export' | 'import' | 'guide'>('export');
  const [selectedLayerId, setSelectedLayerId] = useState<string>(layers[0]?.id || 'all');
  const [copiedGeoJson, setCopiedGeoJson] = useState<boolean>(false);
  const [copiedReadme, setCopiedReadme] = useState<boolean>(false);

  // GitHub Import State
  const [githubUrlInput, setGithubUrlInput] = useState<string>('');
  const [isFetchingGithub, setIsFetchingGithub] = useState<boolean>(false);
  const [importSuccessMsg, setImportSuccessMsg] = useState<string | null>(null);
  const [importErrorMsg, setImportErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  // Selected layer for export
  const selectedLayer = layers.find(l => l.id === selectedLayerId);

  // Generate GeoJSON string
  const getFormattedGeoJsonString = (): string => {
    if (selectedLayerId === 'all') {
      const combinedFeatures = layers.flatMap(l => l.geoJsonData?.features || []);
      const featureCollection = {
        type: 'FeatureCollection',
        name: 'GIS_PALI_Combined_Layers',
        crs: {
          type: 'name',
          properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' }
        },
        features: combinedFeatures
      };
      return JSON.stringify(featureCollection, null, 2);
    } else if (selectedLayer && selectedLayer.geoJsonData) {
      return JSON.stringify(selectedLayer.geoJsonData, null, 2);
    }
    return JSON.stringify({ type: 'FeatureCollection', features: [] }, null, 2);
  };

  // Download GeoJSON File
  const handleDownloadGeoJson = () => {
    const content = getFormattedGeoJsonString();
    const fileName = selectedLayerId === 'all'
      ? `gis_pali_semua_layer_github.geojson`
      : `${(selectedLayer?.name || 'layer_gis').toLowerCase().replace(/\s+/g, '_')}_github.geojson`;

    const blob = new Blob([content], { type: 'application/geo+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Copy GeoJSON to clipboard
  const handleCopyGeoJson = () => {
    const content = getFormattedGeoJsonString();
    navigator.clipboard.writeText(content);
    setCopiedGeoJson(true);
    setTimeout(() => setCopiedGeoJson(false), 2000);
  };

  // Generate GitHub README snippet
  const generateGitHubReadme = (): string => {
    const activeLayerCount = layers.filter(l => l.visible).length;
    const totalFeatures = layers.reduce((acc, l) => acc + (l.featureCount || 0), 0);
    const totalArea = layers.reduce((acc, l) => acc + (l.totalAreaHa || 0), 0);

    return `# Data Spasial GIS Kabupaten PALI (Format GitHub GeoJSON)

Sistem Informasi Geografis Kabupaten Penukal Abab Lematang Ilir (PALI)
Data ini disimpan secara tersinkronisasi dan kompatibel untuk dibuka langsung di repositori **GitHub**.

## 📊 Ringkasan Dataset Spasial
- **Total Lapisan / Layer**: ${layers.length} Layer (${activeLayerCount} Aktif)
- **Total Bidang Fitur**: ${totalFeatures} Poligon/Garis/Titik
- **Total Est. Luas**: ${totalArea.toFixed(2)} Ha
- **Format Koordinat**: EPSG:4326 (WGS84 - GitHub Compatible)

## 🗺️ Cara Membuka Peta di GitHub:
1. Unggah berkas \`.geojson\` di repositori GitHub ini.
2. Klik nama berkas \`.geojson\` di web GitHub.
3. GitHub akan secara otomatis merender peta interaktif dengan tampilan peta Leaflet/Mapbox!
`;
  };

  const handleCopyReadme = () => {
    navigator.clipboard.writeText(generateGitHubReadme());
    setCopiedReadme(true);
    setTimeout(() => setCopiedReadme(false), 2000);
  };

  // Import from GitHub Raw URL
  const handleFetchFromGitHub = async (e: React.FormEvent) => {
    e.preventDefault();
    setImportErrorMsg(null);
    setImportSuccessMsg(null);

    if (!githubUrlInput.trim()) {
      setImportErrorMsg('Masukkan URL berkas GeoJSON dari GitHub');
      return;
    }

    setIsFetchingGithub(true);

    try {
      // Convert github.com/.../blob/... URL to raw.githubusercontent.com/...
      let rawUrl = githubUrlInput.trim();
      if (rawUrl.includes('github.com') && rawUrl.includes('/blob/')) {
        rawUrl = rawUrl
          .replace('github.com', 'raw.githubusercontent.com')
          .replace('/blob/', '/');
      }

      const response = await fetch(rawUrl);
      if (!response.ok) {
        throw new Error(`Gagal mengunduh dari GitHub (HTTP ${response.status}). Pastikan URL publik & valid.`);
      }

      const data = await response.json();
      if (!data || (data.type !== 'FeatureCollection' && data.type !== 'Feature' && !data.features)) {
        throw new Error('Data yang diunduh bukan format GeoJSON yang valid.');
      }

      const features = data.features || (data.type === 'Feature' ? [data] : []);
      if (features.length === 0) {
        throw new Error('GeoJSON tidak memiliki objek/fitur spasial.');
      }

      // Extract filename from URL for layer name
      const urlParts = rawUrl.split('/');
      const fileNameRaw = urlParts[urlParts.length - 1] || 'github_data.geojson';
      const cleanLayerName = fileNameRaw.replace(/\.(geojson|json)$/i, '').replace(/_/g, ' ').toUpperCase();

      const normalizedGeoJSON = {
        type: 'FeatureCollection',
        features: features
      };

      onImportFromGitHubUrl(`GitHub: ${cleanLayerName}`, normalizedGeoJSON);
      setImportSuccessMsg(`Berhasil mengimpor ${features.length} fitur spasial dari GitHub! Data disimpan permanen ke sistem.`);
      setGithubUrlInput('');
    } catch (err: any) {
      console.error(err);
      setImportErrorMsg(err.message || 'Gagal memuat data dari GitHub URL.');
    } finally {
      setIsFetchingGithub(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-100">
        
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-800 bg-gradient-to-r from-slate-900 via-slate-900 to-slate-950 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 shadow-md">
              <Code2 className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-extrabold text-base text-white tracking-tight flex items-center gap-2">
                <span>Integrasi &amp; Ekspor Format GitHub</span>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-800 text-emerald-400">
                  .geojson
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Simpan data spasial tersimpan dan kompatibel untuk dibuka di GitHub Map Viewer
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="px-6 pt-3 bg-slate-950/60 border-b border-slate-800 flex gap-2">
          <button
            onClick={() => setActiveTab('export')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 cursor-pointer ${
              activeTab === 'export'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor GeoJSON untuk GitHub</span>
          </button>

          <button
            onClick={() => setActiveTab('import')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 cursor-pointer ${
              activeTab === 'import'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>Impor Data dari GitHub URL</span>
          </button>

          <button
            onClick={() => setActiveTab('guide')}
            className={`pb-2.5 px-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 cursor-pointer ${
              activeTab === 'guide'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Info className="w-3.5 h-3.5" />
            <span>Petunjuk Kompatibilitas GitHub</span>
          </button>
        </div>

        {/* Modal Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* TAB 1: EXPORT TO GITHUB GEOJSON */}
          {activeTab === 'export' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-200 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-400" />
                    <span>Pilih Layer Spasial yang Akan Diekspor:</span>
                  </label>
                  <span className="text-[10px] text-emerald-400 font-mono font-semibold">
                    Standard EPSG:4326 WGS84
                  </span>
                </div>

                <select
                  value={selectedLayerId}
                  onChange={(e) => setSelectedLayerId(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-medium"
                >
                  <option value="all">📦 Gabungkan Semua Layer ({layers.length} Layer Spasial)</option>
                  {layers.map((layer) => (
                    <option key={layer.id} value={layer.id}>
                      🗺️ {layer.name} ({layer.featureCount} Bidang)
                    </option>
                  ))}
                </select>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  onClick={handleDownloadGeoJson}
                  className="py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh File GeoJSON (.geojson)</span>
                </button>

                <button
                  onClick={handleCopyGeoJson}
                  className="py-3 px-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-bold text-xs rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer"
                >
                  {copiedGeoJson ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-400">Tersalin ke Clipboard!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4 text-slate-400" />
                      <span>Salin Kode GeoJSON Raw</span>
                    </>
                  )}
                </button>
              </div>

              {/* GitHub README Markdown Snippet */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                    <FileCode className="w-4 h-4 text-cyan-400" />
                    <span>Salin Dokumentasi README.md untuk Repositori GitHub:</span>
                  </label>
                  <button
                    onClick={handleCopyReadme}
                    className="text-[11px] text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedReadme ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">README Tersalin!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Salin Teks Markdown</span>
                      </>
                    )}
                  </button>
                </div>

                <textarea
                  readOnly
                  rows={6}
                  value={generateGitHubReadme()}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-[11px] text-slate-300 focus:outline-none"
                />
              </div>

              {/* Status Note */}
              <div className="p-3 bg-emerald-950/60 border border-emerald-800/80 rounded-xl text-[11px] text-emerald-300 flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>
                  <strong>Informasi Penyimpanan:</strong> Semua data spasial yang diunggah otomatis tersimpan di memori browser (IndexedDB) dan siap dibuka di platform GIS maupun GitHub.
                </span>
              </div>
            </div>
          )}

          {/* TAB 2: IMPORT FROM GITHUB RAW URL */}
          {activeTab === 'import' && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <h4 className="text-xs font-bold text-slate-200 flex items-center gap-2">
                  <Globe className="w-4 h-4 text-emerald-400" />
                  <span>Impor Berkas Spasial Langsung dari Link GitHub:</span>
                </h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Tempelkan URL repositori GitHub atau link raw <code className="text-emerald-300 font-mono bg-slate-900 px-1 py-0.5 rounded">.geojson</code> untuk langsung memuat peta ke dalam dashboard.
                </p>

                <form onSubmit={handleFetchFromGitHub} className="space-y-3">
                  <input
                    type="url"
                    required
                    value={githubUrlInput}
                    onChange={(e) => setGithubUrlInput(e.target.value)}
                    placeholder="Contoh: https://raw.githubusercontent.com/user/repo/main/pali_sawah.geojson"
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-mono"
                  />

                  <button
                    type="submit"
                    disabled={isFetchingGithub}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isFetchingGithub ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Mengunduh Data dari GitHub...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        <span>Unduh &amp; Simpan Layer ke Dashboard</span>
                      </>
                    )}
                  </button>
                </form>
              </div>

              {/* Status Banners */}
              {importSuccessMsg && (
                <div className="p-3.5 rounded-xl bg-emerald-950/90 border border-emerald-700 text-emerald-200 text-xs flex items-center gap-2.5 animate-in fade-in">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{importSuccessMsg}</span>
                </div>
              )}

              {importErrorMsg && (
                <div className="p-3.5 rounded-xl bg-rose-950/90 border border-rose-800 text-rose-200 text-xs flex items-center gap-2.5 animate-in fade-in">
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{importErrorMsg}</span>
                </div>
              )}

              {/* Example Links */}
              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs space-y-2">
                <span className="font-bold text-slate-300">Format URL GitHub yang Didukung:</span>
                <ul className="list-disc list-inside text-[11px] text-slate-400 space-y-1 font-mono">
                  <li><code className="text-emerald-300">https://raw.githubusercontent.com/.../file.geojson</code></li>
                  <li><code className="text-emerald-300">https://github.com/.../blob/main/file.geojson</code></li>
                </ul>
              </div>
            </div>
          )}

          {/* TAB 3: GITHUB COMPATIBILITY GUIDE */}
          {activeTab === 'guide' && (
            <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <h4 className="font-bold text-white text-sm flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Fitur Peta Otomatis GitHub (GitHub GeoJSON Map Viewer)</span>
                </h4>
                <p>
                  GitHub mendukung render peta interaktif secara native untuk semua berkas dengan ekstensi <code className="text-emerald-300 font-mono bg-slate-900 px-1 py-0.5 rounded">.geojson</code> yang diunggah ke repositori.
                </p>

                <div className="border-t border-slate-800 pt-3 space-y-2">
                  <h5 className="font-bold text-slate-200">Langkah Membuka Peta di GitHub:</h5>
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-400 pl-1">
                    <li>Ekspor berkas <code className="text-emerald-300 font-mono">.geojson</code> dari modal ini dengan mengklik tombol <strong>Unduh File GeoJSON</strong>.</li>
                    <li>Commit &amp; push berkas tersebut ke repositori GitHub Anda.</li>
                    <li>Buka halaman berkas di GitHub (misal <code className="text-emerald-300 font-mono">github.com/user/repo/blob/main/pali.geojson</code>).</li>
                    <li>Peta Leaflet interaktif akan langsung dirender oleh GitHub beserta atribut pop-up tiap bidang lahan!</li>
                  </ol>
                </div>
              </div>

              <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-[11px] text-slate-400 flex items-center justify-between">
                <span>Penyimpanan Lokal: IndexedDB (idb-keyval) Persistent Storage</span>
                <span className="text-emerald-400 font-mono font-bold">Terintegrasi</span>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 border-t border-slate-800 bg-slate-950/90 flex items-center justify-between">
          <span className="text-[11px] text-slate-400 font-mono">
            Dashboard GIS PALI • GitHub Ready GeoJSON
          </span>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Tutup Modal
          </button>
        </div>

      </div>
    </div>
  );
};

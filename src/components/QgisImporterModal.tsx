import React, { useState } from 'react';
import { FileCode, FileUp, Sparkles, X, Check, AlertCircle, FileArchive, Layers, Info, ShieldAlert, Lock, ShieldCheck, Palette } from 'lucide-react';
import { parseQgisJsToGeoJSON, parseQgisHtmlToGeoJSON, parseQgisZipFile } from '../utils/qgisParser';
import { LayerConfig, QgisImportResult } from '../types/gis';
import { sampleQgis2webJsSnippet } from '../data/sampleCetakSawah';

interface QgisImporterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddLayer: (newLayer: LayerConfig) => void;
  isAdmin?: boolean;
  onOpenAdminLogin?: () => void;
}

export const QgisImporterModal: React.FC<QgisImporterModalProps> = ({
  isOpen,
  onClose,
  onAddLayer,
  isAdmin = false,
  onOpenAdminLogin
}) => {
  const [activeTab, setActiveTab] = useState<'upload' | 'zip' | 'snippet'>('upload');
  const [snippetCode, setSnippetCode] = useState<string>(sampleQgis2webJsSnippet);
  const [layerNameInput, setLayerNameInput] = useState<string>('Hasil Export QGIS qgis2web');
  const [layerColor, setLayerColor] = useState<string>('#10b981');
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  // Handle single file upload (.html, .htm, .geojson, .json, .js)
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const text = await file.text();
      const cleanName = file.name.replace(/\.(geojson|json|js|html|htm)$/i, '');
      const isHtml = /\.(html|htm)$/i.test(file.name);

      if (isHtml) {
        const results = parseQgisHtmlToGeoJSON(text, cleanName);
        let totalCount = 0;

        results.forEach((res, i) => {
          const totalHa = res.data.features.reduce((acc, f) => acc + (f.properties.luas_ha || 0), 0);
          const style = res.extractedStyle || res.data.extractedStyle;
          
          const newLayer: LayerConfig = {
            id: `imported-html-${Date.now()}-${i}`,
            name: results.length > 1 ? res.layerName : (layerNameInput || res.layerName || cleanName),
            visible: true,
            color: style?.color || layerColor,
            fillColor: style?.fillColor || style?.color || layerColor,
            opacity: style?.opacity ?? 0.9,
            fillOpacity: style?.fillOpacity ?? 0.6,
            type: 'polygon',
            qgisSource: `HTML: ${file.name} (Simbologi QGIS)`,
            featureCount: res.featureCount,
            totalAreaHa: totalHa,
            geoJsonData: res.data
          };

          onAddLayer(newLayer);
          totalCount += res.featureCount;
        });

        setSuccessMsg(`Berhasil mengimpor ${results.length} lapisan (${totalCount} fitur) dari berkas HTML dengan simbologi bawaan qgis2web!`);
      } else {
        const geojson = parseQgisJsToGeoJSON(text, cleanName);
        const totalHa = geojson.features.reduce((acc, f) => acc + (f.properties.luas_ha || 0), 0);
        const style = geojson.extractedStyle;

        const newLayer: LayerConfig = {
          id: `imported-${Date.now()}`,
          name: layerNameInput || cleanName || 'Lapisan QGIS Export',
          visible: true,
          color: style?.color || layerColor,
          fillColor: style?.fillColor || style?.color || layerColor,
          opacity: style?.opacity ?? 0.9,
          fillOpacity: style?.fillOpacity ?? 0.6,
          type: 'polygon',
          qgisSource: `File: ${file.name} (qgis2web)`,
          featureCount: geojson.features.length,
          totalAreaHa: totalHa,
          geoJsonData: geojson
        };

        onAddLayer(newLayer);
        setSuccessMsg(`Berhasil mengimpor ${geojson.features.length} fitur dari ${file.name}!`);
      }

      setTimeout(() => {
        onClose();
      }, 1400);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal membaca berkas export QGIS/HTML.');
    } finally {
      setLoading(false);
    }
  };

  // Handle ZIP file upload containing qgis2web folder
  const handleZipUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const results: QgisImportResult[] = await parseQgisZipFile(file);
      let countAdded = 0;

      results.forEach((res, i) => {
        const totalHa = res.data.features.reduce((acc, f) => acc + (f.properties.luas_ha || 0), 0);
        const style = res.extractedStyle || res.data.extractedStyle;

        const newLayer: LayerConfig = {
          id: `imported-zip-${Date.now()}-${i}`,
          name: res.layerName || `Layer QGIS ${i + 1}`,
          visible: true,
          color: style?.color || layerColor,
          fillColor: style?.fillColor || style?.color || layerColor,
          opacity: style?.opacity ?? 0.9,
          fillOpacity: style?.fillOpacity ?? 0.6,
          type: 'polygon',
          qgisSource: `ZIP: ${file.name} / ${res.layerName}`,
          featureCount: res.featureCount,
          totalAreaHa: totalHa,
          geoJsonData: res.data
        };
        onAddLayer(newLayer);
        countAdded += res.featureCount;
      });

      setSuccessMsg(`Berhasil membaca arsip qgis2web! Ditambahkan ${results.length} lapisan (${countAdded} fitur) dengan simbologi otomatis.`);
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal mengekstrak berkas ZIP qgis2web.');
    } finally {
      setLoading(false);
    }
  };

  // Handle direct snippet parsing
  const handleParseSnippet = () => {
    if (!snippetCode.trim()) {
      setErrorMsg('Teks kode JS qgis2web tidak boleh kosong');
      return;
    }

    setLoading(true);
    setErrorMsg(null);

    try {
      const geojson = parseQgisJsToGeoJSON(snippetCode, layerNameInput);
      const totalHa = geojson.features.reduce((acc, f) => acc + (f.properties.luas_ha || 0), 0);

      const newLayer: LayerConfig = {
        id: `imported-snippet-${Date.now()}`,
        name: layerNameInput || 'QGIS Export Snippet',
        visible: true,
        color: layerColor,
        fillColor: layerColor,
        opacity: 0.9,
        fillOpacity: 0.6,
        type: 'polygon',
        qgisSource: 'Hasil Salin Kode JS qgis2web',
        featureCount: geojson.features.length,
        totalAreaHa: totalHa,
        geoJsonData: geojson
      };

      onAddLayer(newLayer);
      setSuccessMsg(`Berhasil membaca ${geojson.features.length} fitur dari kode qgis2web!`);
      setTimeout(() => {
        onClose();
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message || 'Format kode JS tidak valid.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800 bg-slate-900/60">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <Layers className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Integrasi Hasil Export QGIS (qgis2web)
              </h2>
              <p className="text-xs text-slate-400">
                Impor berkas lapisan GeoJSON, JS qgis2web, atau folder ZIP dari QGIS.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Info Banner explaining qgis2web */}
        <div className="bg-emerald-950/40 border-b border-emerald-800/40 px-5 py-3 flex items-start gap-3">
          <Info className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <p className="text-xs text-emerald-200 leading-relaxed">
            <strong className="text-white font-semibold">Petunjuk Plugin QGIS qgis2web:</strong> Di QGIS, pilih menu <code className="bg-slate-800 px-1.5 py-0.5 rounded text-emerald-300 font-mono">Web &gt; qgis2web &gt; Create web map</code>. Pilih format Leaflet, klik <em>Export</em>, lalu unggah berkas JS/GeoJSON atau ZIP hasil export ke sini.
          </p>
        </div>

        {/* Modal Tabs */}
        <div className="flex border-b border-slate-800 px-5 pt-3 gap-2 bg-slate-950/40">
          <button
            onClick={() => setActiveTab('upload')}
            className={`px-4 py-2.5 rounded-t-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
              activeTab === 'upload'
                ? 'bg-slate-900 text-emerald-400 border-t-2 border-emerald-500'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileUp className="w-4 h-4" />
            <span>Unggah Berkas (.html / .geojson / .js)</span>
          </button>
          <button
            onClick={() => setActiveTab('zip')}
            className={`px-4 py-2.5 rounded-t-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
              activeTab === 'zip'
                ? 'bg-slate-900 text-emerald-400 border-t-2 border-emerald-500'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileArchive className="w-4 h-4" />
            <span>Unggah Folder ZIP qgis2web</span>
          </button>
          <button
            onClick={() => setActiveTab('snippet')}
            className={`px-4 py-2.5 rounded-t-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
              activeTab === 'snippet'
                ? 'bg-slate-900 text-emerald-400 border-t-2 border-emerald-500'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileCode className="w-4 h-4" />
            <span>Salin Kode JS qgis2web</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {!isAdmin ? (
            <div className="p-8 text-center bg-slate-950/80 border border-slate-800 rounded-2xl my-4 space-y-4">
              <div className="w-14 h-14 bg-amber-500/20 border border-amber-500/30 text-amber-400 rounded-2xl flex items-center justify-center mx-auto shadow-xl">
                <Lock className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-white">Modul Impor Spatial Terkunci</h3>
                <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                  Pengunjung publik hanya dapat melihat peta. Untuk melakukan impor berkas QGIS, Shapefile (.shp), atau GeoJSON, Anda harus masuk dengan <strong>Akun Administrator Terdaftar</strong>.
                </p>
              </div>

              <button
                onClick={() => {
                  onClose();
                  if (onOpenAdminLogin) onOpenAdminLogin();
                }}
                className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-amber-950/50 inline-flex items-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Login Akun Admin Resmi</span>
              </button>
            </div>
          ) : (
            <>
              {/* Common Layer Config Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pb-3 border-b border-slate-800">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Nama Layer di Peta</label>
              <input
                type="text"
                value={layerNameInput}
                onChange={(e) => setLayerNameInput(e.target.value)}
                placeholder="misal: Cetak Sawah Subang 2024"
                className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">Warna Poligon</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={layerColor}
                  onChange={(e) => setLayerColor(e.target.value)}
                  className="w-10 h-8 bg-transparent cursor-pointer rounded overflow-hidden"
                />
                <span className="text-xs font-mono text-slate-400 uppercase">{layerColor}</span>
              </div>
            </div>
          </div>

          {/* TAB 1: Single JS/HTML/GeoJSON Upload */}
          {activeTab === 'upload' && (
            <div className="space-y-3">
              <label className="border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors bg-slate-950/40">
                <FileUp className="w-10 h-10 text-emerald-400 mb-2" />
                <p className="text-sm font-semibold text-white mb-1">Pilih atau Seret Berkas QGIS Export / HTML</p>
                <p className="text-xs text-slate-400 text-center max-w-sm leading-relaxed">
                  Format yang didukung: <code className="text-emerald-300 font-mono">index.html</code>, <code className="text-emerald-300 font-mono">.geojson</code>, <code className="text-emerald-300 font-mono">.json</code>, atau <code className="text-emerald-300 font-mono">cetak_sawah.js</code> hasil export qgis2web.
                </p>
                <span className="mt-2 text-[11px] text-amber-300/90 font-medium bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>Simbologi &amp; warna bawaan QGIS dari berkas HTML akan dipertahankan secara otomatis!</span>
                </span>
                <input
                  type="file"
                  accept=".html,.htm,.geojson,.json,.js"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {/* TAB 2: ZIP Upload */}
          {activeTab === 'zip' && (
            <div className="space-y-3">
              <label className="border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-2xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors bg-slate-950/40">
                <FileArchive className="w-10 h-10 text-emerald-400 mb-2" />
                <p className="text-sm font-semibold text-white mb-1">Pilih Berkas Arsip ZIP QGIS</p>
                <p className="text-xs text-slate-400 text-center max-w-sm">
                  Unggah langsung seluruh folder hasil kompresi export plugin qgis2web (.zip)
                </p>
                <input
                  type="file"
                  accept=".zip"
                  onChange={handleZipUpload}
                  className="hidden"
                />
              </label>
            </div>
          )}

          {/* TAB 3: Snippet Code */}
          {activeTab === 'snippet' && (
            <div className="space-y-3">
              <label className="block text-xs font-medium text-slate-300">
                Salin Kode Variabel JS dari folder <code className="text-emerald-300 font-mono">layers/*.js</code> qgis2web:
              </label>
              <textarea
                rows={8}
                value={snippetCode}
                onChange={(e) => setSnippetCode(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl p-3 font-mono text-xs text-emerald-400 focus:outline-none focus:border-emerald-500"
                placeholder="var json_cetak_sawah_1 = { ... };"
              />
              <button
                onClick={handleParseSnippet}
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 px-4 rounded-xl text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Proses Kode qgis2web &amp; Tambah ke Peta</span>
              </button>
            </div>
          )}

          {/* Error Message */}
          {errorMsg && (
            <div className="bg-rose-950/80 border border-rose-800 text-rose-200 px-4 py-3 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Success Message */}
          {successMsg && (
            <div className="bg-emerald-950/80 border border-emerald-800 text-emerald-200 px-4 py-3 rounded-xl text-xs flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/80 flex items-center justify-between">
          <p className="text-[11px] text-slate-400">
            Dukungan Penuh Format: QGIS 3.x, qgis2web Plugin, EPSG:4326 (WGS 84)
          </p>
          <button
            onClick={onClose}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useRef } from 'react';
import { 
  Upload, 
  FileCode, 
  FileArchive, 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  Info, 
  FileText, 
  Layers, 
  Palette, 
  MapPin, 
  HardDriveUpload, 
  ArrowRight,
  HelpCircle,
  Eye,
  EyeOff,
  RefreshCw,
  Sliders,
  Check,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  RotateCcw
} from 'lucide-react';
import { LayerConfig, GeoJSONCollection, CategoryStyle } from '../types/gis';
import { parseQgisJsToGeoJSON, parseQgisHtmlToGeoJSON, parseQgisZipFile, parseSingleShpFile, calculateGeoJSONBounds } from '../utils/qgisParser';
import { sampleQgis2webJsSnippet, sampleCetakSawahData, sampleSaluranIrigasiData, samplePompanisasiData } from '../data/sampleCetakSawah';
import { extractAttributeCategories, DISTINCT_PALETTE } from '../utils/symbology';

interface FileUploadPanelProps {
  layers?: LayerConfig[];
  onAddLayer: (layer: LayerConfig) => void;
  onReplaceLayer?: (layerId: string, newLayer: LayerConfig) => void;
  onDeleteLayer?: (layerId: string) => void;
  onResetLayers?: () => void;
  onToggleLayer?: (layerId: string) => void;
  onToggleAllSampleLayers?: (show: boolean) => void;
  onNavigateToMap?: () => void;
  isAdmin?: boolean;
  onOpenAdminLogin?: () => void;
}

export const FileUploadPanel: React.FC<FileUploadPanelProps> = ({
  layers = [],
  onAddLayer,
  onReplaceLayer,
  onDeleteLayer,
  onResetLayers,
  onToggleLayer,
  onToggleAllSampleLayers,
  onNavigateToMap,
  isAdmin = false,
  onOpenAdminLogin
}) => {
  const [activeMode, setActiveMode] = useState<'upload' | 'zip' | 'paste' | 'sample'>('upload');
  const [dragActive, setDragActive] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Layer Configuration & Target Action State
  const [targetAction, setTargetAction] = useState<string>('create'); // 'create' or layerId
  const [layerName, setLayerName] = useState<string>('');
  const [layerColor, setLayerColor] = useState<string>('#10b981');
  const [layerOpacity, setLayerOpacity] = useState<number>(0.6);
  const [layerType, setLayerType] = useState<'polygon' | 'line' | 'point'>('polygon');

  // Preview Parsed State
  const [parsedGeoJSON, setParsedGeoJSON] = useState<GeoJSONCollection | null>(null);
  const [parsedFileName, setParsedFileName] = useState<string>('');
  const [detectedFields, setDetectedFields] = useState<string[]>([]);
  const [rawSnippetCode, setRawSnippetCode] = useState<string>(sampleQgis2webJsSnippet);

  // Attribute Symbology State
  const [enableAttrSymbology, setEnableAttrSymbology] = useState<boolean>(true);
  const [selectedSymbologyField, setSelectedSymbologyField] = useState<string>('');
  const [attrCategories, setAttrCategories] = useState<CategoryStyle[]>([]);

  // Update symbology categories when parsed GeoJSON changes
  React.useEffect(() => {
    if (parsedGeoJSON && detectedFields.length > 0) {
      const defaultF = detectedFields.includes('status_cetak_sawah')
        ? 'status_cetak_sawah'
        : (detectedFields.includes('kecamatan') ? 'kecamatan' : detectedFields[0]);

      setSelectedSymbologyField(defaultF);
      const cats = extractAttributeCategories(parsedGeoJSON.features, defaultF);
      setAttrCategories(cats);
      setEnableAttrSymbology(cats.length > 0);
    }
  }, [parsedGeoJSON, detectedFields]);

  const handleSymbologyFieldChange = (field: string) => {
    setSelectedSymbologyField(field);
    if (parsedGeoJSON && field) {
      const cats = extractAttributeCategories(parsedGeoJSON.features, field);
      setAttrCategories(cats);
    } else {
      setAttrCategories([]);
    }
  };

  const handleCategoryChange = (index: number, key: keyof CategoryStyle, val: string) => {
    setAttrCategories((prev) =>
      prev.map((cat, i) => {
        if (i === index) {
          if (key === 'color') return { ...cat, color: val, fillColor: val };
          return { ...cat, [key]: val };
        }
        return cat;
      })
    );
  };

  const handleRandomizeAttrColors = () => {
    const shuffled = [...DISTINCT_PALETTE].sort(() => Math.random() - 0.5);
    setAttrCategories((prev) =>
      prev.map((cat, idx) => {
        const col = shuffled[idx % shuffled.length];
        return { ...cat, color: col, fillColor: col };
      })
    );
  };

  const fileInputRef = useRef<HTMLInputElement>(null);
  const zipInputRef = useRef<HTMLInputElement>(null);

  // Drag & Drop Handlers
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      if (file.name.endsWith('.zip')) {
        await processZipFile(file);
      } else {
        await processSingleFile(file);
      }
    }
  };

  // Single File (.html, .htm, .geojson, .json, .js, .shp)
  const processSingleFile = async (file: File) => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      let geojson: GeoJSONCollection;
      const cleanName = file.name.replace(/\.(geojson|json|js|shp|html|htm)$/i, '');
      const isHtml = /\.(html|htm)$/i.test(file.name);

      if (file.name.toLowerCase().endsWith('.shp')) {
        const arrayBuffer = await file.arrayBuffer();
        geojson = parseSingleShpFile(arrayBuffer, cleanName);
      } else if (isHtml) {
        const text = await file.text();
        const htmlResults = parseQgisHtmlToGeoJSON(text, cleanName);
        if (htmlResults && htmlResults.length > 0) {
          geojson = htmlResults[0].data;
          const style = htmlResults[0].extractedStyle || geojson.extractedStyle;
          if (style?.color || style?.fillColor) {
            setLayerColor(style.fillColor || style.color || '#10b981');
            if (style.fillOpacity) setLayerOpacity(style.fillOpacity);
          }
        } else {
          throw new Error('Tidak dapat mengekstrak layer dari berkas HTML.');
        }
      } else {
        const text = await file.text();
        geojson = parseQgisJsToGeoJSON(text, cleanName);
        const style = geojson.extractedStyle;
        if (style?.color || style?.fillColor) {
          setLayerColor(style.fillColor || style.color || '#10b981');
          if (style.fillOpacity) setLayerOpacity(style.fillOpacity);
        }
      }

      if (!geojson.features || geojson.features.length === 0) {
        throw new Error('Berkas ini tidak memiliki fitur geometri spatial yang valid.');
      }

      // Auto-detect geometry type
      const firstGeom = geojson.features[0]?.geometry?.type || 'Polygon';
      let autoType: 'polygon' | 'line' | 'point' = 'polygon';
      if (firstGeom.includes('Line')) autoType = 'line';
      if (firstGeom.includes('Point')) autoType = 'point';

      setLayerType(autoType);
      setParsedGeoJSON(geojson);
      setParsedFileName(file.name);
      setLayerName(cleanName.replace(/_/g, ' ').toUpperCase());

      // Extract field list
      const fields = geojson.features[0]?.properties ? Object.keys(geojson.features[0].properties) : [];
      setDetectedFields(fields);

      setSuccessMsg(`Berkas "${file.name}" berhasil diurai! Ditemukan ${geojson.features.length} fitur data. ${isHtml ? ' (Simbologi HTML qgis2web berhasil diterapkan)' : ''}`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Format berkas tidak didukung atau rusak.');
      setParsedGeoJSON(null);
    } finally {
      setLoading(false);
    }
  };

  // ZIP File (QGIS export folder or Shapefile ZIP)
  const processZipFile = async (file: File) => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const results = await parseQgisZipFile(file);
      if (results.length > 0) {
        const first = results[0];
        setParsedGeoJSON(first.data);
        setParsedFileName(file.name);
        setLayerName(first.layerName || 'Layer QGIS / SHP');
        setDetectedFields(first.detectedFields || []);

        const style = first.extractedStyle || first.data.extractedStyle;
        if (style?.color || style?.fillColor) {
          setLayerColor(style.fillColor || style.color || '#10b981');
          if (style.fillOpacity) setLayerOpacity(style.fillOpacity);
        }

        setSuccessMsg(`Arsip ZIP Shapefile/QGIS "${file.name}" berhasil diekstrak! Ditemukan ${results.length} lapisan data dengan simbologi bawaan.`);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Gagal mengekstrak berkas ZIP Shapefile / QGIS.');
      setParsedGeoJSON(null);
    } finally {
      setLoading(false);
    }
  };

  // Handle snippet code parse
  const handleParseSnippet = () => {
    if (!rawSnippetCode.trim()) {
      setErrorMsg('Kode JS qgis2web tidak boleh kosong');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const geojson = parseQgisJsToGeoJSON(rawSnippetCode, 'Salinan_QGIS_2web');
      setParsedGeoJSON(geojson);
      setParsedFileName('Kode_qgis2web.js');
      setLayerName('Hasil Ekspor Kode qgis2web');

      const fields = geojson.features[0]?.properties ? Object.keys(geojson.features[0].properties) : [];
      setDetectedFields(fields);

      setSuccessMsg(`Kode JS berhasil diurai! Ditemukan ${geojson.features.length} fitur data.`);
    } catch (err: any) {
      setErrorMsg(err.message || 'Format kode JS qgis2web tidak valid.');
      setParsedGeoJSON(null);
    } finally {
      setLoading(false);
    }
  };

  // Add or Replace current parsed GeoJSON layer on map
  const handleAddToMap = () => {
    if (!parsedGeoJSON) {
      setErrorMsg('Silakan unggah atau pilih berkas terlebih dahulu');
      return;
    }

    const totalHa = parsedGeoJSON.features.reduce((acc, f) => acc + (f.properties.luas_ha || 0), 0);

    const newLayer: LayerConfig = {
      id: targetAction !== 'create' ? targetAction : `uploaded-${Date.now()}`,
      name: layerName || 'Lapisan Spatial Unggahan',
      visible: true,
      color: layerColor,
      fillColor: layerColor,
      opacity: 0.9,
      fillOpacity: layerOpacity,
      type: layerType,
      qgisSource: `Berkas: ${parsedFileName}`,
      featureCount: parsedGeoJSON.features.length,
      totalAreaHa: totalHa,
      geoJsonData: parsedGeoJSON,
      attributeSymbology: enableAttrSymbology && selectedSymbologyField && attrCategories.length > 0 ? {
        enabled: true,
        field: selectedSymbologyField,
        categories: attrCategories
      } : undefined
    };

    if (targetAction !== 'create' && onReplaceLayer) {
      onReplaceLayer(targetAction, newLayer);
      setSuccessMsg(`Lapisan berhasil DIREPLACE dengan data baru dari berkas "${parsedFileName}"!`);
    } else {
      onAddLayer(newLayer);
      setSuccessMsg(`Lapisan baru "${newLayer.name}" berhasil ditambahkan ke Peta GIS!`);
    }

    if (onNavigateToMap) {
      setTimeout(() => {
        onNavigateToMap();
      }, 1000);
    }
  };

  // Quick load sample dataset
  const handleLoadSample = (type: 'cetak_sawah' | 'irigasi' | 'pompa') => {
    let dataset: GeoJSONCollection;
    let name: string;
    let color: string;
    let geomType: 'polygon' | 'line' | 'point';

    if (type === 'cetak_sawah') {
      dataset = sampleCetakSawahData;
      name = 'Lahan Cetak Sawah Subang 2024';
      color = '#10b981';
      geomType = 'polygon';
    } else if (type === 'irigasi') {
      dataset = sampleSaluranIrigasiData;
      name = 'Jaringan Saluran Sekunder Irigasi';
      color = '#06b6d4';
      geomType = 'line';
    } else {
      dataset = samplePompanisasiData;
      name = 'Titik Pompa & Embung Desa';
      color = '#f59e0b';
      geomType = 'point';
    }

    setParsedGeoJSON(dataset);
    setParsedFileName(`contoh_${type}.geojson`);
    setLayerName(name);
    setLayerColor(color);
    setLayerType(geomType);

    const fields = dataset.features[0]?.properties ? Object.keys(dataset.features[0].properties) : [];
    setDetectedFields(fields);
    setSuccessMsg(`Data contoh "${name}" siap ditambahkan ke Peta.`);
  };

  const featureCount = parsedGeoJSON?.features?.length || 0;
  const totalHa = parsedGeoJSON?.features?.reduce((acc, f) => acc + (f.properties.luas_ha || 0), 0) || 0;
  const bounds = parsedGeoJSON ? calculateGeoJSONBounds(parsedGeoJSON) : null;

  return (
    <div className="w-full max-w-6xl mx-auto p-4 sm:p-6 space-y-6 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 border border-slate-700/80 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 opacity-10 pointer-events-none">
          <HardDriveUpload className="w-64 h-64 text-emerald-400" />
        </div>
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-3">
              <Layers className="w-3.5 h-3.5" />
              <span>Modul GIS Spatial Uploader</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
              Panel Unggah Berkas Peta &amp; Ekspor QGIS (qgis2web &amp; SHP)
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl leading-relaxed">
              Unggah langsung berkas Shapefile (.shp), GeoJSON, atau hasil ekspor plugin <strong>qgis2web</strong>.
            </p>

            <div className="mt-3 inline-flex items-center gap-2 text-[11px] text-emerald-300 font-mono bg-slate-950/80 border border-emerald-800/80 px-3 py-1.5 rounded-xl shadow-inner">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Otomatis Tersimpan Permanen di Penyimpanan Browser (IndexedDB)</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => handleLoadSample('cetak_sawah')}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-emerald-400" />
              <span>Gunakan Data Contoh</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Upload Controls */}
        <div className="lg:col-span-7 space-y-5">
          {!isAdmin ? (
            <div className="bg-slate-900 border border-amber-500/40 rounded-2xl p-8 text-center space-y-4 shadow-2xl relative overflow-hidden">
              <div className="w-16 h-16 bg-amber-500/20 border border-amber-500/40 text-amber-400 rounded-2xl flex items-center justify-center mx-auto shadow-lg">
                <Lock className="w-8 h-8" />
              </div>

              <div className="space-y-2 max-w-md mx-auto">
                <h3 className="text-lg font-extrabold text-white">Unggah &amp; Impor Berkas Spatial Dibatasi</h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Untuk keamanan dan integritas data GIS Cetak Sawah Kab. PALI, fitur mengunggah, mengganti, dan memperbarui berkas <strong>Shapefile (.shp)</strong>, <strong>GeoJSON</strong>, atau <strong>qgis2web</strong> hanya dapat dilakukan oleh <strong>Administrator Terdaftar</strong>.
                </p>
              </div>

              <div className="pt-2">
                <button
                  onClick={onOpenAdminLogin}
                  className="px-6 py-3 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-bold transition-all shadow-xl shadow-amber-950/60 inline-flex items-center gap-2 cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Login Akun Administrator Resmi</span>
                </button>
              </div>

              <div className="pt-3 border-t border-slate-800/80 text-[11px] text-slate-400 font-mono">
                Pengunjung publik tetap dapat melihat peta, analisis, dan tabel bidang secara lengkap.
              </div>
            </div>
          ) : (
            <>
              {/* Tabs */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-1.5 flex gap-1 shadow-lg">
            <button
              onClick={() => setActiveMode('upload')}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeMode === 'upload'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Upload className="w-4 h-4" />
              <span>Berkas HTML / GeoJSON / JS</span>
            </button>

            <button
              onClick={() => setActiveMode('zip')}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeMode === 'zip'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <FileArchive className="w-4 h-4" />
              <span>Folder ZIP QGIS</span>
            </button>

            <button
              onClick={() => setActiveMode('paste')}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                activeMode === 'paste'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <FileCode className="w-4 h-4" />
              <span>Salin Kode JS</span>
            </button>
          </div>

          {/* Mode 1: Drag & Drop Single File */}
          {activeMode === 'upload' && (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-8 sm:p-10 text-center transition-all flex flex-col items-center justify-center bg-slate-900/60 shadow-xl ${
                dragActive
                  ? 'border-emerald-500 bg-emerald-950/20 scale-[1.01]'
                  : 'border-slate-700/80 hover:border-emerald-500/70'
              }`}
            >
              <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 mb-4 shadow-lg">
                <HardDriveUpload className="w-10 h-10 animate-bounce" />
              </div>
              <h3 className="text-base font-bold text-white mb-1">
                Seret &amp; Lepaskan Berkas Spatial / HTML qgis2web
              </h3>
              <p className="text-xs text-slate-400 max-w-md mb-3 leading-relaxed">
                Mendukung berkas <code className="text-emerald-300 font-mono bg-slate-800 px-1.5 py-0.5 rounded">index.html</code> (qgis2web), <code className="text-emerald-300 font-mono bg-slate-800 px-1.5 py-0.5 rounded">.shp</code>, <code className="text-emerald-300 font-mono bg-slate-800 px-1.5 py-0.5 rounded">.geojson</code>, <code className="text-emerald-300 font-mono bg-slate-800 px-1.5 py-0.5 rounded">.json</code>, atau <code className="text-emerald-300 font-mono bg-slate-800 px-1.5 py-0.5 rounded">*.js</code>.
              </p>
              
              <div className="mb-5 inline-flex items-center gap-1.5 px-3 py-1 bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px] rounded-full font-medium">
                <Palette className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>Simbologi &amp; skema warna bawaan dari QGIS/qgis2web otomatis diterapkan ke peta!</span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept=".html,.htm,.geojson,.json,.js,.shp"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) processSingleFile(f);
                }}
                className="hidden"
              />

              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
                className="px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-emerald-950/50 flex items-center gap-2 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>Pilih Berkas dari Komputer</span>
              </button>
            </div>
          )}

          {/* Mode 2: ZIP File Upload */}
          {activeMode === 'zip' && (
            <div
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-8 sm:p-10 text-center transition-all flex flex-col items-center justify-center bg-slate-900/60 shadow-xl ${
                dragActive
                  ? 'border-emerald-500 bg-emerald-950/20 scale-[1.01]'
                  : 'border-slate-700/80 hover:border-emerald-500/70'
              }`}
            >
              <div className="p-4 rounded-2xl bg-teal-500/10 border border-teal-500/20 text-teal-400 mb-4 shadow-lg">
                <FileArchive className="w-10 h-10" />
              </div>
              <h3 className="text-base font-bold text-white mb-1">
                Unggah Arsip Kompresi ZIP qgis2web
              </h3>
              <p className="text-xs text-slate-400 max-w-md mb-5 leading-relaxed">
                Pilih berkas <code className="text-teal-300 font-mono bg-slate-800 px-1.5 py-0.5 rounded">.zip</code> hasil kompresi langsung dari folder ekspor plugin QGIS qgis2web. Sistem akan mengekstrak semua layer secara otomatis.
              </p>

              <input
                ref={zipInputRef}
                type="file"
                accept=".zip"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) processZipFile(f);
                }}
                className="hidden"
              />

              <button
                onClick={() => zipInputRef.current?.click()}
                disabled={loading}
                className="px-6 py-3 bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-teal-950/50 flex items-center gap-2 cursor-pointer"
              >
                <FileArchive className="w-4 h-4" />
                <span>Pilih Berkas ZIP qgis2web</span>
              </button>
            </div>
          )}

          {/* Mode 3: Salin Kode JS */}
          {activeMode === 'paste' && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
              <div>
                <label className="block text-xs font-bold text-slate-200 mb-1 flex items-center gap-1.5">
                  <FileCode className="w-4 h-4 text-emerald-400" />
                  <span>Salin Teks Variabel JS dari qgis2web:</span>
                </label>
                <p className="text-[11px] text-slate-400 mb-2">
                  Buka berkas di dalam folder <code className="bg-slate-950 px-1 py-0.5 rounded text-emerald-300 font-mono">qgis2web/layers/cetak_sawah_1.js</code>, lalu tempel kodenya di bawah ini:
                </p>
                <textarea
                  rows={8}
                  value={rawSnippetCode}
                  onChange={(e) => setRawSnippetCode(e.target.value)}
                  placeholder="var json_cetak_sawah_1 = { ... };"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 font-mono text-xs text-emerald-400 focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>

              <button
                onClick={handleParseSnippet}
                disabled={loading}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl transition-all shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>Proses Kode JS &amp; Ekstrak GeoJSON</span>
              </button>
            </div>
          )}

          {/* Preset Sample Quick Load Buttons */}
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 space-y-3">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Atau Coba Unggah Data Contoh Sawah:</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                onClick={() => handleLoadSample('cetak_sawah')}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-emerald-500/50 rounded-xl text-left transition-all cursor-pointer group"
              >
                <div className="text-xs font-bold text-emerald-400 group-hover:text-emerald-300 flex items-center justify-between">
                  <span>Cetak Sawah</span>
                  <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">Vector Poligon Subang</p>
              </button>

              <button
                onClick={() => handleLoadSample('irigasi')}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-cyan-500/50 rounded-xl text-left transition-all cursor-pointer group"
              >
                <div className="text-xs font-bold text-cyan-400 group-hover:text-cyan-300 flex items-center justify-between">
                  <span>Saluran Irigasi</span>
                  <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">Vector Garis Primer</p>
              </button>

              <button
                onClick={() => handleLoadSample('pompa')}
                className="p-3 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-amber-500/50 rounded-xl text-left transition-all cursor-pointer group"
              >
                <div className="text-xs font-bold text-amber-400 group-hover:text-amber-300 flex items-center justify-between">
                  <span>Pompanisasi</span>
                  <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                <p className="text-[10px] text-slate-400 mt-0.5">Vector Titik Embung</p>
              </button>
            </div>
          </div>
            </>
          )}
        </div>

        {/* Right Column: Configuration & Preview Inspector */}
        <div className="lg:col-span-5 space-y-5">
          {/* Status Messages */}
          {errorMsg && (
            <div className="bg-rose-950/80 border border-rose-800 text-rose-200 p-4 rounded-2xl text-xs flex items-start gap-3 shadow-lg animate-in fade-in">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-rose-300 mb-0.5">Gagal Menganalisis Berkas</p>
                <p>{errorMsg}</p>
              </div>
            </div>
          )}

          {successMsg && (
            <div className="bg-emerald-950/80 border border-emerald-800 text-emerald-200 p-4 rounded-2xl text-xs flex items-start gap-3 shadow-lg animate-in fade-in">
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-emerald-300 mb-0.5">Status Penguraian Berkas</p>
                <p>{successMsg}</p>
              </div>
            </div>
          )}

          {/* Layer Customization & Metadata Card */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-extrabold text-sm text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400" />
                <span>Pengaturan Lapisan Peta</span>
              </h3>
              {parsedGeoJSON && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-800 text-emerald-400 font-bold">
                  Siap Impor
                </span>
              )}
            </div>

            {/* Inputs */}
            <div className="space-y-3">
              {/* Action Mode Target (Create vs Replace) */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center justify-between">
                  <span>Tindakan Terhadap Peta</span>
                  {isAdmin && <span className="text-[10px] text-amber-400 font-bold font-mono">Akses Admin Edit</span>}
                </label>
                <select
                  value={targetAction}
                  onChange={(e) => {
                    setTargetAction(e.target.value);
                    if (e.target.value !== 'create') {
                      const selected = layers.find(l => l.id === e.target.value);
                      if (selected) {
                        setLayerName(selected.name);
                        setLayerColor(selected.color || '#10b981');
                        setLayerType(selected.type);
                      }
                    }
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-medium"
                >
                  <option value="create">+ Tambah Sebagai Lapisan/Layer Baru</option>
                  {layers.map((l) => (
                    <option key={l.id} value={l.id}>
                      🔄 Replace / Ganti Layer: {l.name} ({l.featureCount} fitur)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nama Lapisan / Layer
                </label>
                <input
                  type="text"
                  value={layerName}
                  onChange={(e) => setLayerName(e.target.value)}
                  placeholder="Misal: Lahan Cetak Sawah Subang 2024"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 transition-colors"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1 flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Warna Geometri</span>
                  </label>
                  <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl p-1.5">
                    <input
                      type="color"
                      value={layerColor}
                      onChange={(e) => setLayerColor(e.target.value)}
                      className="w-8 h-7 bg-transparent rounded cursor-pointer border-0"
                    />
                    <span className="text-xs font-mono text-slate-300 uppercase font-semibold">{layerColor}</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Tipe Geometri
                  </label>
                  <select
                    value={layerType}
                    onChange={(e) => setLayerType(e.target.value as any)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="polygon">Poligon (Sawah/Lahan)</option>
                    <option value="line">Garis (Saluran Irigasi)</option>
                    <option value="point">Titik (Pompa/Embung)</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-slate-300 mb-1 font-semibold">
                  <span>Transparansi (Opacity):</span>
                  <span className="font-mono text-emerald-400">{Math.round(layerOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.05"
                  value={layerOpacity}
                  onChange={(e) => setLayerOpacity(parseFloat(e.target.value))}
                  className="w-full accent-emerald-500 bg-slate-950 h-1.5 rounded-lg cursor-pointer"
                />
              </div>
            </div>

            {/* Features & Metadata Summary */}
            {parsedGeoJSON ? (
              <div className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                <h4 className="text-xs font-bold text-slate-200 border-b border-slate-800/80 pb-2 flex items-center justify-between">
                  <span>Inspektor Berkas Spatial</span>
                  <span className="text-[10px] text-slate-400 font-normal">{parsedFileName}</span>
                </h4>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Jumlah Fitur</p>
                    <p className="text-sm font-extrabold text-white mt-0.5">{featureCount} Bidang</p>
                  </div>

                  <div className="bg-slate-900 p-2.5 rounded-lg border border-slate-800">
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Total Luas</p>
                    <p className="text-sm font-extrabold text-emerald-400 mt-0.5">{totalHa.toFixed(2)} Ha</p>
                  </div>
                </div>

                {/* Detected Property Columns */}
                {detectedFields.length > 0 && (
                  <div>
                    <p className="text-[11px] font-semibold text-slate-400 mb-1.5">
                      Atribut Kolom Terdeteksi:
                    </p>
                    <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto pr-1">
                      {detectedFields.map((field, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-[10px] font-mono text-slate-300"
                        >
                          {field}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Attribute Symbology Configuration Section */}
                {detectedFields.length > 0 && (
                  <div className="border-t border-slate-800 pt-3 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                        <Palette className="w-4 h-4 text-amber-400" />
                        <span>Simbologi Berdasarkan Atribut</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setEnableAttrSymbology(!enableAttrSymbology)}
                        className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-all cursor-pointer ${
                          enableAttrSymbology
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}
                      >
                        {enableAttrSymbology ? '✓ Aktif (Kategori)' : 'Standar Single Color'}
                      </button>
                    </div>

                    {enableAttrSymbology && (
                      <div className="space-y-3 bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                            Pilih Kolom Atribut untuk Warna &amp; Teks Legenda:
                          </label>
                          <select
                            value={selectedSymbologyField}
                            onChange={(e) => handleSymbologyFieldChange(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-amber-300 font-semibold focus:outline-none focus:border-amber-500"
                          >
                            {detectedFields.map((field) => (
                              <option key={field} value={field}>
                                📋 {field}
                              </option>
                            ))}
                          </select>
                        </div>

                        {attrCategories.length > 0 && (
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="text-slate-400 font-medium">
                                Kategori Nilai ({attrCategories.length}):
                              </span>
                              <button
                                type="button"
                                onClick={handleRandomizeAttrColors}
                                className="text-[10px] text-cyan-400 hover:text-cyan-300 font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <RefreshCw className="w-3 h-3" />
                                <span>Acak Warna Palette</span>
                              </button>
                            </div>

                            <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                              {attrCategories.map((cat, idx) => (
                                <div
                                  key={cat.value || idx}
                                  className="p-2 bg-slate-950 border border-slate-800 rounded-lg flex items-center gap-2"
                                >
                                  <input
                                    type="color"
                                    value={cat.color || '#10b981'}
                                    onChange={(e) => handleCategoryChange(idx, 'color', e.target.value)}
                                    className="w-6 h-5 bg-transparent cursor-pointer rounded border-0 shrink-0"
                                  />
                                  <span className="text-[10px] font-bold text-slate-200 w-24 truncate shrink-0" title={cat.value}>
                                    {cat.value}
                                  </span>
                                  <input
                                    type="text"
                                    value={cat.label}
                                    onChange={(e) => handleCategoryChange(idx, 'label', e.target.value)}
                                    placeholder="Teks legenda..."
                                    className="flex-1 bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-emerald-300 focus:outline-none focus:border-emerald-500 font-medium"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Bounds preview if available */}
                {bounds && (
                  <div className="text-[10px] text-slate-400 font-mono bg-slate-900 p-2 rounded-lg border border-slate-800 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Bounding Box: [{bounds[0].toFixed(3)}, {bounds[1].toFixed(3)}] s/d [{bounds[2].toFixed(3)}, {bounds[3].toFixed(3)}]</span>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-6 text-center space-y-2">
                <Info className="w-8 h-8 text-slate-600 mx-auto" />
                <p className="text-xs text-slate-400">
                  Belum ada berkas yang dipilih. Seret berkas atau pilih dari sampel di samping.
                </p>
              </div>
            )}

            {/* Primary Submit Button */}
            <button
              onClick={handleAddToMap}
              disabled={!parsedGeoJSON || loading}
              className={`w-full py-3.5 px-4 rounded-xl font-bold text-xs shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer ${
                parsedGeoJSON && !loading
                  ? 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-950/50 scale-[1.01]'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              <Check className="w-4 h-4" />
              <span>Tambahkan Layer ke Peta Spasial GIS</span>
            </button>
          </div>

          {/* Quick Guide */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 text-xs space-y-2">
            <h4 className="font-bold text-slate-300 flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-emerald-400" />
              <span>Petunjuk Ekspor dari QGIS:</span>
            </h4>
            <ol className="list-decimal list-inside text-[11px] text-slate-400 space-y-1 leading-relaxed">
              <li>Di QGIS Desktop, install plugin <code className="text-emerald-300">qgis2web</code>.</li>
              <li>Buka menu <code className="text-emerald-300">Web &gt; qgis2web &gt; Create web map</code>.</li>
              <li>Pilih opsi <code className="text-emerald-300">Export folder</code> dan klik <strong>Export</strong>.</li>
              <li>Unggah berkas <code className="text-emerald-300">.js</code> dari subfolder <code className="text-emerald-300">layers/</code> atau kompres seluruh folder menjadi <code className="text-emerald-300">.zip</code>.</li>
            </ol>
          </div>

          {/* Admin Layer Management Card (Delete & Show/Hide Uploaded / Sample Files) */}
          {isAdmin && (() => {
            const sampleLayers = layers.filter(
              (l) => l.isSample || ['layer-cetak-sawah', 'layer-saluran-irigasi', 'layer-pompanisasi'].includes(l.id)
            );
            const areAllSampleVisible = sampleLayers.length > 0 && sampleLayers.every((l) => l.visible);
            const areAllSampleHidden = sampleLayers.length > 0 && sampleLayers.every((l) => !l.visible);

            return (
              <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-4 space-y-3 shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2 text-amber-300 font-extrabold text-xs">
                    <ShieldCheck className="w-4 h-4 text-amber-400" />
                    <span>Kelola &amp; Hapus File Layer ({layers.length})</span>
                  </div>
                  {onResetLayers && (
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm('Apakah Anda yakin ingin memulihkan seluruh data layer ke sampel awal?')) {
                          onResetLayers();
                        }
                      }}
                      title="Pulihkan Sampel Layer Bawaan"
                      className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3 h-3 text-emerald-400" />
                      <span>Reset Sampel</span>
                    </button>
                  )}
                </div>

                {/* Show / Hide Sample Files Master Control */}
                {sampleLayers.length > 0 && (
                  <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                        <div>
                          <p className="text-xs font-bold text-slate-200">
                            Tampilan File Sampel ({sampleLayers.length} Layer Bawaan)
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Pilihan untuk menampilkan (show) atau menyembunyikan (hide) file sampel pada display peta utama.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onToggleAllSampleLayers?.(true)}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 border ${
                          areAllSampleVisible
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 shadow-md ring-1 ring-emerald-500/30'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                        }`}
                      >
                        <Eye className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Tampilkan Semua Sampel</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleAllSampleLayers?.(false)}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 border ${
                          areAllSampleHidden
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-md ring-1 ring-amber-500/30'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                        }`}
                      >
                        <EyeOff className="w-3.5 h-3.5 text-amber-400" />
                        <span>Sembunyikan Semua Sampel</span>
                      </button>
                    </div>
                  </div>
                )}

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Sebagai Administrator, Anda dapat mengatur visibilitas (tampilkan/sembunyikan di peta utama) serta menghapus berkas layer hasil upload maupun berkas sampel secara permanen.
                </p>

                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                  {layers.length === 0 ? (
                    <p className="text-[11px] text-slate-500 italic py-2 text-center">
                      Belum ada layer di peta.
                    </p>
                  ) : (
                    layers.map((layer) => {
                      const isSample = layer.isSample || ['layer-cetak-sawah', 'layer-saluran-irigasi', 'layer-pompanisasi'].includes(layer.id);
                      return (
                        <div
                          key={layer.id}
                          className={`p-2 rounded-xl border flex items-center justify-between text-xs gap-2 transition-colors ${
                            layer.visible
                              ? 'bg-slate-950 border-slate-800'
                              : 'bg-slate-950/40 border-slate-800/50 opacity-75'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <span
                              className="w-3 h-3 rounded-xs shrink-0 border border-white/30"
                              style={{ backgroundColor: layer.color || '#10b981' }}
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <p className="font-semibold text-slate-200 truncate leading-tight">{layer.name}</p>
                                {isSample && (
                                  <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 shrink-0">
                                    Sampel
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-slate-400 font-mono truncate">
                                {layer.featureCount} fitur • {layer.totalAreaHa > 0 ? `${layer.totalAreaHa.toFixed(1)} Ha` : layer.type}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {/* Show / Hide Toggle Button for individual layer/sample */}
                            {onToggleLayer && (
                              <button
                                type="button"
                                onClick={() => onToggleLayer(layer.id)}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors flex items-center gap-1 cursor-pointer ${
                                  layer.visible
                                    ? 'bg-emerald-950/80 hover:bg-emerald-900 border-emerald-800 text-emerald-300'
                                    : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-400'
                                }`}
                                title={layer.visible ? 'Sembunyikan dari display peta utama' : 'Tampilkan pada display peta utama'}
                              >
                                {layer.visible ? <Eye className="w-3.5 h-3.5 text-emerald-400" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                                <span>{layer.visible ? 'Tampil' : 'Sembunyi'}</span>
                              </button>
                            )}

                            {/* Delete Button */}
                            {onDeleteLayer && (
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Apakah Anda yakin ingin menghapus layer "${layer.name}"?`)) {
                                    onDeleteLayer(layer.id);
                                  }
                                }}
                                className="p-1.5 bg-rose-950/80 hover:bg-rose-900 border border-rose-800 text-rose-300 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                                title="Hapus Layer Permanen"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span className="text-[10px]">Hapus</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};

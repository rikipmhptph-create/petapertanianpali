import React from 'react';
import { Layers, Download, CheckCircle2, Sparkles, Code2, FileCode, ArrowRight, BookOpen } from 'lucide-react';

interface QgisGuideTabProps {
  onOpenImporter: () => void;
}

export const QgisGuideTab: React.FC<QgisGuideTabProps> = ({ onOpenImporter }) => {
  return (
    <div className="p-6 space-y-6 text-slate-100 max-w-5xl mx-auto overflow-y-auto h-full">
      {/* Hero Banner */}
      <div className="bg-gradient-to-r from-emerald-900/60 via-slate-900 to-slate-900 border border-emerald-800/60 p-6 rounded-2xl shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <span className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px] font-mono px-3 py-1 rounded-full font-semibold inline-block">
            PANDUAN EKSPOR GIS QGIS 3.x
          </span>
          <h2 className="text-2xl font-black text-white">
            Cara Menghubungkan Hasil Export QGIS "qgis2web"
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
            Aplikasi ini dirancang khusus untuk membaca langsung keluaran berkas ekspor dari plugin <strong>qgis2web</strong> di QGIS Desktop.
          </p>
        </div>

        <button
          onClick={onOpenImporter}
          className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow-xl transition-all flex items-center gap-2 shrink-0 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Buka Importer qgis2web</span>
        </button>
      </div>

      {/* Step by Step Guide */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Step 1 */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg space-y-3 relative">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 font-extrabold flex items-center justify-center font-mono border border-emerald-500/30">
            1
          </div>
          <h3 className="font-bold text-sm text-white">Siapkan Layer di QGIS</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Buka aplikasi QGIS Desktop, masukkan layer poligon <em>Cetak Sawah</em> atau <em>Bidang Pertanian</em> (format SHP atau GeoJSON). Lengkapi atribut seperti NIB, Nama Petani, Luas Ha, dan Status Irigasi.
          </p>
        </div>

        {/* Step 2 */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg space-y-3 relative">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 font-extrabold flex items-center justify-center font-mono border border-emerald-500/30">
            2
          </div>
          <h3 className="font-bold text-sm text-white">Jalankan Plugin qgis2web</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Pilih menu <code className="bg-slate-950 px-1.5 py-0.5 rounded text-emerald-400 font-mono">Web &gt; qgis2web &gt; Create web map</code>. Pilih opsi <strong>Leaflet</strong>. Centang layer yang ingin diekspor, lalu klik tombol <strong>Export</strong>.
          </p>
        </div>

        {/* Step 3 */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-lg space-y-3 relative">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 font-extrabold flex items-center justify-center font-mono border border-emerald-500/30">
            3
          </div>
          <h3 className="font-bold text-sm text-white">Unggah Hasil Ekspor</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Unggah berkas <code className="bg-slate-950 px-1.5 py-0.5 rounded text-emerald-400 font-mono">.geojson</code>, berkas JavaScript <code className="bg-slate-950 px-1.5 py-0.5 rounded text-emerald-400 font-mono">layers/*.js</code>, atau kompres folder hasil ekspor menjadi <code className="bg-slate-950 px-1.5 py-0.5 rounded text-emerald-400 font-mono">.zip</code> lalu masukkan ke aplikasi ini.
          </p>
        </div>
      </div>

      {/* Code structure explanation box */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <Code2 className="w-4 h-4 text-emerald-400" />
          <span>Struktur Berkas Keluaran qgis2web yang Didukung</span>
        </h3>

        <div className="bg-slate-950 border border-slate-800 p-4 rounded-xl font-mono text-xs text-slate-300 space-y-2">
          <p className="text-emerald-400 font-bold">// Struktur folder standar hasil export QGIS qgis2web:</p>
          <p className="pl-4">├── index.html</p>
          <p className="pl-4">├── <strong className="text-amber-400">layers/</strong></p>
          <p className="pl-8 text-slate-400">├── <strong className="text-emerald-300">cetak_sawah_1.js</strong> <span className="text-slate-500">(berisi variabel var json_cetak_sawah_1 = &#123;...&#125;)</span></p>
          <p className="pl-8 text-slate-400">├── <strong className="text-emerald-300">layers.js</strong></p>
          <p className="pl-4">└── <strong className="text-amber-400">styles/</strong></p>
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Sistem parser otomatis membaca nama kolom atribut seperti <code className="text-emerald-400 font-mono">NIB</code>, <code className="text-emerald-400 font-mono">Nama_Petani</code>, <code className="text-emerald-400 font-mono">Luas_Ha</code>, <code className="text-emerald-400 font-mono">Status</code>, dan <code className="text-emerald-400 font-mono">Irigasi</code> untuk memetakan warna poligon dan membuat grafik statistik secara otomatis.
        </p>
      </div>
    </div>
  );
};

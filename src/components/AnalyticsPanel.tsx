import React from 'react';
import { LayerConfig } from '../types/gis';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, PieChart, Pie, Legend } from 'recharts';
import { Sprout, TrendingUp, Droplets, PieChart as PieIcon, BarChart2, ShieldCheck } from 'lucide-react';

interface AnalyticsPanelProps {
  layers: LayerConfig[];
}

export const AnalyticsPanel: React.FC<AnalyticsPanelProps> = ({ layers }) => {
  // Aggregate polygon features across visible layers
  const polygonLayer = layers.find(l => l.type === 'polygon' && l.visible);
  const features = polygonLayer?.geoJsonData?.features || [];

  // Key KPI calculations
  const totalAreaHa = features.reduce((acc, f) => acc + (f.properties.luas_ha || 0), 0);
  const totalCount = features.length;
  const newCetakSawahHa = features
    .filter(f => f.properties.status_cetak_sawah === 'Cetak Sawah Baru (Terrealisasi)')
    .reduce((acc, f) => acc + (f.properties.luas_ha || 0), 0);

  const totalPotensiPanenTon = features.reduce(
    (acc, f) => acc + (f.properties.luas_ha || 0) * (f.properties.potensi_panen_ton_ha || 0),
    0
  );

  // Group by Kecamatan
  const kecamatanDataMap: Record<string, number> = {};
  features.forEach(f => {
    const kec = f.properties.kecamatan || 'Lainnya';
    kecamatanDataMap[kec] = (kecamatanDataMap[kec] || 0) + (f.properties.luas_ha || 0);
  });

  const kecamatanChartData = Object.keys(kecamatanDataMap).map(kec => ({
    name: kec,
    luas: Number(kecamatanDataMap[kec].toFixed(2))
  }));

  // Group by Jenis Irigasi
  const irigasiDataMap: Record<string, number> = {};
  features.forEach(f => {
    const irg = f.properties.jenis_irigasi || 'Irigasi Teknis';
    irigasiDataMap[irg] = (irigasiDataMap[irg] || 0) + 1;
  });

  const COLORS = ['#059669', '#10b981', '#38bdf8', '#f59e0b', '#ec4899'];

  const irigasiChartData = Object.keys(irigasiDataMap).map((irg, idx) => ({
    name: irg,
    jumlah: irigasiDataMap[irg],
    fill: COLORS[idx % COLORS.length]
  }));

  // Group by Status Cetak Sawah
  const statusDataMap: Record<string, number> = {};
  features.forEach(f => {
    const st = f.properties.status_cetak_sawah || 'Eksisting';
    statusDataMap[st] = (statusDataMap[st] || 0) + (f.properties.luas_ha || 0);
  });

  const statusChartData = Object.keys(statusDataMap).map((st) => ({
    name: st,
    luas: Number(statusDataMap[st].toFixed(2))
  }));

  return (
    <div className="p-6 space-y-6 text-slate-100 overflow-y-auto h-full">
      {/* Top Banner Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
        <div>
          <h2 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Sprout className="w-6 h-6 text-emerald-400" />
            <span>Statistik &amp; Analisis Spasial Cetak Sawah</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Ringkasan potensi luas lahan, jenis irigasi, dan estimasi hasil panen padi dari peta QGIS.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-slate-950 px-3.5 py-2 rounded-xl border border-slate-800 shrink-0">
          <ShieldCheck className="w-5 h-5 text-emerald-400" />
          <div>
            <p className="text-[10px] text-slate-400 uppercase tracking-wider font-mono">Status Verifikasi</p>
            <p className="text-xs font-bold text-emerald-300">Data Spasial Valid (QGIS)</p>
          </div>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400">Total Luas Lahan</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
              <Sprout className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black font-mono text-emerald-400">{totalAreaHa.toFixed(2)} Ha</p>
          <p className="text-[11px] text-slate-400 mt-1">Dari {totalCount} bidang tanah terdaftar</p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400">Cetak Sawah Baru 2024</span>
            <div className="p-2 rounded-xl bg-teal-500/10 text-teal-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black font-mono text-teal-300">{newCetakSawahHa.toFixed(2)} Ha</p>
          <p className="text-[11px] text-teal-400 mt-1 font-semibold">
            {totalAreaHa > 0 ? `${((newCetakSawahHa / totalAreaHa) * 100).toFixed(1)}% dari total luas` : '0%'}
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400">Estimasi Total Panen</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <BarChart2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black font-mono text-amber-400">{totalPotensiPanenTon.toFixed(1)} Ton</p>
          <p className="text-[11px] text-slate-400 mt-1">Gabah Kering Panen (GKP) / Musim</p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-2xl shadow-lg relative overflow-hidden group">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-400">Rata-rata Hasil Panen</span>
            <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400">
              <Droplets className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black font-mono text-sky-400">
            {totalAreaHa > 0 ? (totalPotensiPanenTon / totalAreaHa).toFixed(2) : '0'} Ton/Ha
          </p>
          <p className="text-[11px] text-slate-400 mt-1">Produktivitas rata-rata</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Luas Hektar per Kecamatan */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl flex flex-col">
          <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-emerald-400" />
            <span>Distribusi Luas Cetak Sawah per Kecamatan (Ha)</span>
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={kecamatanChartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', color: '#f8fafc' }}
                  formatter={(val: any) => [`${val} Ha`, 'Luas Sawah']}
                />
                <Bar dataKey="luas" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Proportion by Irrigation Type */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl flex flex-col">
          <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
            <PieIcon className="w-4 h-4 text-sky-400" />
            <span>Proporsi Sumber Air &amp; Jenis Irigasi</span>
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={irigasiChartData}
                  dataKey="jumlah"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                >
                  {irigasiChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '0.75rem', color: '#f8fafc' }}
                  formatter={(val: any) => [`${val} Bidang`, 'Jumlah']}
                />
                <Legend verticalAlign="bottom" height={36} wrapperStyle={{ fontSize: '11px', color: '#94a3b8' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

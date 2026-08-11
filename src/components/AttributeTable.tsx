import React, { useState, useMemo } from 'react';
import { GeoJSONFeature, LayerConfig } from '../types/gis';
import { Search, Download, Eye, Table as TableIcon, Layers, Filter } from 'lucide-react';

interface AttributeTableProps {
  layers: LayerConfig[];
  onSelectFeature: (feature: GeoJSONFeature) => void;
  selectedFeatureId: string | null;
}

export const AttributeTable: React.FC<AttributeTableProps> = ({
  layers,
  onSelectFeature,
  selectedFeatureId
}) => {
  const [selectedLayerId, setSelectedLayerId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const itemsPerPage = 10;

  // Available layers with geoJsonData (only currently visible/shown layers)
  const validLayers = useMemo(() => {
    return layers.filter((l) => l.visible && l.geoJsonData && l.geoJsonData.features && l.geoJsonData.features.length > 0);
  }, [layers]);

  // Find layer ID that owns the currently selected feature
  const selectedFeatureLayerId = useMemo(() => {
    if (!selectedFeatureId) return null;
    for (const layer of validLayers) {
      if (layer.geoJsonData?.features?.some((f) => f.properties?.id === selectedFeatureId || f.id === selectedFeatureId)) {
        return layer.id;
      }
    }
    return null;
  }, [validLayers, selectedFeatureId]);

  // Determine active single layer ID
  const activeLayerId = useMemo(() => {
    // 1. If user explicitly selected a valid layer
    if (selectedLayerId && validLayers.some((l) => l.id === selectedLayerId)) {
      return selectedLayerId;
    }
    // 2. If a feature on a layer is selected in map
    if (selectedFeatureLayerId) {
      return selectedFeatureLayerId;
    }
    // 3. Fallback to first available visible layer
    return validLayers[0]?.id || '';
  }, [selectedLayerId, validLayers, selectedFeatureLayerId]);

  // The active layer config object
  const currentLayer = useMemo(() => {
    return validLayers.find((l) => l.id === activeLayerId) || validLayers[0] || null;
  }, [validLayers, activeLayerId]);

  // Extract features exclusively for the selected layer
  const allFeaturesWithLayer = useMemo(() => {
    if (!currentLayer || !currentLayer.geoJsonData?.features) return [];

    return currentLayer.geoJsonData.features.map((f) => ({
      feature: f as GeoJSONFeature,
      layerName: currentLayer.name,
      layerType: currentLayer.type
    }));
  }, [currentLayer]);

  // Dynamically extract unique original property keys present ONLY in this selected layer
  const dynamicAttributeKeys = useMemo(() => {
    const keysSet = new Set<string>();
    allFeaturesWithLayer.forEach(({ feature }) => {
      if (feature.properties) {
        Object.keys(feature.properties).forEach((k) => {
          if (k !== 'foto_url' && typeof feature.properties[k] !== 'object') {
            keysSet.add(k);
          }
        });
      }
    });

    const keysArray = Array.from(keysSet);

    // Prioritize common standard keys first if present, then rest alphabetically
    const priorityOrder = ['nib', 'nama_petani', 'nama', 'kelompok_tani', 'luas_ha', 'luas_m2', 'status_cetak_sawah', 'jenis_irigasi', 'kategori', 'desa', 'kecamatan', 'kabupaten'];
    keysArray.sort((a, b) => {
      const idxA = priorityOrder.indexOf(a.toLowerCase());
      const idxB = priorityOrder.indexOf(b.toLowerCase());
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b);
    });

    return keysArray;
  }, [allFeaturesWithLayer]);

  // Search filter across attributes of the selected layer
  const filteredRecords = useMemo(() => {
    if (!searchTerm.trim()) return allFeaturesWithLayer;
    const query = searchTerm.toLowerCase().trim();

    return allFeaturesWithLayer.filter(({ feature, layerName }) => {
      const props = feature.properties || {};
      if (layerName.toLowerCase().includes(query)) return true;

      return Object.entries(props).some(([key, val]) => {
        if (val === null || val === undefined) return false;
        return String(val).toLowerCase().includes(query);
      });
    });
  }, [allFeaturesWithLayer, searchTerm]);

  // Pagination
  const totalPages = Math.ceil(filteredRecords.length / itemsPerPage) || 1;
  const paginatedRecords = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredRecords.slice(start, start + itemsPerPage);
  }, [filteredRecords, currentPage, itemsPerPage]);

  // Export CSV generator for original attributes
  const handleExportCSV = () => {
    if (filteredRecords.length === 0) return;

    const csvHeaders = ['Layer_Name', 'Geometry_Type', ...dynamicAttributeKeys];
    const csvRows = filteredRecords.map(({ feature, layerName, layerType }) => {
      const props = feature.properties || {};
      const rowVals = dynamicAttributeKeys.map((k) => {
        const val = props[k];
        if (val === null || val === undefined) return '""';
        return `"${String(val).replace(/"/g, '""')}"`;
      });
      return [`"${layerName}"`, `"${layerType}"`, ...rowVals].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [csvHeaders.join(','), ...csvRows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `tabel_atribut_asli_gis_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="p-4 sm:p-6 space-y-4 text-slate-100 flex flex-col h-full overflow-hidden">
      {/* Header & Layer Selector Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-xl shrink-0">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <TableIcon className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Tabel Atribut Berkas Layer Spasial (GIS)</h2>
            <p className="text-xs text-slate-400">
              {currentLayer ? (
                <>
                  Menampilkan <strong className="text-emerald-400 font-bold">{filteredRecords.length} fitur</strong> khusus untuk layer{' '}
                  <strong className="text-amber-300 font-bold">"{currentLayer.name}"</strong> ({currentLayer.type.toUpperCase()}). Seluruh kolom berasal dari skema asli layer ini.
                </>
              ) : (
                'Tidak ada layer aktif yang ditampilkan.'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Layer Filter Dropdown */}
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
            <Layers className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-xs text-slate-400 font-medium whitespace-nowrap">Pilih Layer:</span>
            <select
              value={currentLayer?.id || ''}
              onChange={(e) => {
                setSelectedLayerId(e.target.value);
                setCurrentPage(1);
              }}
              className="bg-transparent text-xs text-slate-200 font-bold focus:outline-none cursor-pointer max-w-[240px] truncate"
            >
              {validLayers.length === 0 ? (
                <option value="" disabled className="bg-slate-900">Tidak ada layer aktif</option>
              ) : (
                validLayers.map((l) => (
                  <option key={l.id} value={l.id} className="bg-slate-900">
                    {l.name} ({l.type.toUpperCase()})
                  </option>
                ))
              )}
            </select>
          </div>

          <button
            type="button"
            disabled={!currentLayer || filteredRecords.length === 0}
            onClick={handleExportCSV}
            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold rounded-xl transition-colors flex items-center gap-2 shadow-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Ekspor CSV</span>
          </button>
        </div>
      </div>

      {/* Search Input Bar */}
      <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 p-2.5 rounded-xl shrink-0">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari kata kunci di seluruh kolom atribut asli..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-medium"
          />
        </div>
        <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-400 bg-slate-950 px-3 py-2 rounded-xl border border-slate-800 shrink-0">
          <Filter className="w-3.5 h-3.5 text-emerald-400" />
          <span>{dynamicAttributeKeys.length} Kolom Atribut Terdeteksi</span>
        </div>
      </div>

      {/* Dynamic Attribute Table Container */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden flex-1 flex flex-col min-h-0">
        <div className="overflow-x-auto overflow-y-auto flex-1">
          <table className="w-full text-left text-xs text-slate-300 border-collapse min-w-[800px]">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider text-[10px] font-mono border-b border-slate-800 sticky top-0 z-10">
              <tr>
                <th className="py-3 px-3 font-bold text-slate-400 text-center w-12 border-r border-slate-800/80">#</th>
                <th className="py-3 px-3 font-bold text-amber-400 border-r border-slate-800/80 min-w-[120px]">Layer</th>
                <th className="py-3 px-3 font-bold text-cyan-400 border-r border-slate-800/80 text-center w-20">Tipe</th>
                {dynamicAttributeKeys.map((key) => (
                  <th key={key} className="py-3 px-3 font-bold text-emerald-400 border-r border-slate-800/80 max-w-[180px] truncate" title={key}>
                    {key}
                  </th>
                ))}
                <th className="py-3 px-3 font-bold text-center text-slate-300 sticky right-0 bg-slate-950 z-20 min-w-[100px]">Aksi Spasial</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
              {paginatedRecords.length > 0 ? (
                paginatedRecords.map(({ feature, layerName, layerType }, idx) => {
                  const p = feature.properties || {};
                  const isSelected = p.id && p.id === selectedFeatureId;
                  const rowNum = (currentPage - 1) * itemsPerPage + idx + 1;

                  return (
                    <tr
                      key={p.id || idx}
                      className={`hover:bg-slate-800/80 transition-colors ${
                        isSelected ? 'bg-emerald-950/40 border-l-4 border-emerald-500' : ''
                      }`}
                    >
                      <td className="py-2.5 px-3 text-center text-slate-500 border-r border-slate-800/50">{rowNum}</td>
                      <td className="py-2.5 px-3 font-semibold text-slate-200 border-r border-slate-800/50 truncate max-w-[140px]" title={layerName}>
                        {layerName}
                      </td>
                      <td className="py-2.5 px-3 text-center border-r border-slate-800/50">
                        <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                          layerType === 'polygon' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                          layerType === 'line' ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30' :
                          'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                        }`}>
                          {layerType}
                        </span>
                      </td>
                      {dynamicAttributeKeys.map((key) => {
                        const val = p[key];
                        const displayVal = val === null || val === undefined || val === '' ? '-' : String(val);

                        return (
                          <td key={key} className="py-2.5 px-3 border-r border-slate-800/50 max-w-[200px] truncate text-slate-200" title={displayVal}>
                            {displayVal}
                          </td>
                        );
                      })}
                      <td className="py-2.5 px-3 text-center sticky right-0 bg-slate-900/90 z-10">
                        <button
                          type="button"
                          onClick={() => onSelectFeature(feature)}
                          className="px-2.5 py-1 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 rounded-lg text-[10px] font-bold transition-all inline-flex items-center gap-1 cursor-pointer shadow-xs"
                          title="Lihat & Zoom in Fitur di Peta"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Fokus Peta</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={dynamicAttributeKeys.length + 4} className="py-12 text-center text-slate-500">
                    Tidak ada atribut fitur yang ditemukan untuk kriteria pencarian ini.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-xs text-slate-400 shrink-0">
          <span>
            Halaman <strong className="text-white">{currentPage}</strong> dari <strong className="text-white">{totalPages}</strong> ({filteredRecords.length} Fitur)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 rounded-lg transition-colors cursor-pointer text-xs font-semibold"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              className="px-3 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 rounded-lg transition-colors cursor-pointer text-xs font-semibold"
            >
              Selanjutnya
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

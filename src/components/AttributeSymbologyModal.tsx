import React, { useState, useEffect } from 'react';
import { Palette, X, Check, RefreshCw, Sliders, Eye, EyeOff, FileText, Trash2, Plus, Square, Layers } from 'lucide-react';
import { LayerConfig, AttributeSymbologyConfig, CategoryStyle, OutlineStyleType } from '../types/gis';
import { extractAttributeCategories, DISTINCT_PALETTE } from '../utils/symbology';

interface AttributeSymbologyModalProps {
  isOpen: boolean;
  onClose: () => void;
  layer: LayerConfig;
  onSaveSymbology: (layerId: string, symbology: AttributeSymbologyConfig | undefined) => void;
}

export const AttributeSymbologyModal: React.FC<AttributeSymbologyModalProps> = ({
  isOpen,
  onClose,
  layer,
  onSaveSymbology,
}) => {
  const [enabled, setEnabled] = useState<boolean>(true);
  const [selectedField, setSelectedField] = useState<string>('');
  const [categories, setCategories] = useState<CategoryStyle[]>([]);

  // Detected fields from layer features
  const features = layer.geoJsonData?.features || [];
  const detectedFields = features[0]?.properties
    ? Object.keys(features[0].properties)
    : [];

  useEffect(() => {
    if (layer) {
      if (layer.attributeSymbology) {
        setEnabled(layer.attributeSymbology.enabled);
        setSelectedField(layer.attributeSymbology.field);
        setCategories(layer.attributeSymbology.categories || []);
      } else {
        // Default to status_cetak_sawah or first field
        const defaultF = detectedFields.includes('status_cetak_sawah')
          ? 'status_cetak_sawah'
          : detectedFields[0] || '';
        setSelectedField(defaultF);
        setEnabled(false);
        if (defaultF) {
          setCategories(extractAttributeCategories(features, defaultF));
        }
      }
    }
  }, [layer, isOpen]);

  // When selected field changes, re-extract categories
  const handleFieldChange = (field: string) => {
    setSelectedField(field);
    if (field) {
      const extracted = extractAttributeCategories(features, field);
      setCategories(extracted);
    } else {
      setCategories([]);
    }
  };

  // Update a single category's color, label, value, noFill, outlineStyle, or strokeWidth
  const handleCategoryChange = (index: number, key: keyof CategoryStyle, val: any) => {
    setCategories((prev) =>
      prev.map((cat, i) => {
        if (i === index) {
          if (key === 'color') {
            return { ...cat, color: val, fillColor: val };
          }
          return { ...cat, [key]: val };
        }
        return cat;
      })
    );
  };

  // Toggle Hide/Show for a single category
  const handleToggleCategoryHide = (index: number) => {
    setCategories((prev) =>
      prev.map((cat, i) => {
        if (i === index) {
          return { ...cat, hidden: !cat.hidden };
        }
        return cat;
      })
    );
  };

  // Toggle All categories to Outline Only (noFill)
  const handleToggleAllNoFill = (noFillState: boolean) => {
    setCategories((prev) =>
      prev.map((cat) => ({ ...cat, noFill: noFillState }))
    );
  };

  // Delete a category rule
  const handleDeleteCategory = (index: number) => {
    setCategories((prev) => prev.filter((_, i) => i !== index));
  };

  // Add a new custom category rule
  const handleAddCategory = () => {
    const nextColor = DISTINCT_PALETTE[categories.length % DISTINCT_PALETTE.length] || '#3b82f6';
    const newCat: CategoryStyle = {
      value: `Kategori ${categories.length + 1}`,
      label: `Kategori Baru ${categories.length + 1}`,
      color: nextColor,
      fillColor: nextColor,
      hidden: false,
      noFill: false,
      outlineStyle: 'solid',
      strokeWidth: 2,
    };
    setCategories((prev) => [...prev, newCat]);
  };

  // Randomize colors for all categories
  const handleRandomizeColors = () => {
    const shuffled = [...DISTINCT_PALETTE].sort(() => Math.random() - 0.5);
    setCategories((prev) =>
      prev.map((cat, idx) => {
        const col = shuffled[idx % shuffled.length];
        return { ...cat, color: col, fillColor: col };
      })
    );
  };

  // Count features per category value
  const getFeatureCountForVal = (val: string) => {
    if (!selectedField) return 0;
    return features.filter(
      (f) => String(f.properties?.[selectedField] ?? '').trim().toLowerCase() === val.trim().toLowerCase()
    ).length;
  };

  const handleSave = () => {
    if (!enabled || !selectedField || categories.length === 0) {
      onSaveSymbology(layer.id, undefined);
    } else {
      onSaveSymbology(layer.id, {
        enabled: enabled,
        field: selectedField,
        categories: categories,
      });
    }
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-2xl">
              <Palette className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-white">
                Pengaturan Simbologi Atribut Lapisan
              </h2>
              <p className="text-xs text-slate-400 font-mono">
                Layer: <span className="text-emerald-400 font-bold">{layer.name}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-200 text-xs">
          {/* Toggle Switch Attribute Symbology (Hide/Show) */}
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <label className="text-xs font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-emerald-400" />
                <span>Atur Simbologi Berdasarkan Atribut</span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  enabled ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-400'
                }`}>
                  {enabled ? 'Tampil (Show)' : 'Sembunyi (Hide)'}
                </span>
              </label>
              <p className="text-[11px] text-slate-400">
                Gunakan warna atau jenis outline berbeda per kategori atribut, atau sembunyikan untuk kembali ke gaya standar layer.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setEnabled(!enabled)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                enabled ? 'bg-emerald-600' : 'bg-slate-800'
              }`}
              title={enabled ? 'Sembunyikan Simbologi Atribut' : 'Tampilkan Simbologi Atribut'}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {enabled && (
            <>
              {/* Select Attribute Column */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-200 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-amber-400" />
                  <span>Pilih Kolom Atribut untuk Pewarnaan (Attribute Field):</span>
                </label>
                <select
                  value={selectedField}
                  onChange={(e) => handleFieldChange(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-semibold"
                >
                  <option value="">-- Pilih Kolom Atribut --</option>
                  {detectedFields.map((field) => (
                    <option key={field} value={field}>
                      📋 {field}
                    </option>
                  ))}
                </select>
              </div>

              {/* Categories & Color/Text/Outline Editor */}
              {selectedField && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-300">
                        Daftar Kategori Unik ({categories.length})
                      </span>
                      <span className="text-[10px] text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded-full border border-emerald-800/80 font-mono">
                        {selectedField}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleToggleAllNoFill(true)}
                        className="px-2 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                        title="Ubah semua kategori menjadi Outline Saja tanpa warna isian"
                      >
                        <Square className="w-3 h-3 text-amber-400" />
                        <span>Outline Saja Semua</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleAllNoFill(false)}
                        className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                        title="Aktifkan kembali warna isian (Fill) untuk semua kategori"
                      >
                        <Layers className="w-3 h-3 text-slate-400" />
                        <span>Fill Semua</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleAddCategory}
                        className="px-2.5 py-1 bg-emerald-600/30 hover:bg-emerald-600/50 text-emerald-300 border border-emerald-500/40 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Tambah</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleRandomizeColors}
                        className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-[10px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3 text-cyan-400" />
                        <span>Acak Warna</span>
                      </button>
                    </div>
                  </div>

                  {categories.length === 0 ? (
                    <div className="text-center py-6 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
                      <p className="text-xs text-slate-400 italic">
                        Belum ada kategori untuk kolom "{selectedField}".
                      </p>
                      <button
                        type="button"
                        onClick={handleAddCategory}
                        className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Tambah Kategori Baru</span>
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                      {categories.map((cat, idx) => {
                        const count = getFeatureCountForVal(cat.value);
                        const isNoFill = !!cat.noFill;
                        const outlineStyle = cat.outlineStyle || 'solid';
                        const strokeWidth = cat.strokeWidth || 2;

                        return (
                          <div
                            key={idx}
                            className={`p-3 border rounded-2xl space-y-2.5 transition-all ${
                              cat.hidden
                                ? 'bg-slate-950/50 border-slate-800/50 opacity-60'
                                : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                            }`}
                          >
                            {/* Row 1: Hide/Show, Color, Value, Legend Label, Delete */}
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
                              <div className="flex items-center gap-2.5 min-w-0 flex-1 w-full">
                                {/* Hide/Show Toggle */}
                                <button
                                  type="button"
                                  onClick={() => handleToggleCategoryHide(idx)}
                                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                                    cat.hidden
                                      ? 'bg-slate-800 text-slate-500 border-slate-700 hover:text-slate-300'
                                      : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
                                  }`}
                                  title={cat.hidden ? 'Tampilkan Kategori Ini di Peta' : 'Sembunyikan Kategori Ini dari Peta'}
                                >
                                  {cat.hidden ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>

                                {/* Color Picker & Preview Box */}
                                <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 p-1.5 rounded-xl shrink-0">
                                  <input
                                    type="color"
                                    value={cat.color || '#10b981'}
                                    onChange={(e) => handleCategoryChange(idx, 'color', e.target.value)}
                                    className="w-6 h-6 bg-transparent cursor-pointer rounded border-0"
                                    title="Pilih Warna Outline / Fill"
                                  />
                                  <span className="text-[10px] font-mono text-slate-300 uppercase font-bold">
                                    {cat.color}
                                  </span>
                                </div>

                                {/* Attribute Value Input */}
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <input
                                      type="text"
                                      value={cat.value}
                                      onChange={(e) => handleCategoryChange(idx, 'value', e.target.value)}
                                      placeholder="Nilai Atribut..."
                                      className="bg-slate-900 border border-slate-800 rounded-lg px-2 py-1 text-xs text-slate-200 font-bold focus:outline-none focus:border-amber-500 min-w-0 flex-1"
                                    />
                                    <span className="text-[10px] text-slate-400 bg-slate-900 px-1.5 py-0.5 rounded border border-slate-800 font-mono shrink-0">
                                      {count} fit
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* Label Display Text & Delete */}
                              <div className="flex items-center gap-2 w-full sm:w-56 shrink-0">
                                <input
                                  type="text"
                                  value={cat.label}
                                  onChange={(e) => handleCategoryChange(idx, 'label', e.target.value)}
                                  placeholder="Teks legenda..."
                                  className={`w-full bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1 text-xs font-semibold focus:outline-none focus:border-emerald-500 ${
                                    cat.hidden ? 'text-slate-500 line-through' : 'text-emerald-300'
                                  }`}
                                />

                                <button
                                  type="button"
                                  onClick={() => handleDeleteCategory(idx)}
                                  className="p-1.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 rounded-xl transition-colors cursor-pointer shrink-0"
                                  title="Hapus Kategori Ini"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {/* Row 2: Outline Options (Outline Only / Stroke Style / Stroke Width) */}
                            <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              <div className="flex items-center gap-2 flex-wrap">
                                {/* Toggle Outline Only (noFill) */}
                                <button
                                  type="button"
                                  onClick={() => handleCategoryChange(idx, 'noFill', !isNoFill)}
                                  className={`px-2.5 py-1 rounded-lg border text-[10px] font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                                    isNoFill
                                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-xs'
                                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                                  }`}
                                  title="Aktifkan Outline Saja tanpa warna isian poligon"
                                >
                                  <Square className={`w-3.5 h-3.5 ${isNoFill ? 'text-amber-400' : 'text-slate-500'}`} />
                                  <span>{isNoFill ? 'Outline Saja (Tanpa Fill)' : 'Warna Isian (Fill Enabled)'}</span>
                                </button>

                                {/* Dropdown Jenis Outline */}
                                <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-lg">
                                  <span className="text-[10px] text-slate-400 font-semibold">Jenis:</span>
                                  <select
                                    value={outlineStyle}
                                    onChange={(e) => handleCategoryChange(idx, 'outlineStyle', e.target.value as OutlineStyleType)}
                                    className="bg-transparent text-[10px] text-slate-200 font-bold focus:outline-none cursor-pointer"
                                  >
                                    <option value="solid" className="bg-slate-900">➖ Utuh (Solid)</option>
                                    <option value="dashed" className="bg-slate-900">╌ Putus-putus (Dashed)</option>
                                    <option value="dotted" className="bg-slate-900">┈ Titik-titik (Dotted)</option>
                                    <option value="double" className="bg-slate-900">═ Ganda (Double)</option>
                                  </select>
                                </div>

                                {/* Dropdown Ketebalan Outline */}
                                <div className="flex items-center gap-1 bg-slate-900 border border-slate-800 px-2 py-0.5 rounded-lg">
                                  <span className="text-[10px] text-slate-400 font-semibold">Tebal:</span>
                                  <select
                                    value={strokeWidth}
                                    onChange={(e) => handleCategoryChange(idx, 'strokeWidth', Number(e.target.value))}
                                    className="bg-transparent text-[10px] text-slate-200 font-bold focus:outline-none cursor-pointer"
                                  >
                                    <option value={1} className="bg-slate-900">1px</option>
                                    <option value={2} className="bg-slate-900">2px</option>
                                    <option value={3} className="bg-slate-900">3px</option>
                                    <option value={4} className="bg-slate-900">4px</option>
                                    <option value={5} className="bg-slate-900">5px</option>
                                  </select>
                                </div>
                              </div>

                              {/* Preview Swatch */}
                              <div className="flex items-center gap-1.5 bg-slate-900/80 px-2 py-0.5 rounded-lg border border-slate-800">
                                <span className="text-[9px] text-slate-400 font-mono">Pratinjau:</span>
                                <div
                                  className="w-6 h-4 rounded-xs transition-all shrink-0"
                                  style={{
                                    backgroundColor: isNoFill ? 'transparent' : (cat.color || '#10b981'),
                                    borderColor: cat.color || '#10b981',
                                    borderWidth: `${Math.min(strokeWidth, 3)}px`,
                                    borderStyle: outlineStyle === 'dashed' ? 'dashed' : outlineStyle === 'dotted' ? 'dotted' : outlineStyle === 'double' ? 'double' : 'solid'
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-900/90 border-t border-slate-800 flex items-center justify-between gap-3 shrink-0">
          <button
            onClick={onClose}
            className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl font-bold text-xs transition-colors cursor-pointer"
          >
            Batal
          </button>

          <button
            onClick={handleSave}
            className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-xs transition-all shadow-lg shadow-emerald-950/50 flex items-center gap-2 cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>Simpan Simbologi</span>
          </button>
        </div>
      </div>
    </div>
  );
};



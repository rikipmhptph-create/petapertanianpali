import React, { useState, useEffect } from 'react';
import { Tag, X, Check, Eye, EyeOff, Type, Sliders, Palette, ShieldAlert } from 'lucide-react';
import { LayerConfig, LabelConfig } from '../types/gis';

interface LayerLabelModalProps {
  isOpen: boolean;
  onClose: () => void;
  layer: LayerConfig;
  onSaveLabelConfig: (layerId: string, labelConfig: LabelConfig | undefined) => void;
}

export const LayerLabelModal: React.FC<LayerLabelModalProps> = ({
  isOpen,
  onClose,
  layer,
  onSaveLabelConfig
}) => {
  const [enabled, setEnabled] = useState<boolean>(false);
  const [selectedField, setSelectedField] = useState<string>('');
  const [fontSize, setFontSize] = useState<number>(11);
  const [textColor, setTextColor] = useState<string>('#ffffff');
  const [bufferEnabled, setBufferEnabled] = useState<boolean>(true);
  const [bufferColor, setBufferColor] = useState<string>('#0f172a');
  const [bufferWidth, setBufferWidth] = useState<number>(2);
  const [maskEnabled, setMaskEnabled] = useState<boolean>(false);
  const [maskColor, setMaskColor] = useState<string>('#0f172a');

  // Extract detected property keys from layer features
  const features = layer?.geoJsonData?.features || [];
  const sampleFeature = features[0];
  const detectedFields = sampleFeature?.properties
    ? Object.keys(sampleFeature.properties)
    : [];

  useEffect(() => {
    if (layer && isOpen) {
      if (layer.labelConfig) {
        setEnabled(layer.labelConfig.enabled);
        setSelectedField(layer.labelConfig.field || detectedFields[0] || '');
        setFontSize(layer.labelConfig.fontSize || 11);
        setTextColor(layer.labelConfig.color || '#ffffff');
        setBufferEnabled(layer.labelConfig.bufferEnabled ?? true);
        setBufferColor(layer.labelConfig.bufferColor || '#0f172a');
        setBufferWidth(layer.labelConfig.bufferWidth || 2);
        setMaskEnabled(layer.labelConfig.maskEnabled ?? false);
        setMaskColor(layer.labelConfig.maskColor || '#0f172a');
      } else {
        // Defaults if labelConfig is not yet initialized
        setEnabled(true);
        // Prioritize common text fields like nama_petani, nib, kelompok_tani, desa, or first field
        const priorityField = ['nama_petani', 'nib', 'nama', 'kelompok_tani', 'desa', 'kecamatan', 'status_cetak_sawah']
          .find((f) => detectedFields.includes(f)) || detectedFields[0] || '';
        setSelectedField(priorityField);
        setFontSize(11);
        setTextColor('#ffffff');
        setBufferEnabled(true);
        setBufferColor('#0f172a');
        setBufferWidth(2);
        setMaskEnabled(false);
        setMaskColor('#0f172a');
      }
    }
  }, [layer, isOpen]);

  if (!isOpen || !layer) return null;

  // Sample preview text
  let sampleValue = 'Contoh Teks Label';
  if (selectedField && sampleFeature?.properties?.[selectedField] !== undefined) {
    const raw = sampleFeature.properties[selectedField];
    if (typeof raw === 'number' && selectedField.toLowerCase().includes('ha')) {
      sampleValue = `${raw} Ha`;
    } else {
      sampleValue = String(raw);
    }
  }

  const handleSave = () => {
    if (!enabled || !selectedField) {
      onSaveLabelConfig(layer.id, undefined);
    } else {
      const config: LabelConfig = {
        enabled: true,
        field: selectedField,
        fontSize,
        color: textColor,
        bufferEnabled,
        bufferColor,
        bufferWidth,
        maskEnabled,
        maskColor
      };
      onSaveLabelConfig(layer.id, config);
    }
    onClose();
  };

  const handleResetDisable = () => {
    onSaveLabelConfig(layer.id, undefined);
    onClose();
  };

  // Generate text-shadow CSS string for halo buffer
  const getBufferShadowStyle = () => {
    if (!bufferEnabled) return 'none';
    const w = bufferWidth;
    const c = bufferColor;
    return `-${w}px -${w}px 0 ${c}, ${w}px -${w}px 0 ${c}, -${w}px ${w}px 0 ${c}, ${w}px ${w}px 0 ${c}, 0 0 ${w * 2}px ${c}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden my-auto flex flex-col">
        {/* Modal Header */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/90">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-950 border border-emerald-800 rounded-xl">
              <Tag className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <span>Pengaturan Label Atribut Spasial</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {layer.type.toUpperCase()}
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Layer: <strong className="text-slate-200">{layer.name}</strong> ({layer.featureCount} fitur)
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-5 space-y-5 bg-slate-950 overflow-y-auto max-h-[75vh]">
          {/* Master Enable/Disable Switch */}
          <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <label className="text-xs font-bold text-slate-200 flex items-center gap-2 cursor-pointer">
                <span>Tampilkan Label Teks pada Display Peta</span>
              </label>
              <p className="text-[11px] text-slate-400">
                Menampilkan nilai atribut tabel langsung di atas fitur spasial
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEnabled((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 border ${
                enabled
                  ? 'bg-emerald-600 text-white border-emerald-500 shadow-md shadow-emerald-950/50'
                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
              }`}
            >
              {enabled ? (
                <>
                  <Eye className="w-4 h-4 text-white" />
                  <span>AKTIF</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4 text-slate-400" />
                  <span>NONAKTIF</span>
                </>
              )}
            </button>
          </div>

          {enabled && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {/* Select Attribute Field */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                  <Type className="w-4 h-4 text-amber-400" />
                  <span>Pilih Kolom Atribut Tabel untuk Label:</span>
                </label>
                {detectedFields.length === 0 ? (
                  <p className="text-xs text-rose-400 italic">Tidak ada kolom atribut terdeteksi pada layer ini.</p>
                ) : (
                  <select
                    value={selectedField}
                    onChange={(e) => setSelectedField(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 text-slate-100 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-emerald-500 cursor-pointer"
                  >
                    {detectedFields.map((f) => (
                      <option key={f} value={f} className="bg-slate-900">
                        {f} {f === 'nama_petani' ? '(Nama Petani)' : f === 'nib' ? '(NIB Bidang)' : f === 'luas_ha' ? '(Luas Hektar)' : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Font Size & Text Color */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 bg-slate-900 border border-slate-800 p-3.5 rounded-xl">
                {/* Font Size Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 block">
                    Ukuran Font (Px): <strong className="text-amber-400 font-mono">{fontSize}px</strong>
                  </label>
                  <div className="flex items-center gap-1 flex-wrap">
                    {[9, 10, 11, 12, 14, 16, 18, 20].map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => setFontSize(sz)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer ${
                          fontSize === sz
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow'
                            : 'bg-slate-800/80 text-slate-400 border-slate-700 hover:text-white'
                        }`}
                      >
                        {sz}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Text Color */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-300 block">
                    Warna Teks Label:
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={textColor}
                      onChange={(e) => setTextColor(e.target.value)}
                      className="w-8 h-8 rounded border border-slate-700 bg-slate-900 cursor-pointer p-0.5"
                    />
                    <div className="flex items-center gap-1.5 overflow-x-auto py-0.5">
                      {['#ffffff', '#f59e0b', '#10b981', '#38bdf8', '#fb7185', '#0f172a'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setTextColor(c)}
                          className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                            textColor === c ? 'border-amber-400 scale-110 shadow-md' : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Buffer / Halo Text Option */}
              <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-200 flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bufferEnabled}
                      onChange={(e) => setBufferEnabled(e.target.checked)}
                      className="rounded text-emerald-500 focus:ring-emerald-500 bg-slate-950 border-slate-700"
                    />
                    <span>Opsi Buffer / Halo Garis Tepi Teks</span>
                  </label>
                  <span className="text-[10px] text-slate-400">Garis tepi agar teks terbaca di peta</span>
                </div>

                {bufferEnabled && (
                  <div className="pt-2 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {/* Buffer Color */}
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400 font-medium block">Warna Buffer/Halo:</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={bufferColor}
                          onChange={(e) => setBufferColor(e.target.value)}
                          className="w-7 h-7 rounded border border-slate-700 bg-slate-900 cursor-pointer p-0.5"
                        />
                        <div className="flex items-center gap-1.5">
                          {['#0f172a', '#000000', '#ffffff', '#1e293b'].map((bc) => (
                            <button
                              key={bc}
                              type="button"
                              onClick={() => setBufferColor(bc)}
                              className={`w-5 h-5 rounded border ${bufferColor === bc ? 'border-amber-400 scale-110' : 'border-slate-700'}`}
                              style={{ backgroundColor: bc }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Buffer Width */}
                    <div className="space-y-1">
                      <label className="text-[11px] text-slate-400 font-medium block">Ketebalan Buffer (Px):</label>
                      <div className="flex items-center gap-1">
                        {[1, 2, 3, 4].map((bw) => (
                          <button
                            key={bw}
                            type="button"
                            onClick={() => setBufferWidth(bw)}
                            className={`px-2.5 py-1 rounded text-xs font-mono font-bold border transition-colors cursor-pointer ${
                              bufferWidth === bw
                                ? 'bg-emerald-950 text-emerald-300 border-emerald-700'
                                : 'bg-slate-800 text-slate-400 border-slate-700'
                            }`}
                          >
                            {bw}px
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Mask / Background Box Option */}
              <div className="p-3.5 bg-slate-900 border border-slate-800 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-200 flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={maskEnabled}
                      onChange={(e) => setMaskEnabled(e.target.checked)}
                      className="rounded text-emerald-500 focus:ring-emerald-500 bg-slate-950 border-slate-700"
                    />
                    <span>Opsi Mask / Kotak Latar Belakang Teks</span>
                  </label>
                  <span className="text-[10px] text-slate-400">Kotak latar belakang pill pada teks</span>
                </div>

                {maskEnabled && (
                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-3 text-xs">
                    <label className="text-[11px] text-slate-400 font-medium shrink-0">Warna Kotak Mask:</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={maskColor}
                        onChange={(e) => setMaskColor(e.target.value)}
                        className="w-7 h-7 rounded border border-slate-700 bg-slate-900 cursor-pointer p-0.5"
                      />
                      <div className="flex items-center gap-1.5">
                        {['#0f172a', '#000000', '#ffffff', '#064e3b', '#78350f'].map((mc) => (
                          <button
                            key={mc}
                            type="button"
                            onClick={() => setMaskColor(mc)}
                            className={`w-5 h-5 rounded border ${maskColor === mc ? 'border-amber-400 scale-110' : 'border-slate-700'}`}
                            style={{ backgroundColor: mc }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Live Preview Box */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                  Pratinjau Tampilan Label di Peta:
                </label>
                <div className="p-6 bg-slate-800 border border-slate-700 rounded-xl flex items-center justify-center min-h-[90px] relative overflow-hidden bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px]">
                  <div
                    style={{
                      fontSize: `${fontSize}px`,
                      color: textColor,
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                      textAlign: 'center',
                      lineHeight: 1.2,
                      fontFamily: 'sans-serif',
                      ...(maskEnabled
                        ? {
                            backgroundColor: maskColor,
                            padding: '3px 8px',
                            borderRadius: '6px',
                            border: '1px solid rgba(255, 255, 255, 0.2)',
                            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.5)'
                          }
                        : {}),
                      ...(bufferEnabled
                        ? {
                            textShadow: getBufferShadowStyle()
                          }
                        : {})
                    }}
                  >
                    {sampleValue}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleResetDisable}
            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
          >
            Matikan Label
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-xl transition-colors shadow-lg shadow-emerald-950/50 cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-4 h-4" />
              <span>Simpan Label</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

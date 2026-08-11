import React, { useState, useEffect, useRef } from 'react';
import L from 'leaflet';
import { LayerConfig, BasemapType } from '../types/gis';
import { 
  X, 
  Printer, 
  Compass, 
  ArrowLeft, 
  Edit3, 
  Eye, 
  EyeOff, 
  Layers, 
  Check, 
  Trash2, 
  MapPin, 
  Settings2,
  RotateCcw
} from 'lucide-react';

interface QgisPrintLayoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  layers: LayerConfig[];
  activeBasemap?: BasemapType;
  basemapOpacity?: number;
  onUpdateBasemapOpacity?: (opacity: number) => void;
  onUpdateLayerOpacity?: (layerId: string, opacity: number) => void;
  totalHa?: number;
  featureCount?: number;
}

// Helper to abbreviate the first word of a long legend label if it doesn't fit completely
const formatLegendLabel = (rawText: string, maxLen = 20): string => {
  if (!rawText) return '';
  const text = rawText.trim();
  if (text.length <= maxLen) return text;

  const words = text.split(/\s+/);
  if (words.length > 1) {
    const firstWordInitial = words[0].charAt(0).toUpperCase() + '.';
    const abbreviated = `${firstWordInitial} ${words.slice(1).join(' ')}`;
    return abbreviated;
  }
  return text;
};

export const QgisPrintLayoutModal: React.FC<QgisPrintLayoutModalProps> = ({
  isOpen,
  onClose,
  layers,
  activeBasemap = 'satellite',
  basemapOpacity = 1,
  onUpdateBasemapOpacity,
  onUpdateLayerOpacity,
  totalHa = 0,
  featureCount = 0
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);

  // Customization state
  const [mainAgencyTitle, setMainAgencyTitle] = useState<string>('Dinas Pertanian Kabupaten Penukal Abab Lematang Ilir');
  const [mapTitle, setMapTitle] = useState<string>('PETA BIDANG TANAH PERTANIAN & CETAK SAWAH');
  const [subTitle, setSubTitle] = useState<string>('Kabupaten Penukal Abab Lematang Ilir (PALI), Provinsi Sumatera Selatan');
  const [scaleText, setScaleText] = useState<string>('1 : 25.000');
  const [showMapSource, setShowMapSource] = useState<boolean>(false); // Hidden by default
  const [showLegendBlock, setShowLegendBlock] = useState<boolean>(true);
  const [hiddenLegendLayerIds, setHiddenLegendLayerIds] = useState<Record<string, boolean>>({});
  const [isCustomizeOpen, setIsCustomizeOpen] = useState<boolean>(true);
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');

  // Basemap Opacity local state synced with prop
  const [printBasemapOpacity, setPrintBasemapOpacity] = useState<number>(basemapOpacity);

  useEffect(() => {
    setPrintBasemapOpacity(basemapOpacity);
  }, [basemapOpacity]);

  // Filter only active/visible layers that have features
  const activeLayers = layers.filter((l) => l.visible && l.geoJsonData && l.geoJsonData.features && l.geoJsonData.features.length > 0);

  // Calculate totals from active polygon layers
  const activePolygonLayers = activeLayers.filter((l) => l.type === 'polygon');
  const activeTotalHa = activePolygonLayers.reduce((acc, l) => acc + (l.totalAreaHa || 0), 0);
  const activeFeatureCount = activeLayers.reduce((acc, l) => acc + (l.featureCount || 0), 0);

  // Initialize or update preview Leaflet map
  useEffect(() => {
    if (!isOpen || !mapContainerRef.current) return;

    // Clean up old map instance safely if present
    if (mapRef.current) {
      try {
        mapRef.current.off();
        mapRef.current.remove();
      } catch (err) {
        // Safe catch
      }
      mapRef.current = null;
    }
    if (mapContainerRef.current) {
      delete (mapContainerRef.current as any)._leaflet_id;
    }

    // Default center for Penukal Abab Lematang Ilir (PALI), South Sumatra
    const defaultCenter: [number, number] = [-3.21, 104.08];
    const map = L.map(mapContainerRef.current, {
      center: defaultCenter,
      zoom: 11,
      zoomControl: true,
      attributionControl: false
    });
    mapRef.current = map;

    // Add Tile Layer matching active basemap
    let tileUrl = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    if (activeBasemap === 'osm') {
      tileUrl = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    } else if (activeBasemap === 'dark') {
      tileUrl = 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
    } else if (activeBasemap === 'topo') {
      tileUrl = 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png';
    }

    L.tileLayer(tileUrl, {
      maxZoom: 19,
      crossOrigin: true,
      opacity: printBasemapOpacity
    }).addTo(map);

    // Add GeoJSON active layers in reverse order so layer #0 sits on TOP (matching main map order)
    const bounds = L.latLngBounds([]);
    let hasValidBounds = false;

    [...activeLayers].reverse().forEach((layer) => {
      if (!layer.geoJsonData) return;

      const layerOp = layer.opacity ?? 1;

      const geoLayer = L.geoJSON(layer.geoJsonData as any, {
        style: (feature) => {
          const attrVal = String(feature?.properties?.[layer.attributeSymbology?.field || ''] ?? '').trim();
          let strokeColor = layer.color || '#10b981';
          let fillColor = layer.fillColor || layer.color || '#10b981';
          let fillOpacity = (layer.fillOpacity ?? 0.65) * layerOp;
          let isHidden = false;
          let dashArray: string | undefined = undefined;
          let weight = 1.5;

          if (layer.attributeSymbology?.enabled && layer.attributeSymbology.field && layer.attributeSymbology.categories?.length) {
            const matchedCat = layer.attributeSymbology.categories.find(
              (c) => String(c.value).trim().toLowerCase() === attrVal.toLowerCase()
            );
            if (matchedCat) {
              strokeColor = matchedCat.color || matchedCat.fillColor || strokeColor;
              if (matchedCat.hidden) {
                isHidden = true;
              }
              if (matchedCat.noFill) {
                fillColor = 'transparent';
                fillOpacity = 0;
              } else {
                fillColor = matchedCat.fillColor || matchedCat.color || fillColor;
              }
              if (matchedCat.outlineStyle) {
                switch (matchedCat.outlineStyle) {
                  case 'dashed':
                    dashArray = '6, 6';
                    break;
                  case 'dotted':
                    dashArray = '2, 5';
                    break;
                  case 'double':
                    dashArray = '12, 4, 3, 4';
                    break;
                  case 'solid':
                  default:
                    dashArray = undefined;
                    break;
                }
              }
              if (matchedCat.strokeWidth) {
                weight = matchedCat.strokeWidth;
              }
            }
          }

          if (isHidden) {
            return {
              fillOpacity: 0,
              opacity: 0,
              stroke: false
            };
          }

          if (layer.type === 'line') {
            return {
              color: strokeColor,
              weight: weight || 3,
              opacity: layerOp,
              dashArray: dashArray
            };
          }

          return {
            fillColor: fillColor,
            fillOpacity: fillOpacity,
            color: strokeColor,
            weight: weight,
            opacity: layerOp,
            dashArray: dashArray
          };
        },
        pointToLayer: (feature, latlng) => {
          const attrVal = String(feature?.properties?.[layer.attributeSymbology?.field || ''] ?? '').trim();
          let ptColor = layer.color || '#ef4444';
          let ptFill = layer.color || '#ef4444';
          let isHidden = false;

          if (layer.attributeSymbology?.enabled && layer.attributeSymbology.field && layer.attributeSymbology.categories?.length) {
            const matchedCat = layer.attributeSymbology.categories.find(
              (c) => String(c.value).trim().toLowerCase() === attrVal.toLowerCase()
            );
            if (matchedCat) {
              ptColor = matchedCat.color || ptColor;
              ptFill = matchedCat.noFill ? 'transparent' : (matchedCat.fillColor || matchedCat.color || ptFill);
              if (matchedCat.hidden) {
                isHidden = true;
              }
            }
          }

          if (isHidden) {
            return L.circleMarker(latlng, { radius: 0, opacity: 0, fillOpacity: 0 });
          }

          return L.circleMarker(latlng, {
            radius: 6,
            fillColor: ptFill,
            color: ptColor,
            weight: 1.5,
            opacity: layerOp,
            fillOpacity: ptFill === 'transparent' ? 0 : 0.9 * layerOp
          });
        }
      }).addTo(map);

      // Render spatial labels on preview map if labelConfig is active
      if (layer.labelConfig?.enabled && layer.labelConfig?.field) {
        const cfg = layer.labelConfig;
        const fieldKey = cfg.field;

        geoLayer.eachLayer((featLayer: any) => {
          const feature = featLayer.feature;
          if (!feature || !feature.properties) return;

          // Check if category is hidden
          const attrVal = String(feature?.properties?.[layer.attributeSymbology?.field || ''] ?? '').trim();
          if (layer.attributeSymbology?.enabled && layer.attributeSymbology.field && layer.attributeSymbology.categories?.length) {
            const matchedCat = layer.attributeSymbology.categories.find(
              (c) => String(c.value).trim().toLowerCase() === attrVal.toLowerCase()
            );
            if (matchedCat && matchedCat.hidden) return;
          }

          const rawVal = feature.properties[fieldKey];
          if (rawVal === undefined || rawVal === null || String(rawVal).trim() === '') return;

          let textVal = String(rawVal);
          if (typeof rawVal === 'number' && fieldKey.toLowerCase().includes('ha')) {
            textVal = `${rawVal} Ha`;
          }

          let centerLatLng: L.LatLng | null = null;
          if (featLayer.getBounds && typeof featLayer.getBounds === 'function') {
            try {
              const b = featLayer.getBounds();
              if (b && b.isValid()) {
                centerLatLng = b.getCenter();
              }
            } catch (err) {
              // Fallback
            }
          } else if (featLayer.getLatLng && typeof featLayer.getLatLng === 'function') {
            centerLatLng = featLayer.getLatLng();
          }

          if (centerLatLng) {
            const { fontSize = 11, color = '#ffffff', bufferEnabled = true, bufferColor = '#0f172a', bufferWidth = 2, maskEnabled = false, maskColor = '#0f172a' } = cfg;
            const shadowStyle = bufferEnabled
              ? `-${bufferWidth}px -${bufferWidth}px 0 ${bufferColor}, ${bufferWidth}px -${bufferWidth}px 0 ${bufferColor}, -${bufferWidth}px ${bufferWidth}px 0 ${bufferColor}, ${bufferWidth}px ${bufferWidth}px 0 ${bufferColor}, 0 0 ${bufferWidth * 2}px ${bufferColor}`
              : 'none';

            const labelHtml = `
              <div style="
                font-size: ${fontSize}px;
                color: ${color};
                font-weight: 700;
                white-space: nowrap;
                text-align: center;
                line-height: 1.2;
                font-family: system-ui, -apple-system, sans-serif;
                pointer-events: none;
                user-select: none;
                transform: translate(-50%, -50%);
                ${maskEnabled ? `background-color: ${maskColor}; padding: 3px 8px; border-radius: 6px; border: 1px solid rgba(255,255,255,0.2); box-shadow: 0 2px 8px rgba(0,0,0,0.5);` : ''}
                ${bufferEnabled ? `text-shadow: ${shadowStyle};` : ''}
              ">
                ${textVal}
              </div>
            `;

            const labelIcon = L.divIcon({
              className: 'gis-print-label-marker',
              html: labelHtml,
              iconSize: [0, 0],
              iconAnchor: [0, 0]
            });

            const labelMarker = L.marker(centerLatLng, {
              icon: labelIcon,
              interactive: false,
              zIndexOffset: 1000
            });

            labelMarker.addTo(map);
          }
        });
      }

      const layerBounds = geoLayer.getBounds();
      if (layerBounds.isValid()) {
        bounds.extend(layerBounds);
        hasValidBounds = true;
      }
    });

    if (hasValidBounds && (map as any)._mapPane) {
      try {
        map.fitBounds(bounds, { padding: [15, 15] });
      } catch (err) {
        // Safe catch
      }
    }

    // Refresh size after modal transition
    const timer = setTimeout(() => {
      if (mapRef.current && (mapRef.current as any)._mapPane) {
        try {
          mapRef.current.invalidateSize();
        } catch (err) {
          // Safe catch
        }
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      if (mapRef.current) {
        try {
          mapRef.current.off();
          mapRef.current.remove();
        } catch (err) {
          // Safe catch
        }
        mapRef.current = null;
      }
      if (mapContainerRef.current) {
        delete (mapContainerRef.current as any)._leaflet_id;
      }
    };
  }, [isOpen, activeLayers, layers, activeBasemap, printBasemapOpacity]);

  // Re-fit and invalidate map size when orientation changes
  useEffect(() => {
    if (!isOpen || !mapRef.current) return;
    const timer = setTimeout(() => {
      try {
        mapRef.current?.invalidateSize();
      } catch (err) {
        // safe
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [orientation, isOpen]);

  if (!isOpen) return null;

  const handleTriggerPrint = () => {
    if (mapRef.current) {
      try {
        mapRef.current.invalidateSize();
      } catch (err) {
        // safe
      }
    }
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const toggleLegendLayer = (layerId: string) => {
    setHiddenLegendLayerIds((prev) => ({
      ...prev,
      [layerId]: !prev[layerId]
    }));
  };

  // Visible items in print legend
  const legendLayers = activeLayers.filter((l) => !hiddenLegendLayerIds[l.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/85 backdrop-blur-md animate-in fade-in duration-200 overflow-y-auto">
      {/* Print Styles Injection */}
      <style>{`
        @media print {
          @page {
            size: ${orientation === 'landscape' ? 'A4 landscape' : 'A4 portrait'};
            margin: 6mm;
          }
          body * {
            visibility: hidden !important;
          }
          .print-layout-card, .print-layout-card * {
            visibility: visible !important;
          }
          .print-layout-card {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 8px !important;
            box-shadow: none !important;
            border: 2px solid #000 !important;
            background: #ffffff !important;
            color: #000000 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className={`bg-slate-900 border border-slate-700 rounded-2xl w-full shadow-2xl overflow-hidden my-auto flex flex-col max-h-[95vh] transition-all duration-300 ${
        orientation === 'landscape' ? 'max-w-6xl' : 'max-w-4xl'
      }`}>
        {/* Header */}
        <div className="p-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-900/90 shrink-0 no-print">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-950 border border-emerald-800/80 rounded-xl">
              <Compass className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                <span>Layout Cetak Peta QGIS ({orientation === 'landscape' ? 'Lanskap' : 'Potret'})</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  Kab. PALI
                </span>
              </h3>
              <p className="text-[11px] text-slate-400 hidden sm:block">
                Tata letak judul peta, legenda, dan tandatangan disusun secara proporsional
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsCustomizeOpen((prev) => !prev)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border ${
                isCustomizeOpen
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
              title="Pengaturan Cetak Layout"
            >
              <Settings2 className="w-4 h-4 text-amber-400" />
              <span>{isCustomizeOpen ? 'Sembunyikan Setting' : 'Buka Setting'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
              title="Kembali ke Display Layar Utama"
            >
              <ArrowLeft className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Kembali</span>
            </button>

            <button
              type="button"
              onClick={handleTriggerPrint}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-lg shadow-emerald-950/40"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors cursor-pointer ml-1"
              title="Tutup Modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Customization Settings Bar (No-Print) */}
        {isCustomizeOpen && (
          <div className="bg-slate-950 p-4 border-b border-slate-800 space-y-3 no-print overflow-y-auto max-h-52 shrink-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300">
                <Edit3 className="w-4 h-4 text-amber-400" />
                <span>Pengaturan Format &amp; Identitas Cetak Layout</span>
              </div>
              <span className="text-[10px] text-slate-400">
                Merujuk langsung ke {activeLayers.length} layer aktif di peta utama
              </span>
            </div>

            {/* Orientation Selection Selector */}
            <div className="bg-slate-900/90 border border-slate-800 p-2.5 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="font-bold text-slate-300 text-[11px]">Format Orientasi Kertas:</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOrientation('landscape')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer ${
                    orientation === 'landscape'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-md'
                      : 'bg-slate-950 text-slate-400 border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <span className="w-3.5 h-2.5 border-2 border-current rounded-xs inline-block" />
                  <span>Lanskap (Landscape A4)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOrientation('portrait')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all border flex items-center gap-1.5 cursor-pointer ${
                    orientation === 'portrait'
                      ? 'bg-emerald-600 text-white border-emerald-500 shadow-md'
                      : 'bg-slate-950 text-slate-400 border-slate-700 hover:text-slate-200'
                  }`}
                >
                  <span className="w-2.5 h-3.5 border-2 border-current rounded-xs inline-block" />
                  <span>Potret (Portrait A4)</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              {/* Main Agency Title */}
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 font-semibold block">
                  Identitas Judul Utama (Baris 1):
                </label>
                <input
                  type="text"
                  value={mainAgencyTitle}
                  onChange={(e) => setMainAgencyTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs font-bold focus:outline-none focus:border-amber-500"
                  placeholder="Dinas Pertanian Kabupaten Penukal Abab Lematang Ilir"
                />
              </div>

              {/* Editable Map Title */}
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 font-semibold block">
                  Judul Peta Cetak (Baris 2 - BISA DISESUAIKAN):
                </label>
                <input
                  type="text"
                  value={mapTitle}
                  onChange={(e) => setMapTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-amber-300 text-xs font-bold focus:outline-none focus:border-amber-500"
                  placeholder="PETA BIDANG TANAH PERTANIAN & CETAK SAWAH"
                />
              </div>

              {/* Sub Title / Region */}
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 font-semibold block">
                  Sub-Judul Wilayah (Baris 3):
                </label>
                <input
                  type="text"
                  value={subTitle}
                  onChange={(e) => setSubTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
                  placeholder="Kabupaten Penukal Abab Lematang Ilir (PALI), Provinsi Sumatera Selatan"
                />
              </div>

              {/* Skala Kartografi */}
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 font-semibold block">
                  Skala Peta:
                </label>
                <input
                  type="text"
                  value={scaleText}
                  onChange={(e) => setScaleText(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-xs font-mono focus:outline-none focus:border-amber-500"
                  placeholder="1 : 25.000"
                />
              </div>
            </div>

            {/* Legend & Source & Opacity Options */}
            <div className="pt-2 border-t border-slate-800 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-1.5 cursor-pointer text-slate-300 font-medium">
                    <input
                      type="checkbox"
                      checked={showLegendBlock}
                      onChange={(e) => setShowLegendBlock(e.target.checked)}
                      className="rounded text-amber-500 focus:ring-amber-500 bg-slate-900 border-slate-700"
                    />
                    <span>Tampilkan Blok Legenda</span>
                  </label>

                  <label className="flex items-center gap-1.5 cursor-pointer text-slate-400 hover:text-slate-200 font-medium">
                    <input
                      type="checkbox"
                      checked={showMapSource}
                      onChange={(e) => setShowMapSource(e.target.checked)}
                      className="rounded text-amber-500 focus:ring-amber-500 bg-slate-900 border-slate-700"
                    />
                    <span>Tampilkan Sumber Peta &amp; Metadata</span>
                  </label>
                </div>

                {/* Basemap Opacity Slider in Print Layout */}
                <div className="flex items-center gap-2 bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800 text-[11px]">
                  <span className="text-slate-400 font-semibold shrink-0">Opacity Peta Dasar:</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={Math.round(printBasemapOpacity * 100)}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) / 100;
                      setPrintBasemapOpacity(val);
                      if (onUpdateBasemapOpacity) {
                        onUpdateBasemapOpacity(val);
                      }
                    }}
                    className="w-20 accent-emerald-500 h-1 bg-slate-800 rounded-lg cursor-pointer"
                  />
                  <span className="font-mono font-bold text-emerald-400 shrink-0 w-8 text-right">
                    {Math.round(printBasemapOpacity * 100)}%
                  </span>
                </div>
              </div>

              {/* Opacity & Visibility Per Layer for Print Layout */}
              <div className="flex items-center gap-2 overflow-x-auto py-1">
                <span className="text-[10px] text-slate-400 font-bold shrink-0">Pengaturan Layer Cetak:</span>
                {activeLayers.length === 0 ? (
                  <span className="text-[10px] text-slate-500 italic">Tidak ada layer aktif</span>
                ) : (
                  activeLayers.map((l) => {
                    const isHiddenInLegend = !!hiddenLegendLayerIds[l.id];
                    return (
                      <div
                        key={l.id}
                        className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded px-2 py-1 shrink-0"
                      >
                        <button
                          type="button"
                          onClick={() => toggleLegendLayer(l.id)}
                          className={`text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
                            !isHiddenInLegend ? 'text-emerald-300' : 'text-slate-500 line-through'
                          }`}
                          title={!isHiddenInLegend ? 'Klik untuk menyembunyikan dari legenda' : 'Klik untuk menampilkan di legenda'}
                        >
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: l.color || '#10b981' }} />
                          <span>{l.name}</span>
                          {!isHiddenInLegend ? <Check className="w-3 h-3 text-emerald-400" /> : <EyeOff className="w-3 h-3 text-slate-500" />}
                        </button>

                        <div className="h-3 w-px bg-slate-800" />

                        <div className="flex items-center gap-1 text-[10px]" title={`Atur Opacity Layer ${l.name}`}>
                          <span className="text-slate-400 text-[9px]">Opacity:</span>
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={Math.round((l.opacity ?? 1) * 100)}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) / 100;
                              if (onUpdateLayerOpacity) {
                                onUpdateLayerOpacity(l.id, val);
                              }
                            }}
                            className="w-12 accent-emerald-500 h-1 bg-slate-800 rounded cursor-pointer"
                          />
                          <span className="font-mono text-amber-300 text-[9px] font-bold w-6 text-right">
                            {Math.round((l.opacity ?? 1) * 100)}%
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* Printable Document Canvas Content */}
        <div className="p-4 sm:p-6 bg-slate-950 overflow-y-auto flex-1">
          <div className={`print-layout-card bg-white text-slate-900 p-5 sm:p-6 rounded-lg border-2 border-slate-900 shadow-2xl font-sans space-y-4 mx-auto ${
            orientation === 'landscape' ? 'w-full max-w-5xl' : 'max-w-3xl'
          }`}>
            
            {/* Main Content Area - Landscape or Portrait Proportional Grid */}
            {orientation === 'landscape' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Left Column: Main Map Container (~67% width) */}
                <div className="lg:col-span-8 flex flex-col gap-3">
                  <div className="border-2 border-slate-900 bg-slate-200 h-[440px] sm:h-[480px] rounded relative overflow-hidden group shadow-inner">
                    <div ref={mapContainerRef} className="w-full h-full z-0" />

                    {/* Compass North Arrow Graphic */}
                    <div className="absolute top-3 right-3 bg-white/95 border border-slate-800 p-1.5 rounded-lg shadow-md text-center w-10 z-10 pointer-events-none">
                      <span className="font-black text-[11px] text-slate-900 block leading-none">U</span>
                      <span className="text-emerald-600 font-bold text-sm leading-none">▲</span>
                    </div>

                    {/* Spatial Summary Overlay Badge */}
                    <div className="absolute bottom-3 left-3 bg-white/95 border border-slate-800 px-2.5 py-1 rounded-lg shadow-md z-10 text-[10px] text-slate-800 font-medium no-print">
                      <span className="font-bold text-emerald-800">{activeLayers.length} Layer Aktif</span> • {activeFeatureCount} Fitur ({activeTotalHa > 0 ? `${activeTotalHa.toFixed(1)} Ha` : 'Line/Point'})
                    </div>
                  </div>

                  {/* Sumber Peta & Metadata (if enabled) */}
                  {showMapSource && (
                    <div className="border-2 border-slate-900 p-2.5 bg-slate-50 text-xs text-slate-700 rounded">
                      <h4 className="font-bold text-[10px] uppercase underline text-slate-900 mb-1">
                        SUMBER DATA &amp; WAKTU
                      </h4>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-0.5 text-[10px]">
                        <p>• Dinas Pertanian Kab. Penukal Abab Lematang Ilir</p>
                        <p>• WebGIS Spatial Engine Leaflet &amp; qgis2web</p>
                        <p>• Tanggal Cetak: {new Date().toLocaleDateString('id-ID')}</p>
                        <p>• Sistem Koordinat: WGS 84 (EPSG:4326)</p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Column: Judul Peta, Legenda & Tandatangan Column (~33% width) */}
                <div className="lg:col-span-4 flex flex-col justify-between gap-3">
                  
                  {/* Judul Peta Block - Positioned Right Above Legend (Proportional) */}
                  <div className="border-2 border-slate-900 p-3 bg-slate-50/90 rounded shrink-0">
                    <div className="text-center border-b border-slate-300 pb-2 mb-2">
                      <h1 className="font-black text-[11px] uppercase tracking-tight text-slate-800 leading-snug">
                        {mainAgencyTitle}
                      </h1>
                      <h2 className="font-black text-xs sm:text-sm text-emerald-900 uppercase tracking-tight leading-tight mt-0.5">
                        {mapTitle}
                      </h2>
                      <p className="text-[10px] font-semibold text-slate-600 mt-0.5">
                        {subTitle}
                      </p>
                    </div>
                    <div className="flex items-center justify-between text-[9px] font-mono text-slate-700 bg-white/80 px-2.5 py-1 border border-slate-200 rounded">
                      <span className="font-bold text-slate-500 uppercase">SKALA:</span>
                      <span className="font-black text-slate-900 text-xs">{scaleText}</span>
                      <span className="text-[8.5px] text-slate-500 font-semibold">WGS 84</span>
                    </div>
                  </div>

                  {/* Legenda Block */}
                  {showLegendBlock && (
                    <div className="border-2 border-slate-900 p-3 bg-slate-50/90 rounded flex-1 flex flex-col">
                      <div className="flex items-center justify-between mb-2 border-b border-slate-300 pb-1 shrink-0">
                        <h3 className="font-bold text-xs uppercase underline text-slate-900">
                          Legenda
                        </h3>
                        <span className="text-[9px] text-slate-500 italic no-print">
                          *Layer Aktif
                        </span>
                      </div>

                      {legendLayers.length === 0 ? (
                        <p className="text-xs text-slate-500 italic py-2 text-center my-auto">
                          Tidak ada legenda layer yang dipilih.
                        </p>
                      ) : (
                        <div className="space-y-2 text-xs text-slate-800 max-h-[280px] overflow-y-auto pr-1">
                          {legendLayers.map((layer) => {
                            const activeCats = layer.attributeSymbology?.enabled && layer.attributeSymbology.categories?.length
                              ? layer.attributeSymbology.categories.filter((cat) => !cat.hidden)
                              : [];

                            const isMultiColumn = activeCats.length > 5;

                            return (
                              <div key={layer.id} className="flex flex-col gap-0.5 border-b border-slate-200/80 pb-1.5 last:border-b-0">
                                <div className="flex items-center justify-between gap-1">
                                  <div className="flex items-center gap-1 min-w-0">
                                    <span className="font-bold text-slate-900 truncate text-[10.5px]" title={layer.name}>
                                      {formatLegendLabel(layer.name, 20)}
                                    </span>
                                    <span className="text-[8.5px] font-mono text-slate-500 shrink-0">
                                      ({layer.featureCount})
                                    </span>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => toggleLegendLayer(layer.id)}
                                    className="text-[9px] text-rose-600 hover:text-rose-800 font-semibold no-print shrink-0"
                                    title="Sembunyikan dari legenda ini"
                                  >
                                    [Hapus]
                                  </button>
                                </div>

                                {activeCats.length > 0 ? (
                                  <div className={`pl-1 pt-0.5 ${isMultiColumn ? 'grid grid-cols-2 gap-x-2 gap-y-1 text-[9.5px]' : 'space-y-1 text-[9.5px]'}`}>
                                    {activeCats.map((cat, idx) => {
                                      const isNoFill = !!cat.noFill;
                                      const strokeColor = cat.color || '#10b981';
                                      const fillColor = cat.fillColor || cat.color || '#10b981';
                                      const dashStyle = cat.outlineStyle === 'dashed'
                                        ? 'border-dashed'
                                        : cat.outlineStyle === 'dotted'
                                        ? 'border-dotted'
                                        : 'border-solid';

                                      const fullText = cat.label || cat.value;
                                      const displayText = formatLegendLabel(fullText, isMultiColumn ? 14 : 18);

                                      return (
                                        <div key={idx} className="flex items-center gap-1.5 min-w-0" title={fullText}>
                                          {isNoFill ? (
                                            <span
                                              className={`w-3 h-2 shrink-0 border ${dashStyle} bg-transparent`}
                                              style={{
                                                borderColor: strokeColor,
                                                borderWidth: cat.strokeWidth ? `${Math.min(cat.strokeWidth, 2)}px` : '1.5px'
                                              }}
                                              title="Outline Saja"
                                            />
                                          ) : (
                                            <span
                                              className={`w-3 h-2 shrink-0 border ${dashStyle}`}
                                              style={{
                                                borderColor: strokeColor,
                                                backgroundColor: fillColor,
                                                borderWidth: cat.strokeWidth ? `${Math.min(cat.strokeWidth, 2)}px` : '1px'
                                              }}
                                            />
                                          )}
                                          <span className="truncate text-[9.5px] font-medium leading-tight text-slate-800">
                                            {displayText}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <div className="pl-1 pt-0.5 flex items-center gap-1.5 text-[9.5px] text-slate-600 font-medium">
                                    {layer.type === 'line' ? (
                                      <span className="w-3.5 h-0 border-b-2 shrink-0 border-solid" style={{ borderColor: layer.color || '#3b82f6' }} />
                                    ) : layer.type === 'point' ? (
                                      <span className="w-2 h-2 rounded-full shrink-0 border border-slate-800" style={{ backgroundColor: layer.color || '#ef4444' }} />
                                    ) : layer.fillOpacity === 0 || layer.fillColor === 'transparent' ? (
                                      <span className="w-3 h-2 shrink-0 border-2 border-solid bg-transparent" style={{ borderColor: layer.color || '#10b981' }} />
                                    ) : (
                                      <span className="w-3 h-2 shrink-0 border border-slate-800" style={{ backgroundColor: layer.fillColor || layer.color || '#10b981' }} />
                                    )}
                                    <span>
                                      {layer.featureCount} fitur • {layer.totalAreaHa > 0 ? `${layer.totalAreaHa.toFixed(1)} Ha` : layer.type.toUpperCase()}
                                    </span>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Verification Signature Block (Tandatangan) */}
                  <div className="border-2 border-slate-900 p-2.5 bg-slate-50/90 rounded text-slate-800 text-xs shrink-0">
                    <p className="font-bold text-[9.5px] text-center uppercase tracking-wider text-slate-800 border-b border-slate-300 pb-0.5 mb-1.5">
                      LEMBAR PENGESAHAN &amp; VERIFIKASI
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-center">
                      <div>
                        <p className="text-[8.5px] text-slate-500">Mengetahui,</p>
                        <p className="font-bold text-[9.5px] text-slate-900 mt-0.5">Kepala Dinas</p>
                        <div className="h-9" />
                        <p className="font-bold text-[9.5px] text-slate-900 leading-tight">(...........................)</p>
                      </div>
                      <div>
                        <p className="text-[8.5px] text-slate-500">Dibuat Oleh,</p>
                        <p className="font-bold text-[9.5px] text-slate-900 mt-0.5">Operator GIS</p>
                        <div className="h-9" />
                        <p className="font-bold text-[9.5px] text-slate-900 leading-tight">(...........................)</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Portrait Stacked Layout */
              <div className="space-y-4">
                {/* Interactive Preview Map Box */}
                <div className="border-2 border-slate-900 bg-slate-200 h-80 sm:h-96 rounded relative overflow-hidden group shadow-inner">
                  <div ref={mapContainerRef} className="w-full h-full z-0" />

                  {/* Compass North Arrow Graphic */}
                  <div className="absolute top-3 right-3 bg-white/90 border border-slate-800 p-2 rounded-lg shadow-md text-center w-11 z-10 pointer-events-none">
                    <span className="font-black text-xs text-slate-900 block leading-none">U</span>
                    <span className="text-emerald-600 font-bold text-base leading-none">▲</span>
                  </div>

                  {/* Spatial Summary Overlay Badge */}
                  <div className="absolute bottom-3 left-3 bg-white/95 border border-slate-800 px-3 py-1.5 rounded-lg shadow-md z-10 text-[10px] text-slate-800 font-medium no-print">
                    <span className="font-bold text-emerald-800">{activeLayers.length} Layer Aktif</span> • {activeFeatureCount} Fitur ({activeTotalHa > 0 ? `${activeTotalHa.toFixed(1)} Ha` : 'Line/Point'})
                  </div>
                </div>

                {/* Judul Peta Block - Positioned Right Above Legenda */}
                <div className="border-2 border-slate-900 p-3 bg-slate-50/90 rounded">
                  <div className="text-center border-b border-slate-300 pb-2 mb-2">
                    <h1 className="font-black text-xs uppercase tracking-tight text-slate-800 leading-snug">
                      {mainAgencyTitle}
                    </h1>
                    <h2 className="font-black text-sm text-emerald-900 uppercase tracking-tight leading-tight mt-0.5">
                      {mapTitle}
                    </h2>
                    <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                      {subTitle}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono text-slate-700 bg-white/80 px-3 py-1 border border-slate-200 rounded">
                    <span className="font-bold text-slate-500 uppercase">SKALA:</span>
                    <span className="font-black text-slate-900 text-xs">{scaleText}</span>
                    <span className="text-[9px] text-slate-500 font-semibold">WGS 84 / UTM 48S</span>
                  </div>
                </div>

                {/* Legenda */}
                {showLegendBlock && (
                  <div className="border-2 border-slate-900 p-4 bg-slate-50/80 rounded">
                    <div className="flex items-center justify-between mb-2 border-b border-slate-300 pb-1">
                      <h3 className="font-bold text-xs uppercase underline text-slate-900">
                        Legenda
                      </h3>
                      <span className="text-[10px] text-slate-500 italic no-print">
                        *Hanya menampilkan layer aktif dari peta utama
                      </span>
                    </div>

                    {legendLayers.length === 0 ? (
                      <p className="text-xs text-slate-500 italic py-2 text-center">
                        Tidak ada legenda layer yang dipilih untuk ditampilkan.
                      </p>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs text-slate-800">
                        {legendLayers.map((layer) => {
                          const activeCats = layer.attributeSymbology?.enabled && layer.attributeSymbology.categories?.length
                            ? layer.attributeSymbology.categories.filter((cat) => !cat.hidden)
                            : [];

                          const isMultiColumn = activeCats.length > 5;

                          return (
                            <div key={layer.id} className="flex flex-col gap-1 border-b border-slate-200/80 pb-2">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="font-bold text-slate-900 truncate text-xs" title={layer.name}>
                                    {formatLegendLabel(layer.name, 25)}
                                  </span>
                                  <span className="text-[9.5px] font-mono text-slate-500 shrink-0">
                                    ({layer.featureCount} {layer.type === 'polygon' ? 'poligon' : layer.type === 'line' ? 'garis' : 'titik'})
                                  </span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => toggleLegendLayer(layer.id)}
                                  className="text-[9px] text-rose-600 hover:text-rose-800 font-semibold no-print shrink-0"
                                  title="Sembunyikan dari legenda ini"
                                >
                                  [Hapus]
                                </button>
                              </div>

                              {/* Symbology Categories if Enabled */}
                              {activeCats.length > 0 ? (
                                <div className={`pl-2 sm:pl-3 pt-1 ${isMultiColumn ? 'grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px] text-slate-700' : 'space-y-1.5 text-[11px] text-slate-700'}`}>
                                  {activeCats.map((cat, idx) => {
                                    const isNoFill = !!cat.noFill;
                                    const strokeColor = cat.color || '#10b981';
                                    const fillColor = cat.fillColor || cat.color || '#10b981';
                                    const dashStyle = cat.outlineStyle === 'dashed'
                                      ? 'border-dashed'
                                      : cat.outlineStyle === 'dotted'
                                      ? 'border-dotted'
                                      : 'border-solid';

                                    const fullText = cat.label || cat.value;
                                    const displayText = formatLegendLabel(fullText, isMultiColumn ? 16 : 22);

                                    return (
                                      <div key={idx} className="flex items-center gap-2 min-w-0" title={fullText}>
                                        {isNoFill ? (
                                          <span
                                            className={`w-3.5 h-2.5 shrink-0 border ${dashStyle} bg-transparent`}
                                            style={{
                                              borderColor: strokeColor,
                                              borderWidth: cat.strokeWidth ? `${Math.min(cat.strokeWidth, 2.5)}px` : '1.5px'
                                            }}
                                            title="Outline Saja (Tanpa Isian)"
                                          />
                                        ) : (
                                          <span
                                            className={`w-3.5 h-2.5 shrink-0 border ${dashStyle}`}
                                            style={{
                                              borderColor: strokeColor,
                                              backgroundColor: fillColor,
                                              borderWidth: cat.strokeWidth ? `${Math.min(cat.strokeWidth, 2)}px` : '1px'
                                            }}
                                          />
                                        )}
                                        <span className="truncate text-[10.5px] font-medium leading-tight text-slate-800">
                                          {displayText}
                                        </span>
                                      </div>
                                    );
                                  })}
                                </div>
                              ) : (
                                <div className="pl-2 sm:pl-3 pt-0.5 flex items-center gap-2 text-[10.5px] text-slate-600 font-medium">
                                  {layer.type === 'line' ? (
                                    <span className="w-4 h-0 border-b-2 shrink-0 border-solid" style={{ borderColor: layer.color || '#3b82f6' }} />
                                  ) : layer.type === 'point' ? (
                                    <span className="w-2.5 h-2.5 rounded-full shrink-0 border border-slate-800" style={{ backgroundColor: layer.color || '#ef4444' }} />
                                  ) : layer.fillOpacity === 0 || layer.fillColor === 'transparent' ? (
                                    <span className="w-3.5 h-2.5 shrink-0 border-2 border-solid bg-transparent" style={{ borderColor: layer.color || '#10b981' }} />
                                  ) : (
                                    <span className="w-3.5 h-2.5 shrink-0 border border-slate-800" style={{ backgroundColor: layer.fillColor || layer.color || '#10b981' }} />
                                  )}
                                  <span>
                                    {layer.featureCount} fitur • {layer.totalAreaHa > 0 ? `${layer.totalAreaHa.toFixed(1)} Ha` : layer.type.toUpperCase()}
                                  </span>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Sumber Peta & Metadata */}
                {showMapSource && (
                  <div className="border-2 border-slate-900 p-3 bg-slate-50 text-xs text-slate-700 rounded">
                    <h4 className="font-bold text-[11px] uppercase underline text-slate-900 mb-1">
                      SUMBER DATA &amp; WAKTU
                    </h4>
                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <p>• Dinas Pertanian Kab. Penukal Abab Lematang Ilir</p>
                      <p>• WebGIS Spatial Engine Leaflet &amp; qgis2web</p>
                      <p>• Tanggal Cetak: {new Date().toLocaleDateString('id-ID')}</p>
                      <p>• Sistem Koordinat: WGS 84 (EPSG:4326)</p>
                    </div>
                  </div>
                )}

                {/* Verification Signatures */}
                <div className="pt-4 flex justify-between items-end text-xs text-slate-800">
                  <div className="text-center">
                    <p className="text-[10px] text-slate-500">Mengetahui,</p>
                    <p className="font-bold underline text-slate-900 mt-1">Kepala Dinas Pertanian</p>
                    <div className="h-12" />
                    <p className="font-bold text-slate-900">(..........................................)</p>
                  </div>
                  <div className="text-center">
                    <p className="text-[10px] text-slate-500">Dibuat Oleh,</p>
                    <p className="font-bold underline text-slate-900 mt-1">Operator GIS / Pemetaan PALI</p>
                    <div className="h-12" />
                    <p className="font-bold text-slate-900">(..........................................)</p>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-3 sm:p-4 border-t border-slate-800 bg-slate-900 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0 no-print">
          <p className="text-xs text-slate-400 text-center sm:text-left">
            Klik <strong className="text-slate-200 font-bold">Kembali ke Utama</strong> untuk menutup pratinjau layout cetak dan kembali ke layar utama peta.
          </p>
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
            >
              <ArrowLeft className="w-4 h-4 text-amber-400" />
              <span>Kembali ke Utama</span>
            </button>
            <button
              type="button"
              onClick={handleTriggerPrint}
              className="flex-1 sm:flex-none px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors shadow-lg shadow-emerald-950/50"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / Simpan PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

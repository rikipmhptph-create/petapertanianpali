import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { BasemapType, GeoJSONFeature, LayerConfig, StatusCetakSawah, AttributeSymbologyConfig, LabelConfig } from '../types/gis';
import { AttributeSymbologyModal } from './AttributeSymbologyModal';
import { LayerLabelModal } from './LayerLabelModal';
import { 
  Eye, 
  EyeOff,
  Layers, 
  Maximize,
  Maximize2, 
  Navigation, 
  Ruler, 
  ZoomIn, 
  ZoomOut, 
  Compass, 
  MapPin, 
  Upload, 
  ChevronDown, 
  ChevronUp, 
  Trash2, 
  Palette, 
  Lock, 
  ShieldCheck,
  GripVertical,
  Tag
} from 'lucide-react';

interface GisMapProps {
  layers: LayerConfig[];
  activeBasemap: BasemapType;
  onSelectBasemap: (basemap: BasemapType) => void;
  basemapOpacity?: number;
  onUpdateBasemapOpacity?: (opacity: number) => void;
  onSelectFeature: (feature: GeoJSONFeature) => void;
  selectedFeatureId: string | null;
  onToggleLayer: (layerId: string) => void;
  measuredAreaHa?: number | null;
  onOpenUpload?: () => void;
  isAdmin?: boolean;
  onDeleteLayer?: (layerId: string) => void;
  onUpdateLayerColor?: (layerId: string, color: string) => void;
  onUpdateLayerSymbology?: (layerId: string, symbology: AttributeSymbologyConfig | undefined) => void;
  onUpdateLayerLabelConfig?: (layerId: string, labelConfig: LabelConfig | undefined) => void;
  onUpdateLayerOpacity?: (layerId: string, opacity: number) => void;
  onReorderLayers?: (reorderedLayers: LayerConfig[]) => void;
}

export const GisMap: React.FC<GisMapProps> = ({
  layers,
  activeBasemap,
  onSelectBasemap,
  basemapOpacity = 1,
  onUpdateBasemapOpacity,
  onSelectFeature,
  selectedFeatureId,
  onToggleLayer,
  onOpenUpload,
  isAdmin = false,
  onDeleteLayer,
  onUpdateLayerColor,
  onUpdateLayerSymbology,
  onUpdateLayerLabelConfig,
  onUpdateLayerOpacity,
  onReorderLayers
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const geoJsonLayersGroupRef = useRef<L.LayerGroup | null>(null);
  const measureLayerRef = useRef<L.LayerGroup | null>(null);

  const [cursorCoords, setCursorCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [isMeasuring, setIsMeasuring] = useState<boolean>(false);
  const [measurePoints, setMeasurePoints] = useState<L.LatLng[]>([]);
  const [measureText, setMeasureText] = useState<string | null>(null);
  const [showLayerMenu, setShowLayerMenu] = useState<boolean>(false);
  const [isLegendOpen, setIsLegendOpen] = useState<boolean>(true);
  const [symbologyModalLayer, setSymbologyModalLayer] = useState<LayerConfig | null>(null);
  const [labelModalLayer, setLabelModalLayer] = useState<LayerConfig | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [collapsedLayerIds, setCollapsedLayerIds] = useState<Record<string, boolean>>({});
  const [hiddenSymbologyLabels, setHiddenSymbologyLabels] = useState<Record<string, boolean>>({});
  const [isActiveSymbologyCollapsed, setIsActiveSymbologyCollapsed] = useState<boolean>(false);

  // Toggle Hide/Show for an active symbology label
  const toggleHideSymbologyLabel = (label: string, layerId?: string, categoryIndex?: number) => {
    if (layerId && categoryIndex !== undefined && categoryIndex >= 0) {
      const targetLayer = layers.find((l) => l.id === layerId);
      if (targetLayer) {
        handleToggleCategoryHideInLegend(targetLayer, categoryIndex);
        return;
      }
    }

    setHiddenSymbologyLabels((prev) => ({
      ...prev,
      [label]: !prev[label],
    }));
  };

  // Toggle Collapse / Expand for individual layer in Legend panel
  const toggleLayerCollapse = (layerId: string) => {
    setCollapsedLayerIds((prev) => ({
      ...prev,
      [layerId]: !prev[layerId],
    }));
  };

  // Toggle Collapse / Expand All layers in Legend panel
  const handleToggleCollapseAllLayers = () => {
    const areAllCollapsed = layers.length > 0 && layers.every((l) => collapsedLayerIds[l.id]);
    const nextState: Record<string, boolean> = {};
    layers.forEach((l) => {
      nextState[l.id] = !areAllCollapsed;
    });
    setCollapsedLayerIds(nextState);
  };

  // Drag and Drop Layer Reordering Handlers
  const handleDragStart = (e: React.DragEvent, index: number) => {
    setDraggedIndex(index);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === dropIndex) return;

    const reordered = [...layers];
    const [removed] = reordered.splice(draggedIndex, 1);
    reordered.splice(dropIndex, 0, removed);

    setDraggedIndex(null);
    if (onReorderLayers) {
      onReorderLayers(reordered);
    }
  };

  const handleMoveLayer = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= layers.length) return;

    const reordered = [...layers];
    const [removed] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, removed);

    if (onReorderLayers) {
      onReorderLayers(reordered);
    }
  };

  // Toggle Category Hide/Show directly from Legend
  const handleToggleCategoryHideInLegend = (layer: LayerConfig, categoryIndex: number) => {
    if (!layer.attributeSymbology || !onUpdateLayerSymbology) return;
    const updatedCats = layer.attributeSymbology.categories.map((c, i) => {
      if (i === categoryIndex) {
        return { ...c, hidden: !c.hidden };
      }
      return c;
    });

    onUpdateLayerSymbology(layer.id, {
      ...layer.attributeSymbology,
      categories: updatedCats
    });
  };

  // Toggle Symbology ON/OFF directly from Legend
  const handleToggleSymbologyEnabledInLegend = (layer: LayerConfig) => {
    if (!layer.attributeSymbology || !onUpdateLayerSymbology) return;
    onUpdateLayerSymbology(layer.id, {
      ...layer.attributeSymbology,
      enabled: !layer.attributeSymbology.enabled
    });
  };

  // Calculate dynamic symbology based ONLY on currently active/visible layers
  const activeSymbology = React.useMemo(() => {
    const visibleLayers = layers.filter((l) => l.visible);
    const statusMap = new Map<
      string,
      {
        count: number;
        totalAreaHa: number;
        color: string;
        dash?: boolean;
        type: string;
        layerId?: string;
        categoryIndex?: number;
        isHiddenInLayer?: boolean;
        noFill?: boolean;
        outlineStyle?: string;
        strokeWidth?: number;
      }
    >();

    visibleLayers.forEach((layer) => {
      if (!layer.geoJsonData?.features) return;

      if (layer.attributeSymbology?.enabled && layer.attributeSymbology.field && layer.attributeSymbology.categories?.length) {
        const field = layer.attributeSymbology.field;
        layer.geoJsonData.features.forEach((feat) => {
          const props = feat.properties || {};
          const val = String(props[field] ?? '').trim();
          const area = Number(props.luas_ha) || 0;

          const catIdx = layer.attributeSymbology?.categories.findIndex(
            c => String(c.value).trim().toLowerCase() === val.toLowerCase()
          );
          const matched = catIdx !== undefined && catIdx >= 0 ? layer.attributeSymbology.categories[catIdx] : null;

          const labelStr = matched ? `${matched.label}` : (val || 'Tanpa Atribut');
          const color = matched ? (matched.color || matched.fillColor) : (layer.color || '#10b981');
          const isHiddenInLayer = matched ? !!matched.hidden : false;
          const noFill = matched ? !!matched.noFill : false;
          const outlineStyle = matched ? matched.outlineStyle : undefined;
          const strokeWidth = matched ? matched.strokeWidth : undefined;

          if (!statusMap.has(labelStr)) {
            statusMap.set(labelStr, {
              count: 1,
              totalAreaHa: area,
              color,
              dash: false,
              type: layer.type,
              layerId: layer.id,
              categoryIndex: catIdx !== undefined && catIdx >= 0 ? catIdx : undefined,
              isHiddenInLayer,
              noFill,
              outlineStyle,
              strokeWidth
            });
          } else {
            const item = statusMap.get(labelStr)!;
            item.count += 1;
            item.totalAreaHa += area;
          }
        });
      } else {
        layer.geoJsonData.features.forEach((feat) => {
          const props = feat.properties || {};
          const statusStr =
            props.status_cetak_sawah ||
            props.status ||
            props.kategori ||
            props.jenis_irigasi ||
            layer.name;

          let color = layer.color || '#10b981';
          let dash = false;

          if (statusStr.includes('Eksisting')) {
            color = '#059669';
          } else if (statusStr.includes('Cetak Sawah Baru') || statusStr.includes('Terrealisasi')) {
            color = '#10b981';
          } else if (statusStr.includes('Potensi') || statusStr.includes('Rencana')) {
            color = '#f59e0b';
            dash = true;
          } else if (statusStr.includes('Kendala') || statusStr.includes('Lahan')) {
            color = '#ef4444';
          }

          const area = Number(props.luas_ha) || 0;

          if (!statusMap.has(statusStr)) {
            statusMap.set(statusStr, {
              count: 1,
              totalAreaHa: area,
              color,
              dash,
              type: layer.type,
              layerId: layer.id
            });
          } else {
            const item = statusMap.get(statusStr)!;
            item.count += 1;
            item.totalAreaHa += area;
          }
        });
      }
    });

    return Array.from(statusMap.entries()).map(([label, stats]) => ({
      label,
      ...stats,
    }));
  }, [layers]);

  // Basemap URLs
  const basemapUrls: Record<BasemapType, { url: string; attribution: string }> = {
    satellite: {
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attribution: '&copy; Esri, Maxar, Earthstar Geographics, CNES/Airbus DS'
    },
    osm: {
      url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenStreetMap contributors'
    },
    dark: {
      url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
      attribution: '&copy; OpenStreetMap &copy; CARTO'
    },
    topo: {
      url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
      attribution: '&copy; OpenTopoMap contributors'
    }
  };

  // 1. Initialize Map instance
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    if (mapContainerRef.current) {
      delete (mapContainerRef.current as any)._leaflet_id;
    }

    // Center over Penukal Abab Lematang Ilir (PALI), Sumatera Selatan
    const map = L.map(mapContainerRef.current, {
      center: [-3.220, 104.085],
      zoom: 12,
      zoomControl: false
    });

    // Add default basemap
    const initialTile = L.tileLayer(basemapUrls[activeBasemap].url, {
      attribution: basemapUrls[activeBasemap].attribution,
      maxZoom: 19
    }).addTo(map);

    tileLayerRef.current = initialTile;

    // Create layer groups
    const geoGroup = L.layerGroup().addTo(map);
    geoJsonLayersGroupRef.current = geoGroup;

    const mGroup = L.layerGroup().addTo(map);
    measureLayerRef.current = mGroup;

    // Track mouse coordinates
    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      setCursorCoords({ lat: e.latlng.lat, lng: e.latlng.lng });
    });

    mapRef.current = map;

    // Initial fit bounds to PALI layers if available
    const initTimer = setTimeout(() => {
      if (!mapRef.current || !(mapRef.current as any)._mapPane) return;
      let allBounds: L.LatLngBounds | null = null;
      layers.forEach(l => {
        if (l.visible && l.geoJsonData) {
          const lBounds = L.geoJSON(l.geoJsonData as any).getBounds();
          if (lBounds.isValid()) {
            if (!allBounds) allBounds = lBounds;
            else allBounds.extend(lBounds);
          }
        }
      });
      if (allBounds && mapRef.current && (mapRef.current as any)._mapPane) {
        try {
          mapRef.current.fitBounds(allBounds, { padding: [40, 40] });
        } catch (err) {
          // Safe catch
        }
      }
    }, 300);

    return () => {
      clearTimeout(initTimer);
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
  }, []);

  // 2. Handle Basemap Switch & Opacity
  useEffect(() => {
    if (!mapRef.current) return;
    if (tileLayerRef.current) {
      mapRef.current.removeLayer(tileLayerRef.current);
    }
    const newTile = L.tileLayer(basemapUrls[activeBasemap].url, {
      attribution: basemapUrls[activeBasemap].attribution,
      maxZoom: 19,
      opacity: basemapOpacity
    }).addTo(mapRef.current);

    tileLayerRef.current = newTile;
  }, [activeBasemap]);

  useEffect(() => {
    if (tileLayerRef.current) {
      tileLayerRef.current.setOpacity(basemapOpacity);
    }
  }, [basemapOpacity]);

  // Color mapper based on Status Cetak Sawah
  const getFeatureColor = (status?: StatusCetakSawah): string => {
    switch (status) {
      case 'Sawah Eksisting (Irigasi Teknis)':
        return '#059669'; // Emerald
      case 'Cetak Sawah Baru (Terrealisasi)':
        return '#10b981'; // Mint Green / Neon
      case 'Potensi Cetak Sawah (Rencana)':
        return '#f59e0b'; // Amber / Orange
      case 'Kendala Irigasi/Lahan':
        return '#ef4444'; // Red
      default:
        return '#10b981';
    }
  };

  // 3. Render Vector Layers (GeoJSON)
  useEffect(() => {
    if (!mapRef.current || !geoJsonLayersGroupRef.current) return;

    const geoGroup = geoJsonLayersGroupRef.current;
    geoGroup.clearLayers();

    // Render layers in reverse order so layer #0 in the legend list is added last (renders on TOP in Leaflet)
    [...layers].reverse().forEach((layer) => {
      if (!layer.visible || !layer.geoJsonData) return;

      const leafletGeoJson = L.geoJSON(layer.geoJsonData as any, {
        filter: (feature) => {
          if (!layer.visible) return false;
          const attrVal = String(feature?.properties?.[layer.attributeSymbology?.field || ''] ?? '').trim();
          const statusStr = String(
            feature?.properties?.status_cetak_sawah ||
            feature?.properties?.status ||
            feature?.properties?.kategori ||
            feature?.properties?.jenis_irigasi ||
            layer.name
          );

          if (layer.attributeSymbology?.enabled && layer.attributeSymbology.field && layer.attributeSymbology.categories?.length) {
            const matchedCat = layer.attributeSymbology.categories.find(
              c => String(c.value).trim().toLowerCase() === attrVal.toLowerCase()
            );
            if (matchedCat) {
              const catLabel = matchedCat.label || matchedCat.value;
              if (matchedCat.hidden || hiddenSymbologyLabels[catLabel] || hiddenSymbologyLabels[attrVal]) {
                return false;
              }
            }
          } else {
            if (hiddenSymbologyLabels[statusStr] || hiddenSymbologyLabels[layer.name]) {
              return false;
            }
          }
          return true;
        },

        style: (feature) => {
          const isSelected = feature?.properties?.id === selectedFeatureId;

          let strokeColor = layer.color;
          let fillColor = layer.fillColor || layer.color;
          let fillOpacity = isSelected ? 0.75 : (layer.fillOpacity ?? 0.6);
          let dashArray: string | undefined = feature?.properties?.status_cetak_sawah === 'Potensi Cetak Sawah (Rencana)' ? '5, 5' : undefined;
          let weight = isSelected ? 3.5 : (layer.type === 'line' ? 3 : 1.5);

          const attrVal = String(feature?.properties?.[layer.attributeSymbology?.field || ''] ?? '').trim();
          const statusStr = String(
            feature?.properties?.status_cetak_sawah ||
            feature?.properties?.status ||
            feature?.properties?.kategori ||
            feature?.properties?.jenis_irigasi ||
            layer.name
          );

          // Attribute-based symbology check
          if (layer.attributeSymbology?.enabled && layer.attributeSymbology.field && layer.attributeSymbology.categories?.length) {
            const matchedCat = layer.attributeSymbology.categories.find(
              c => String(c.value).trim().toLowerCase() === attrVal.toLowerCase()
            );
            if (matchedCat) {
              const catLabel = matchedCat.label || matchedCat.value;
              if (matchedCat.hidden || hiddenSymbologyLabels[catLabel] || hiddenSymbologyLabels[attrVal]) {
                return {
                  color: 'transparent',
                  fillColor: 'transparent',
                  fillOpacity: 0,
                  opacity: 0,
                  weight: 0,
                  interactive: false
                };
              }
              strokeColor = matchedCat.color || matchedCat.fillColor || strokeColor;

              // Handle noFill (Outline Only)
              if (matchedCat.noFill) {
                fillColor = 'transparent';
                fillOpacity = 0;
              } else {
                fillColor = matchedCat.fillColor || matchedCat.color || fillColor;
              }

              // Handle outlineStyle (solid, dashed, dotted, double)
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

              // Handle strokeWidth
              if (matchedCat.strokeWidth) {
                weight = isSelected ? matchedCat.strokeWidth + 1.5 : matchedCat.strokeWidth;
              }
            }
          } else {
            if (hiddenSymbologyLabels[statusStr] || hiddenSymbologyLabels[layer.name]) {
              return {
                color: 'transparent',
                fillColor: 'transparent',
                fillOpacity: 0,
                opacity: 0,
                weight: 0,
                interactive: false
              };
            }

            const statusColor = getFeatureColor(feature?.properties?.status_cetak_sawah);
            const featFill = feature?.properties?.fillColor || feature?.properties?.fill;
            const featStroke = feature?.properties?.color || feature?.properties?.stroke;

            strokeColor = featStroke || layer.color || statusColor;
            fillColor = featFill || layer.fillColor || layer.color || statusColor;
          }

          const layerOp = layer.opacity ?? 1;
          return {
            color: isSelected ? '#38bdf8' : strokeColor,
            weight: weight,
            fillColor: fillColor,
            fillOpacity: fillOpacity * layerOp,
            opacity: isSelected ? 1 : layerOp,
            dashArray: dashArray
          };
        },

        pointToLayer: (feature, latlng) => {
          const attrVal = String(feature?.properties?.[layer.attributeSymbology?.field || ''] ?? '').trim();
          let ptColor = layer.color || '#f59e0b';
          let ptFill = layer.color || '#f59e0b';
          let ptFillOpacity = 0.9;
          let ptWeight = 2;

          if (layer.attributeSymbology?.enabled && layer.attributeSymbology.field && layer.attributeSymbology.categories?.length) {
            const matchedCat = layer.attributeSymbology.categories.find(
              c => String(c.value).trim().toLowerCase() === attrVal.toLowerCase()
            );
            if (matchedCat) {
              ptColor = matchedCat.color || ptColor;
              ptFill = matchedCat.noFill ? 'transparent' : (matchedCat.fillColor || matchedCat.color || ptFill);
              ptFillOpacity = matchedCat.noFill ? 0 : 0.9;
              if (matchedCat.strokeWidth) ptWeight = matchedCat.strokeWidth;
            }
          }

          const layerOp = layer.opacity ?? 1;
          return L.circleMarker(latlng, {
            radius: 8,
            fillColor: ptFill,
            color: ptColor,
            weight: ptWeight,
            opacity: layerOp,
            fillOpacity: ptFillOpacity * layerOp
          });
        },

        onEachFeature: (feature, leafletLayer) => {
          const props = feature.properties || {};

          // Popup HTML Content
          const popupContent = document.createElement('div');
          popupContent.className = 'p-1 text-slate-100 min-w-[250px] max-w-[320px]';

          const statusBg = props.status_cetak_sawah === 'Cetak Sawah Baru (Terrealisasi)'
            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
            : props.status_cetak_sawah === 'Potensi Cetak Sawah (Rencana)'
            ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
            : 'bg-blue-500/20 text-blue-300 border-blue-500/30';

          // Extract additional custom fields
          const standardKeys = new Set(['id', 'nib', 'nama_petani', 'nama', 'kelompok_tani', 'status_cetak_sawah', 'luas_ha', 'luas_m2', 'jenis_irigasi', 'kecamatan', 'desa', 'kabupaten', 'foto_url']);
          const customAttrEntries = Object.entries(props).filter(([k]) => !standardKeys.has(k) && typeof props[k] !== 'object');

          const customAttrRows = customAttrEntries.slice(0, 5).map(([k, v]) => `
            <div class="flex justify-between text-[11px] py-0.5 border-b border-slate-800/60">
              <span class="text-slate-400 font-medium capitalize">${k.replace(/_/g, ' ')}:</span>
              <span class="font-bold text-slate-200 truncate max-w-[140px]">${String(v)}</span>
            </div>
          `).join('');

          popupContent.innerHTML = `
            <div class="mb-2 pb-2 border-b border-slate-700/60">
              <div class="flex items-center justify-between mb-1">
                <span class="text-[10px] bg-slate-800 text-amber-300 font-extrabold px-2 py-0.5 rounded border border-slate-700/80">
                  Layer: ${layer.name}
                </span>
                <span class="text-[10px] font-mono tracking-wider text-slate-400">${props.nib || 'FEATURE-ID'}</span>
              </div>
              <h4 class="font-bold text-sm text-white">${props.nama_petani || props.nama || props.kecamatan || layer.name}</h4>
              ${props.kelompok_tani ? `<p class="text-xs text-slate-300 font-medium">${props.kelompok_tani}</p>` : ''}
            </div>
            
            <div class="space-y-1.5 text-xs text-slate-300">
              ${props.status_cetak_sawah ? `
              <div class="inline-block px-2 py-0.5 rounded text-[11px] font-semibold border ${statusBg} mb-1">
                ${props.status_cetak_sawah}
              </div>` : ''}
              
              ${props.luas_ha ? `
              <div class="flex justify-between">
                <span class="text-slate-400">Luas:</span>
                <span class="font-bold text-emerald-400 font-mono">${props.luas_ha} Ha ${props.luas_m2 ? `(${props.luas_m2.toLocaleString('id-ID')} m²)` : ''}</span>
              </div>` : ''}

              ${props.jenis_irigasi ? `
              <div class="flex justify-between">
                <span class="text-slate-400">Irigasi:</span>
                <span class="font-semibold text-slate-200">${props.jenis_irigasi}</span>
              </div>` : ''}

              ${(props.desa || props.kecamatan) ? `
              <div class="flex justify-between">
                <span class="text-slate-400">Lokasi:</span>
                <span class="text-slate-200">${props.desa ? `Desa ${props.desa}, ` : ''}${props.kecamatan ? `Kec. ${props.kecamatan}` : ''}</span>
              </div>` : ''}

              ${customAttrRows ? `
              <div class="mt-2 pt-1.5 border-t border-slate-700/60 space-y-0.5">
                <span class="text-[10px] text-emerald-400 font-bold block mb-1">Atribut Tambahan:</span>
                ${customAttrRows}
              </div>` : ''}
            </div>

            <button id="popup-btn-${props.id || Math.random().toString(36).substr(2, 5)}" class="mt-3 w-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-1.5 px-3 rounded-lg transition-colors flex items-center justify-center gap-1 cursor-pointer shadow-md">
              <span>Buka Detail Atribut Feature</span>
            </button>
          `;

          leafletLayer.bindPopup(popupContent, { maxWidth: 320 });

          // Event bindings
          leafletLayer.on('popupopen', () => {
            const btn = popupContent.querySelector('button');
            if (btn) {
              btn.onclick = () => {
                onSelectFeature(feature as GeoJSONFeature);
              };
            }
          });

          leafletLayer.on('click', () => {
            onSelectFeature(feature as GeoJSONFeature);
            focusFeatureOnLeftSide(feature as GeoJSONFeature);
          });
        }
      });

      geoGroup.addLayer(leafletGeoJson);

      // Render spatial feature labels if labelConfig is active
      if (layer.labelConfig?.enabled && layer.labelConfig?.field) {
        const cfg = layer.labelConfig;
        const fieldKey = cfg.field;

        leafletGeoJson.eachLayer((featLayer: any) => {
          const feature = featLayer.feature;
          if (!feature || !feature.properties) return;

          // Check if feature is hidden by active symbology category filter
          const attrVal = String(feature?.properties?.[layer.attributeSymbology?.field || ''] ?? '').trim();
          const statusStr = String(
            feature?.properties?.status_cetak_sawah ||
            feature?.properties?.status ||
            feature?.properties?.kategori ||
            feature?.properties?.jenis_irigasi ||
            layer.name
          );

          if (layer.attributeSymbology?.enabled && layer.attributeSymbology.field && layer.attributeSymbology.categories?.length) {
            const matchedCat = layer.attributeSymbology.categories.find(
              c => String(c.value).trim().toLowerCase() === attrVal.toLowerCase()
            );
            if (matchedCat && (matchedCat.hidden || hiddenSymbologyLabels[matchedCat.label || matchedCat.value] || hiddenSymbologyLabels[attrVal])) {
              return;
            }
          } else {
            if (hiddenSymbologyLabels[statusStr] || hiddenSymbologyLabels[layer.name]) {
              return;
            }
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
              className: 'gis-layer-label-marker',
              html: labelHtml,
              iconSize: [0, 0],
              iconAnchor: [0, 0]
            });

            const labelMarker = L.marker(centerLatLng, {
              icon: labelIcon,
              interactive: false,
              zIndexOffset: 1000
            });

            geoGroup.addLayer(labelMarker);
          }
        });
      }
    });
  }, [layers, selectedFeatureId, hiddenSymbologyLabels]);

  // Helper to zoom in and focus on a feature on the LEFT side of the screen (uncovered by the RIGHT attribute modal)
  const focusFeatureOnLeftSide = (feature: GeoJSONFeature) => {
    if (!mapRef.current || !(mapRef.current as any)._mapPane || !feature.geometry) return;
    try {
      const tempLayer = L.geoJSON(feature as any);
      const bounds = tempLayer.getBounds();
      if (!bounds || !bounds.isValid()) return;

      const windowWidth = window.innerWidth;
      const isMobile = windowWidth < 768;

      // Right attribute dialog width is ~512px to 576px on desktop/laptop
      const rightPadding = isMobile
        ? 40
        : windowWidth < 1024
          ? 400
          : 540;

      const leftPadding = isMobile ? 40 : 80;
      const topPadding = 80;
      const bottomPadding = 80;

      if (mapRef.current && (mapRef.current as any)._mapPane) {
        mapRef.current.fitBounds(bounds, {
          paddingTopLeft: [leftPadding, topPadding],
          paddingBottomRight: [rightPadding, bottomPadding],
          maxZoom: 17,
          animate: true,
          duration: 0.8
        });
      }
    } catch (err) {
      console.error('Gagal zoom ke fitur:', err);
    }
  };

  // 4. Center & Zoom In map when selected feature changes
  useEffect(() => {
    if (!selectedFeatureId || !mapRef.current || !(mapRef.current as any)._mapPane) return;

    layers.forEach(l => {
      if (!l.visible) return;
      l.geoJsonData?.features.forEach(f => {
        if (f.properties?.id === selectedFeatureId && f.geometry) {
          focusFeatureOnLeftSide(f as GeoJSONFeature);
        }
      });
    });
  }, [selectedFeatureId, layers]);

  // Zoom map to fit the full extent bounds of a layer
  const handleZoomToLayer = (layer: LayerConfig) => {
    if (!mapRef.current || !(mapRef.current as any)._mapPane || !layer.geoJsonData?.features?.length) return;
    try {
      const tempGeoJson = L.geoJSON(layer.geoJsonData as any);
      const bounds = tempGeoJson.getBounds();
      if (bounds && bounds.isValid() && mapRef.current && (mapRef.current as any)._mapPane) {
        mapRef.current.fitBounds(bounds, { padding: [60, 60], maxZoom: 17, animate: true });
      }
    } catch (err) {
      console.error("Gagal zoom ke layer:", err);
    }
  };

  // 5. Measure Tool Logic
  const handleMapClickForMeasure = (e: L.LeafletMouseEvent) => {
    if (!isMeasuring) return;
    const newPt = e.latlng;
    setMeasurePoints((prev) => {
      const updated = [...prev, newPt];
      
      // Calculate distance/area
      if (updated.length >= 2) {
        let totalDistMeter = 0;
        for (let i = 0; i < updated.length - 1; i++) {
          totalDistMeter += updated[i].distanceTo(updated[i + 1]);
        }
        
        if (updated.length >= 3) {
          // Polygon Area Calculation using Shoelace formula or Leaflet GeometryUtil
          let areaM2 = 0;
          if ((L as any).GeometryUtil && (L as any).GeometryUtil.geodesicArea) {
            areaM2 = (L as any).GeometryUtil.geodesicArea(updated);
          } else {
            // Geodesic Shoelace approximation
            const RAD = Math.PI / 180;
            const R = 6378137;
            let total = 0;
            for (let i = 0; i < updated.length; i++) {
              const p1 = updated[i];
              const p2 = updated[(i + 1) % updated.length];
              total += (p2.lng * RAD - p1.lng * RAD) * (2 + Math.sin(p1.lat * RAD) + Math.sin(p2.lat * RAD));
            }
            areaM2 = Math.abs((total * R * R) / 2);
          }
          const areaHa = (areaM2 / 10000).toFixed(2);
          setMeasureText(`Jarak: ${(totalDistMeter / 1000).toFixed(2)} km | Luas: ${areaHa} Ha (${Math.round(areaM2).toLocaleString('id-ID')} m²)`);
        } else {
          setMeasureText(`Jarak Total: ${(totalDistMeter / 1000).toFixed(2)} km (${Math.round(totalDistMeter)} m)`);
        }
      }
      return updated;
    });
  };

  useEffect(() => {
    if (!mapRef.current) return;
    const map = mapRef.current;

    if (isMeasuring) {
      map.on('click', handleMapClickForMeasure as any);
    } else {
      map.off('click', handleMapClickForMeasure as any);
      setMeasurePoints([]);
      setMeasureText(null);
      if (measureLayerRef.current) measureLayerRef.current.clearLayers();
    }

    return () => {
      map.off('click', handleMapClickForMeasure as any);
    };
  }, [isMeasuring]);

  // Update measurement graphics
  useEffect(() => {
    if (!measureLayerRef.current || measurePoints.length === 0) return;
    const mGroup = measureLayerRef.current;
    mGroup.clearLayers();

    // Draw markers
    measurePoints.forEach((pt, idx) => {
      const marker = L.circleMarker(pt, {
        radius: 6,
        color: '#38bdf8',
        fillColor: '#ffffff',
        fillOpacity: 1
      });
      mGroup.addLayer(marker);
    });

    if (measurePoints.length >= 2) {
      const polyline = L.polyline(measurePoints, { color: '#38bdf8', weight: 3, dashArray: '6, 6' });
      mGroup.addLayer(polyline);
    }

    if (measurePoints.length >= 3) {
      const polygon = L.polygon(measurePoints, { color: '#38bdf8', fillColor: '#0284c7', fillOpacity: 0.3 });
      mGroup.addLayer(polygon);
    }
  }, [measurePoints]);

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();
  const handleFitAll = () => {
    if (!mapRef.current) return;
    let allBounds: L.LatLngBounds | null = null;
    layers.forEach(l => {
      if (l.visible && l.geoJsonData) {
        const lBounds = L.geoJSON(l.geoJsonData as any).getBounds();
        if (lBounds.isValid()) {
          if (!allBounds) allBounds = lBounds;
          else allBounds.extend(lBounds);
        }
      }
    });
    if (allBounds) {
      mapRef.current.fitBounds(allBounds, { padding: [40, 40] });
    }
  };

  return (
    <div className="relative w-full h-full bg-slate-950 overflow-hidden flex flex-col">
      {/* Map Element */}
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Floating Header Bar Controls */}
      <div className="absolute top-4 left-4 z-10 flex flex-wrap items-center gap-2">
        <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-1.5 flex items-center shadow-2xl">
          <button
            onClick={() => setShowLayerMenu(!showLayerMenu)}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              showLayerMenu ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
            }`}
          >
            <Layers className="w-4 h-4 text-emerald-400" />
            <span>Layer QGIS ({layers.filter(l => l.visible).length})</span>
          </button>

          <div className="h-4 w-px bg-slate-700 mx-2" />

          {/* Basemap buttons & Opacity */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => onSelectBasemap('satellite')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                activeBasemap === 'satellite' ? 'bg-slate-700 text-emerald-400 border border-emerald-500/40' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Satelit
            </button>
            <button
              onClick={() => onSelectBasemap('osm')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                activeBasemap === 'osm' ? 'bg-slate-700 text-emerald-400 border border-emerald-500/40' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              OSM Jalan
            </button>
            <button
              onClick={() => onSelectBasemap('dark')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                activeBasemap === 'dark' ? 'bg-slate-700 text-emerald-400 border border-emerald-500/40' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Dark Canvas
            </button>
            <button
              onClick={() => onSelectBasemap('topo')}
              className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                activeBasemap === 'topo' ? 'bg-slate-700 text-emerald-400 border border-emerald-500/40' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Topografi
            </button>

            <div className="h-4 w-px bg-slate-700/80 mx-1" />

            <div className="flex items-center gap-1.5 px-1 text-[10px]" title="Atur Opacity Peta Dasar (Basemap)">
              <span className="text-slate-400 font-medium shrink-0 hidden sm:inline">Opacity:</span>
              <input
                type="range"
                min="0"
                max="100"
                value={Math.round((basemapOpacity ?? 1) * 100)}
                onChange={(e) => {
                  if (onUpdateBasemapOpacity) {
                    onUpdateBasemapOpacity(parseFloat(e.target.value) / 100);
                  }
                }}
                className="w-16 sm:w-20 accent-emerald-500 h-1 bg-slate-800 rounded-lg cursor-pointer"
              />
              <span className="font-mono font-bold text-emerald-400 shrink-0 w-7 text-right">
                {Math.round((basemapOpacity ?? 1) * 100)}%
              </span>
            </div>
          </div>
        </div>

        {/* Measure Tool Button */}
        <button
          onClick={() => setIsMeasuring(!isMeasuring)}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold backdrop-blur-md border shadow-xl transition-all cursor-pointer ${
            isMeasuring
              ? 'bg-sky-600 border-sky-400 text-white animate-pulse'
              : 'bg-slate-900/90 border-slate-700/80 text-slate-200 hover:bg-slate-800'
          }`}
        >
          <Ruler className="w-4 h-4 text-sky-400" />
          <span>{isMeasuring ? 'Ukur Luas (Klik Peta)' : 'Ukur Spasial'}</span>
        </button>

        {/* Upload File Button */}
        {onOpenUpload && (
          <button
            onClick={onOpenUpload}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 border border-emerald-400/50 text-white shadow-xl transition-all cursor-pointer"
          >
            <Upload className="w-4 h-4 text-emerald-200" />
            <span>+ Upload File Spasial</span>
          </button>
        )}
      </div>

      {/* Layer Control Menu Popup */}
      {showLayerMenu && (
        <div className="absolute top-16 left-4 z-20 w-80 bg-slate-900/95 backdrop-blur-xl border border-slate-700 rounded-xl p-4 shadow-2xl animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-400" />
              Daftar Lapisan QGIS
            </h3>
            <span className="text-[10px] text-emerald-400 bg-emerald-950/80 border border-emerald-800/80 px-2 py-0.5 rounded-full font-mono">
              qgis2web EPSG:4326
            </span>
          </div>

          <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
            {layers.map((layer) => (
              <div
                key={layer.id}
                className="bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 rounded-lg p-2.5 space-y-2 transition-colors"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3.5 h-3.5 rounded-sm shrink-0 border border-white/20"
                      style={{ backgroundColor: layer.fillColor || layer.color }}
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-100 truncate">{layer.name}</p>
                      <p className="text-[10px] text-slate-400 truncate">
                        {layer.featureCount} fitur {layer.totalAreaHa > 0 ? `• ${layer.totalAreaHa.toFixed(1)} Ha` : ''}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => onToggleLayer(layer.id)}
                    className={`p-1.5 rounded-md transition-colors cursor-pointer shrink-0 ml-2 ${
                      layer.visible ? 'bg-emerald-600/30 text-emerald-400 hover:bg-emerald-600/50' : 'bg-slate-700 text-slate-500 hover:text-slate-300'
                    }`}
                    title={layer.visible ? 'Sembunyikan Layer' : 'Tampilkan Layer'}
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>

                {/* Layer Opacity Slider */}
                <div className="flex items-center gap-2 pt-1 border-t border-slate-700/50 text-[10px]">
                  <span className="text-slate-400 font-semibold shrink-0">Opacity:</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={Math.round((layer.opacity ?? 1) * 100)}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value) / 100;
                      if (onUpdateLayerOpacity) {
                        onUpdateLayerOpacity(layer.id, val);
                      }
                    }}
                    className="w-full accent-emerald-500 h-1 bg-slate-900 rounded cursor-pointer"
                  />
                  <span className="font-mono font-bold text-emerald-400 shrink-0 w-8 text-right">
                    {Math.round((layer.opacity ?? 1) * 100)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Measuring Tool HUD readout */}
      {isMeasuring && (
        <div className="absolute top-16 right-4 z-20 bg-sky-950/90 border border-sky-500/50 text-sky-100 px-4 py-2.5 rounded-xl backdrop-blur-md shadow-2xl max-w-md">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-sky-400 flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5" />
              Mode Pengukuran GIS
            </span>
            <button
              onClick={() => setIsMeasuring(false)}
              className="text-[10px] bg-sky-900/80 hover:bg-sky-800 px-2 py-0.5 rounded text-sky-200"
            >
              Selesai
            </button>
          </div>
          <p className="text-xs font-mono font-medium text-white">
            {measureText || 'Klik titik-titik di peta untuk membentuk poligon pengukuran...'}
          </p>
        </div>
      )}

      {/* Floating Map Action Zoom Controls (Right Side) */}
      <div className="absolute bottom-6 right-4 z-10 flex flex-col gap-2">
        <div className="bg-slate-900/90 backdrop-blur-md border border-slate-700/80 rounded-xl p-1 flex flex-col shadow-2xl">
          <button
            onClick={handleZoomIn}
            className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title="Perbesar"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={handleZoomOut}
            className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title="Perkecil"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <div className="w-full h-px bg-slate-800 my-0.5" />
          <button
            onClick={handleFitAll}
            className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title="Fit Seluruh Bidang"
          >
            <Maximize className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Floating Legend Panel (Bottom Left) */}
      {!isLegendOpen ? (
        <button
          onClick={() => setIsLegendOpen(true)}
          className="absolute bottom-6 left-4 z-10 bg-slate-900/95 hover:bg-slate-800 backdrop-blur-md border border-slate-700/80 rounded-xl px-3.5 py-2 shadow-2xl flex items-center gap-2 text-xs font-bold text-slate-200 transition-all cursor-pointer group"
        >
          <Compass className="w-4 h-4 text-emerald-400 group-hover:rotate-45 transition-transform" />
          <span>Tampilkan Legenda ({layers.filter(l => l.visible).length}/{layers.length})</span>
          <ChevronUp className="w-4 h-4 text-slate-400" />
        </button>
      ) : (
        <div className="absolute bottom-6 left-4 z-10 bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-xl p-3 shadow-2xl max-w-xs sm:w-80 max-h-96 overflow-y-auto animate-in fade-in slide-in-from-bottom-2 duration-200">
          <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-800">
            <div className="flex items-center gap-1.5">
              <Compass className="w-3.5 h-3.5 text-emerald-400" />
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Legenda &amp; Lapisan Spasial PALI
              </h4>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] text-emerald-400 bg-emerald-950/80 border border-emerald-800/80 px-1.5 py-0.5 rounded font-mono">
                {layers.filter(l => l.visible).length}/{layers.length}
              </span>
              <button
                onClick={() => setIsLegendOpen(false)}
                title="Sembunyikan Panel Legenda"
                className="p-1 text-slate-400 hover:text-white hover:bg-slate-800 rounded transition-colors cursor-pointer"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Dynamic Layers Legend */}
          <div className="space-y-2 text-xs">
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider flex items-center justify-between gap-2">
              <span>Urutan Lapisan (Tumpukan Z-Index)</span>
              <button
                type="button"
                onClick={handleToggleCollapseAllLayers}
                className="text-[10px] text-amber-400 hover:text-amber-300 font-bold hover:underline transition-colors cursor-pointer shrink-0"
                title="Ciutkan atau Buka Seluruh Rincian Lapisan"
              >
                {layers.length > 0 && layers.every((l) => collapsedLayerIds[l.id]) ? '▲ Buka Semua' : '▼ Ciutkan Semua'}
              </button>
            </div>
            {layers.map((layer, idx) => {
              const isAttrSymActive = layer.attributeSymbology?.enabled && layer.attributeSymbology.categories?.length;
              const isCollapsed = !!collapsedLayerIds[layer.id];

              return (
                <div
                  key={layer.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, idx)}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, idx)}
                  className={`p-2 rounded-xl border transition-all flex flex-col gap-2 ${
                    draggedIndex === idx
                      ? 'bg-emerald-950/80 border-emerald-500 shadow-xl'
                      : layer.visible
                      ? 'bg-slate-800/90 border-slate-700 text-slate-200'
                      : 'bg-slate-900/50 border-slate-800 text-slate-500 opacity-60'
                  }`}
                >
                  {/* Layer Header Row */}
                  <div className="flex items-center justify-between gap-1.5">
                    {/* Reorder Grip & Arrows */}
                    <div className="flex items-center gap-1 shrink-0">
                      <div
                        className="cursor-grab active:cursor-grabbing p-0.5 text-slate-500 hover:text-slate-300"
                        title="Tarik / Drag untuk Memindahkan Urutan Lapisan"
                      >
                        <GripVertical className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/80 border border-emerald-800/80 px-1 rounded">
                        #{idx + 1}
                      </span>
                      <div className="flex flex-col gap-0.5">
                        <button
                          type="button"
                          onClick={() => handleMoveLayer(idx, 'up')}
                          disabled={idx === 0}
                          className="text-slate-400 hover:text-white disabled:opacity-30 disabled:hover:text-slate-400 p-0.5"
                          title="Pindahkan Layer Ke Atas"
                        >
                          <ChevronUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveLayer(idx, 'down')}
                          disabled={idx === layers.length - 1}
                          className="text-slate-400 hover:text-white disabled:opacity-30 disabled:hover:text-slate-400 p-0.5"
                          title="Pindahkan Layer Ke Bawah"
                        >
                          <ChevronDown className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    {/* Layer Symbol & Name */}
                    <div className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer" onClick={() => toggleLayerCollapse(layer.id)}>
                      {layer.type === 'line' ? (
                        <span
                          className="w-4 h-1 rounded shrink-0"
                          style={{ backgroundColor: layer.color || '#06b6d4' }}
                        />
                      ) : layer.type === 'point' ? (
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border border-white/20"
                          style={{ backgroundColor: layer.fillColor || layer.color || '#f59e0b' }}
                        />
                      ) : (
                        <span
                          className="w-3.5 h-3.5 rounded-xs shrink-0 border border-white/20"
                          style={{ backgroundColor: layer.fillColor || layer.color || '#10b981' }}
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-xs truncate leading-tight text-white">{layer.name}</p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {layer.featureCount} Fitur {layer.totalAreaHa > 0 ? `• ${layer.totalAreaHa.toFixed(1)} Ha` : ''}
                        </p>
                      </div>
                    </div>

                    {/* Actions: Zoom to Fit, Show/Hide Layer, Collapse, & Delete */}
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleZoomToLayer(layer);
                        }}
                        title="Zoom to Fit - Fokus peta ke seluruh batas layer ini"
                        className="p-1 rounded bg-sky-950/80 text-sky-400 hover:bg-sky-900 border border-sky-800/80 transition-colors cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5 text-sky-400" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleLayer(layer.id)}
                        title={layer.visible ? "Sembunyikan Lapisan (Hide Layer)" : "Tampilkan Lapisan (Show Layer)"}
                        className={`p-1 rounded transition-colors cursor-pointer ${
                          layer.visible
                            ? 'bg-emerald-600/30 text-emerald-400 hover:bg-emerald-600/50'
                            : 'bg-slate-800 text-slate-500 hover:text-slate-300'
                        }`}
                      >
                        {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleLayerCollapse(layer.id)}
                        title={isCollapsed ? "Buka Rincian Lapisan (Expand Layer)" : "Ciutkan Rincian Lapisan (Collapse Layer)"}
                        className="p-1 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700/80 transition-colors cursor-pointer"
                      >
                        {isCollapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                      </button>

                      {isAdmin && onDeleteLayer && (
                        <button
                          type="button"
                          onClick={() => {
                            if (confirm(`Apakah Anda yakin ingin menghapus layer "${layer.name}"?`)) {
                              onDeleteLayer(layer.id);
                            }
                          }}
                          title="Hapus Layer (Admin)"
                          className="p-1 rounded bg-rose-950/60 text-rose-400 hover:bg-rose-900 border border-rose-800/80 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Collapsible Content Body */}
                  {!isCollapsed && (
                    <>
                      {/* Layer Opacity Control Slider */}
                      <div className="flex items-center gap-2 py-1 px-0.5 border-t border-slate-700/50 text-[10px]">
                        <span className="text-slate-300 font-semibold shrink-0">Opacity Layer:</span>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={Math.round((layer.opacity ?? 1) * 100)}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value) / 100;
                            if (onUpdateLayerOpacity) {
                              onUpdateLayerOpacity(layer.id, val);
                            }
                          }}
                          className="w-full accent-emerald-500 h-1 bg-slate-800 rounded-lg cursor-pointer"
                        />
                        <span className="font-mono font-bold text-amber-300 shrink-0 w-8 text-right">
                          {Math.round((layer.opacity ?? 1) * 100)}%
                        </span>
                      </div>

                      {/* Layer Symbology Bar & Controls */}
                      <div className="pt-1.5 border-t border-slate-700/50 flex flex-wrap items-center justify-between text-[10px] text-slate-400 gap-1.5">
                        <div className="flex items-center gap-1 flex-wrap">
                          <button
                            type="button"
                            onClick={() => handleZoomToLayer(layer)}
                            title="Zoom to Fit - Tampilkan seluruh cakupan spasial layer ini di peta"
                            className="flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30 hover:bg-sky-500/30 transition-colors cursor-pointer"
                          >
                            <Maximize2 className="w-3 h-3 text-sky-400" />
                            <span>Zoom to Fit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setSymbologyModalLayer(layer)}
                            title="Pengaturan Simbologi Berdasarkan Atribut (Warna & Teks)"
                            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                              layer.attributeSymbology?.enabled
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                            }`}
                          >
                            <Palette className="w-3 h-3 text-amber-400" />
                            <span>Atur Simbologi</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setLabelModalLayer(layer)}
                            title="Pengaturan Label Atribut (Font Size, Buffer, Mask, Kolom Atribut)"
                            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border transition-colors cursor-pointer ${
                              layer.labelConfig?.enabled
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                            }`}
                          >
                            <Tag className="w-3 h-3 text-emerald-400" />
                            <span>{layer.labelConfig?.enabled ? `Label: ${layer.labelConfig.field}` : 'Atur Label'}</span>
                          </button>

                          {layer.attributeSymbology && (
                            <button
                              type="button"
                              onClick={() => handleToggleSymbologyEnabledInLegend(layer)}
                              title={layer.attributeSymbology.enabled ? 'Sembunyikan Simbologi Atribut' : 'Tampilkan Simbologi Atribut'}
                              className={`p-1 rounded border transition-colors cursor-pointer flex items-center gap-1 ${
                                layer.attributeSymbology.enabled
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                  : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                              }`}
                            >
                              {layer.attributeSymbology.enabled ? (
                                <>
                                  <Eye className="w-3 h-3 text-emerald-400" />
                                  <span className="text-[9px] font-bold">Show</span>
                                </>
                              ) : (
                                <>
                                  <EyeOff className="w-3 h-3 text-slate-400" />
                                  <span className="text-[9px] font-bold">Hide</span>
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        {isAdmin && onUpdateLayerColor && (
                          <div className="flex items-center gap-1">
                            <span className="text-[9px]">Default:</span>
                            <input
                              type="color"
                              value={layer.color || '#10b981'}
                              onChange={(e) => onUpdateLayerColor(layer.id, e.target.value)}
                              className="w-4 h-3.5 rounded cursor-pointer border-0 bg-transparent"
                              title="Ubah Warna Default Layer"
                            />
                          </div>
                        )}
                      </div>

                      {/* Attribute Categories Sub-legend Breakdown with Per-Category Hide/Show */}
                      {isAttrSymActive && (
                        <div className="mt-1 pt-1.5 border-t border-slate-700/40 space-y-1">
                          <div className="text-[9px] font-bold text-amber-300/90 flex items-center justify-between">
                            <span>Kategori ({layer.attributeSymbology!.field}):</span>
                            <span className="text-slate-400 font-normal">Klik mata untuk Hide/Show</span>
                          </div>
                          <div className="space-y-1 max-h-32 overflow-y-auto pr-0.5">
                            {layer.attributeSymbology!.categories.map((cat, cIdx) => (
                              <div
                                key={cIdx}
                                className={`flex items-center justify-between text-[10px] px-1.5 py-0.5 rounded transition-all ${
                                  cat.hidden
                                    ? 'bg-slate-900/40 text-slate-500 line-through opacity-60'
                                    : 'bg-slate-900/80 text-slate-200'
                                }`}
                              >
                                <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                  <span
                                    className="w-2.5 h-2.5 rounded-xs shrink-0 border border-white/20"
                                    style={{ backgroundColor: cat.color || cat.fillColor || '#10b981' }}
                                  />
                                  <span className="truncate font-medium">{cat.label || cat.value}</span>
                                </div>

                                <button
                                  type="button"
                                  onClick={() => handleToggleCategoryHideInLegend(layer, cIdx)}
                                  className={`p-0.5 rounded hover:bg-slate-800 transition-colors shrink-0 ${
                                    cat.hidden ? 'text-slate-500' : 'text-emerald-400'
                                  }`}
                                  title={cat.hidden ? 'Tampilkan Kategori Ini' : 'Sembunyikan Kategori Ini'}
                                >
                                  {cat.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })}

            {/* Standard & Dynamic Status Categorization (Simbolologi Lapisan Aktif) */}
            <div className="pt-2 border-t border-slate-800 space-y-1.5 text-[11px] text-slate-300">
              <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-1 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="truncate">Simbolologi Lapisan Aktif ({activeSymbology.length})</span>
                  <span className="text-[9px] text-emerald-400 font-normal shrink-0">Dinamis</span>
                </div>

                <button
                  type="button"
                  onClick={() => setIsActiveSymbologyCollapsed(!isActiveSymbologyCollapsed)}
                  className="text-[10px] text-amber-400 hover:text-amber-300 font-bold hover:underline transition-colors cursor-pointer shrink-0 flex items-center gap-1"
                  title={isActiveSymbologyCollapsed ? "Buka Panel Simbologi Lapisan Aktif" : "Ciutkan / Sembunyikan Panel Simbologi Lapisan Aktif"}
                >
                  {isActiveSymbologyCollapsed ? (
                    <>
                      <span>▲ Buka</span>
                      <ChevronDown className="w-3 h-3" />
                    </>
                  ) : (
                    <>
                      <span>▼ Ciutkan</span>
                      <ChevronUp className="w-3 h-3" />
                    </>
                  )}
                </button>
              </div>

              {!isActiveSymbologyCollapsed && (
                <>
                  {activeSymbology.length === 0 ? (
                    <p className="text-[10px] text-slate-500 italic py-1">
                      Tidak ada lapisan aktif. Tampilkan mata pada layer di atas untuk melihat simbolologi.
                    </p>
                  ) : (
                    <div className="space-y-1 max-h-40 overflow-y-auto pr-0.5">
                      {activeSymbology.map((item) => {
                        const isItemHidden = item.isHiddenInLayer || !!hiddenSymbologyLabels[item.label];

                        return (
                          <div
                            key={item.label}
                            className={`flex items-center justify-between gap-2 py-1 px-1.5 rounded transition-all ${
                              isItemHidden
                                ? 'bg-slate-900/40 opacity-50 text-slate-500 line-through'
                                : 'bg-slate-900/80 text-slate-200'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              {item.type === 'line' ? (
                                <span
                                  className="w-4 h-1 rounded shrink-0"
                                  style={{
                                    backgroundColor: item.color,
                                    borderBottomWidth: '2px',
                                    borderBottomStyle: item.outlineStyle === 'dashed' || item.dash ? 'dashed' : item.outlineStyle === 'dotted' ? 'dotted' : 'solid',
                                    borderColor: item.color
                                  }}
                                />
                              ) : item.type === 'point' ? (
                                <span
                                  className="w-3 h-3 rounded-full shrink-0 shadow-xs"
                                  style={{
                                    backgroundColor: item.noFill ? 'transparent' : item.color,
                                    borderColor: item.color,
                                    borderWidth: '1.5px',
                                    borderStyle: 'solid'
                                  }}
                                />
                              ) : (
                                <span
                                  className="w-3.5 h-3.5 rounded-xs shrink-0 transition-all"
                                  style={{
                                    backgroundColor: item.noFill ? 'transparent' : item.color,
                                    borderColor: item.color,
                                    borderWidth: `${Math.min(item.strokeWidth || 1.5, 3)}px`,
                                    borderStyle: item.outlineStyle === 'dashed' || item.dash
                                      ? 'dashed'
                                      : item.outlineStyle === 'dotted'
                                      ? 'dotted'
                                      : item.outlineStyle === 'double'
                                      ? 'double'
                                      : 'solid'
                                  }}
                                />
                              )}
                              <span className="truncate font-medium text-slate-200 text-xs">{item.label}</span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-1.5 py-0.5 rounded border border-slate-800">
                                {item.count} fit {item.totalAreaHa > 0 ? `(${item.totalAreaHa.toFixed(1)} Ha)` : ''}
                              </span>

                              <button
                                type="button"
                                onClick={() => toggleHideSymbologyLabel(item.label, item.layerId, item.categoryIndex)}
                                className={`p-1 rounded transition-colors cursor-pointer ${
                                  isItemHidden
                                    ? 'bg-slate-800 text-slate-500 hover:text-slate-300'
                                    : 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                                }`}
                                title={isItemHidden ? `Tampilkan "${item.label}" di Peta` : `Sembunyikan "${item.label}" dari Peta`}
                              >
                                {isItemHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Coordinate HUD Readout (Bottom Center) */}
      <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-10 bg-slate-950/80 border border-slate-800 rounded-full px-3 py-1 backdrop-blur-md text-[11px] font-mono text-slate-400 flex items-center gap-2">
        <MapPin className="w-3 h-3 text-emerald-400" />
        <span>
          {cursorCoords
            ? `Lat: ${cursorCoords.lat.toFixed(5)}°, Lng: ${cursorCoords.lng.toFixed(5)}° (WGS84)`
            : 'Arahkan kursor ke lokasi peta...'}
        </span>
      </div>

      {/* Attribute Symbology Configuration Modal */}
      {symbologyModalLayer && (
        <AttributeSymbologyModal
          isOpen={!!symbologyModalLayer}
          layer={symbologyModalLayer}
          onClose={() => setSymbologyModalLayer(null)}
          onSaveSymbology={(layerId, config) => {
            if (onUpdateLayerSymbology) {
              onUpdateLayerSymbology(layerId, config);
            }
            setSymbologyModalLayer(null);
          }}
        />
      )}

      {/* Attribute Label Configuration Modal */}
      {labelModalLayer && (
        <LayerLabelModal
          isOpen={!!labelModalLayer}
          layer={labelModalLayer}
          onClose={() => setLabelModalLayer(null)}
          onSaveLabelConfig={(layerId, config) => {
            if (onUpdateLayerLabelConfig) {
              onUpdateLayerLabelConfig(layerId, config);
            }
            setLabelModalLayer(null);
          }}
        />
      )}
    </div>
  );
};

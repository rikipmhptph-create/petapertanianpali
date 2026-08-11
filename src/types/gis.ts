export type StatusCetakSawah = 
  | 'Sawah Eksisting (Irigasi Teknis)'
  | 'Cetak Sawah Baru (Terrealisasi)'
  | 'Potensi Cetak Sawah (Rencana)'
  | 'Kendala Irigasi/Lahan';

export type JenisIrigasi = 
  | 'Irigasi Primer/Sekunder'
  | 'Pompanisasi'
  | 'Tadah Hujan'
  | 'Embung / Sumur Bor';

export type IndeksPertanaman = 'IP 100' | 'IP 200' | 'IP 300' | 'IP 400';

export interface AgriculturalProperties {
  id: string;
  nib: string;
  nama_petani: string;
  kelompok_tani: string;
  luas_ha: number;
  luas_m2: number;
  status_cetak_sawah: StatusCetakSawah;
  jenis_irigasi: JenisIrigasi;
  indeks_pertanaman: IndeksPertanaman;
  varietas: string;
  potensi_panen_ton_ha: number;
  kecamatan: string;
  desa: string;
  kabupaten: string;
  tahun_cetak: number;
  foto_url: string;
  keterangan: string;
  kontak_petani?: string;
  status_kepemilikan?: 'Hak Milik (SHM)' | 'Garapan' | 'Sewa' | 'Tanah Kas Desa';
}

export interface GeoJSONFeature {
  type: 'Feature';
  id?: string | number;
  properties: Partial<AgriculturalProperties> & Record<string, any>;
  geometry: {
    type: 'Polygon' | 'MultiPolygon' | 'LineString' | 'Point' | string;
    coordinates: any;
  };
}

export interface QgisExtractedSymbology {
  color?: string;
  fillColor?: string;
  opacity?: number;
  fillOpacity?: number;
}

export interface GeoJSONCollection {
  type: 'FeatureCollection';
  name?: string;
  crs?: any;
  features: GeoJSONFeature[];
  extractedStyle?: QgisExtractedSymbology;
}

export type OutlineStyleType = 'solid' | 'dashed' | 'dotted' | 'double';

export interface CategoryStyle {
  value: string;       // Unique attribute value e.g., "Sawah Eksisting" or "Kecamatan Abab"
  label: string;       // Custom display text for legend e.g., "Sawah Eksisting (Irigasi Teknis)"
  color: string;       // Stroke / border color
  fillColor: string;   // Fill color
  hidden?: boolean;    // Hide/show individual category on map and legend
  noFill?: boolean;    // Render outline only (no polygon fill color)
  outlineStyle?: OutlineStyleType; // Style of outline: solid, dashed, dotted, double
  strokeWidth?: number; // Outline thickness in px: 1, 2, 3, 4, 5
}

export interface AttributeSymbologyConfig {
  enabled: boolean;
  field: string;                  // Attribute column name e.g., "status_cetak_sawah", "kecamatan", "desa"
  categories: CategoryStyle[];   // Custom category styles
}

export interface LabelConfig {
  enabled: boolean;
  field: string;                  // Attribute field name to use as label
  fontSize: number;               // Font size in px (e.g., 10, 12, 14)
  color: string;                  // Text color
  bufferEnabled: boolean;         // Enable text buffer/halo outline
  bufferColor: string;            // Buffer outline color
  bufferWidth?: number;           // Buffer width in px (e.g. 2, 3)
  maskEnabled: boolean;           // Enable text mask background box/pill
  maskColor: string;              // Mask background color
  maskOpacity?: number;           // Mask opacity (0 to 1)
}

export interface LayerConfig {
  id: string;
  name: string;
  visible: boolean;
  color: string;
  fillColor: string;
  opacity: number;
  fillOpacity: number;
  type: 'polygon' | 'line' | 'point';
  qgisSource?: string;
  featureCount: number;
  totalAreaHa: number;
  geoJsonData: GeoJSONCollection;
  attributeSymbology?: AttributeSymbologyConfig;
  labelConfig?: LabelConfig;
  isSample?: boolean;
}

export type BasemapType = 'satellite' | 'osm' | 'dark' | 'topo';

export interface QgisImportResult {
  fileName: string;
  layerName: string;
  featureCount: number;
  bounds?: [number, number, number, number]; // [minLat, minLng, maxLat, maxLng]
  data: GeoJSONCollection;
  detectedFields: string[];
  extractedStyle?: QgisExtractedSymbology;
}

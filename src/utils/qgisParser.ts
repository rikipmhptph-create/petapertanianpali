import JSZip from 'jszip';
import shp from 'shpjs';
import { GeoJSONCollection, GeoJSONFeature, QgisExtractedSymbology, QgisImportResult } from '../types/gis';

/**
 * Parses shapefile (.shp or zip containing shapefiles) into normalized GeoJSONCollection
 */
export async function parseShapefile(buffer: ArrayBuffer, nameHint: string): Promise<GeoJSONCollection[]> {
  try {
    const result = await shp(buffer);
    const collections: GeoJSONCollection[] = [];

    if (Array.isArray(result)) {
      result.forEach((item, idx) => {
        collections.push(normalizeGeoJSON(item, `${nameHint}_${idx + 1}`));
      });
    } else if (result && result.type === 'FeatureCollection') {
      collections.push(normalizeGeoJSON(result, nameHint));
    } else {
      throw new Error('Hasil konversi shapefile tidak menghasilkan FeatureCollection yang valid.');
    }

    return collections;
  } catch (err: any) {
    throw new Error(`Gagal mengurai Shapefile (.shp/.zip): ${err.message || 'Format tidak valid'}`);
  }
}

/**
 * Parses a single standalone .shp file ArrayBuffer (without .dbf attribute table)
 */
export function parseSingleShpFile(buffer: ArrayBuffer, nameHint: string): GeoJSONCollection {
  try {
    const geometries = shp.parseShp(buffer);
    const features: GeoJSONFeature[] = (geometries || []).map((geom: any, idx: number) => ({
      type: 'Feature',
      id: `SHP-${idx + 1}`,
      properties: {
        id: `BID-${idx + 1}`,
        nama: `${nameHint} #${idx + 1}`,
        keterangan: 'Diimpor dari berkas .shp'
      },
      geometry: geom
    }));
    return normalizeGeoJSON({ type: 'FeatureCollection', features }, nameHint);
  } catch (err: any) {
    throw new Error(`Gagal membaca berkas .shp tunggal: ${err.message}. Disarankan mengunggah berkas .zip berisi .shp, .dbf, .prj, dan .shx agar atribut lengkap.`);
  }
}

/**
 * Converts rgba(r,g,b,a) or rgb(r,g,b) or hex color string into 6-digit hex color (#rrggbb)
 */
export function parseColorToHex(colorStr: string): string | null {
  if (!colorStr) return null;
  const trimmed = colorStr.trim();
  if (trimmed.startsWith('#')) {
    if (trimmed.length === 4) {
      return `#${trimmed[1]}${trimmed[1]}${trimmed[2]}${trimmed[2]}${trimmed[3]}${trimmed[3]}`;
    }
    return trimmed;
  }
  const rgbaMatch = trimmed.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbaMatch) {
    const r = parseInt(rgbaMatch[1], 10).toString(16).padStart(2, '0');
    const g = parseInt(rgbaMatch[2], 10).toString(16).padStart(2, '0');
    const b = parseInt(rgbaMatch[3], 10).toString(16).padStart(2, '0');
    return `#${r}${g}${b}`;
  }
  return null;
}

/**
 * Extracts qgis2web default layer symbology (color, fillColor, opacity, fillOpacity) from script code or HTML
 */
export function extractSymbologyFromCode(codeText: string): QgisExtractedSymbology {
  const result: QgisExtractedSymbology = {};

  // Match fillColor: 'rgba(...)' or fillColor: '#...'
  const fillColorMatch = codeText.match(/fillColor\s*:\s*['"]([^'"]+)['"]/i);
  if (fillColorMatch) {
    const parsedHex = parseColorToHex(fillColorMatch[1]);
    if (parsedHex) result.fillColor = parsedHex;
  }

  // Match color: 'rgba(...)' or color: '#...'
  const colorMatch = codeText.match(/(?:strokeColor|color)\s*:\s*['"]([^'"]+)['"]/i);
  if (colorMatch) {
    const parsedHex = parseColorToHex(colorMatch[1]);
    if (parsedHex) result.color = parsedHex;
  }

  // Match fillOpacity: 0.8
  const fillOpacityMatch = codeText.match(/fillOpacity\s*:\s*([\d.]+)/i);
  if (fillOpacityMatch) {
    result.fillOpacity = parseFloat(fillOpacityMatch[1]);
  }

  // Match opacity: 0.9
  const opacityMatch = codeText.match(/opacity\s*:\s*([\d.]+)/i);
  if (opacityMatch) {
    result.opacity = parseFloat(opacityMatch[1]);
  }

  if (result.fillColor && !result.color) result.color = result.fillColor;
  if (result.color && !result.fillColor) result.fillColor = result.color;

  return result;
}

/**
 * Extracts GeoJSON from raw JavaScript string exported by QGIS qgis2web plugin.
 * qgis2web exports JavaScript files like:
 * `var json_cetak_sawah_1 = { "type": "FeatureCollection", ... };`
 */
export function parseQgisJsToGeoJSON(jsText: string, defaultName: string = 'QGIS_Export'): GeoJSONCollection {
  try {
    const extractedStyle = extractSymbologyFromCode(jsText);

    // 1. Try JSON.parse directly if it's already raw JSON
    const trimmed = jsText.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      const geo = normalizeGeoJSON(JSON.parse(trimmed), defaultName);
      if (extractedStyle.color || extractedStyle.fillColor) {
        geo.extractedStyle = extractedStyle;
      }
      return geo;
    }

    // 2. Extract JSON object using regex matching `var json_... = { ... };` or `const json_... = { ... };`
    const jsonMatch = jsText.match(/(?:var|const|let)\s+json_[a-zA-Z0-9_]+\s*=\s*(\{[\s\S]*?\});?\s*(?:function|<script|$)/) ||
                      jsText.match(/(?:var|const|let)\s+json_[a-zA-Z0-9_]+\s*=\s*(\{[\s\S]*\});?/);
    if (jsonMatch && jsonMatch[1]) {
      const parsed = JSON.parse(jsonMatch[1]);
      const geo = normalizeGeoJSON(parsed, defaultName);
      if (extractedStyle.color || extractedStyle.fillColor) {
        geo.extractedStyle = extractedStyle;
      }
      return geo;
    }

    // 3. Fallback regex to find any first `{ "type": "FeatureCollection"` block
    const firstBraceIndex = jsText.indexOf('{');
    const lastBraceIndex = jsText.lastIndexOf('}');
    if (firstBraceIndex !== -1 && lastBraceIndex > firstBraceIndex) {
      const extractedJson = jsText.slice(firstBraceIndex, lastBraceIndex + 1);
      const parsed = JSON.parse(extractedJson);
      const geo = normalizeGeoJSON(parsed, defaultName);
      if (extractedStyle.color || extractedStyle.fillColor) {
        geo.extractedStyle = extractedStyle;
      }
      return geo;
    }

    throw new Error('Format berkas QGIS qgis2web/HTML tidak dikenali.');
  } catch (err: any) {
    throw new Error(`Gagal membaca berkas QGIS JS: ${err.message || 'Format tidak valid'}`);
  }
}

/**
 * Parses qgis2web exported HTML string (index.html), extracts layers & qgis2web symbology
 */
export function parseQgisHtmlToGeoJSON(htmlText: string, defaultName: string = 'QGIS_HTML_Export'): QgisImportResult[] {
  const results: QgisImportResult[] = [];

  // Match all embedded `var json_layerName = { "type": "FeatureCollection", ... }`
  const jsonVarRegex = /(?:var|const|let)\s+(json_([a-zA-Z0-9_]+))\s*=\s*(\{[\s\S]*?\});/g;
  let match;

  while ((match = jsonVarRegex.exec(htmlText)) !== null) {
    const varName = match[1];
    const rawLayerKey = match[2];
    const rawJsonStr = match[3];

    try {
      const parsedJson = JSON.parse(rawJsonStr);
      const cleanName = rawLayerKey.replace(/_\d+$/, '').replace(/_/g, ' ') || defaultName;
      const geojson = normalizeGeoJSON(parsedJson, cleanName);

      const styleRegex = new RegExp(`function\\s+style_${rawLayerKey}_\\d+[\\s\\S]*?return\\s*(\\{[\\s\\S]*?\\});`, 'i');
      const styleMatch = htmlText.match(styleRegex);
      
      let symbology: QgisExtractedSymbology = {};
      if (styleMatch && styleMatch[1]) {
        symbology = extractSymbologyFromCode(styleMatch[1]);
      } else {
        symbology = extractSymbologyFromCode(htmlText);
      }

      if (symbology.color || symbology.fillColor) {
        geojson.extractedStyle = symbology;
      }

      const bounds = calculateGeoJSONBounds(geojson);
      const sampleFields = geojson.features[0]?.properties ? Object.keys(geojson.features[0].properties) : [];

      results.push({
        fileName: `${rawLayerKey}.html`,
        layerName: cleanName,
        featureCount: geojson.features.length,
        bounds: bounds || undefined,
        data: geojson,
        detectedFields: sampleFields,
        extractedStyle: symbology
      });
    } catch (e) {
      console.warn('Failed parsing embedded HTML layer:', varName, e);
    }
  }

  if (results.length === 0) {
    try {
      const geojson = parseQgisJsToGeoJSON(htmlText, defaultName);
      const bounds = calculateGeoJSONBounds(geojson);
      const sampleFields = geojson.features[0]?.properties ? Object.keys(geojson.features[0].properties) : [];
      const extractedStyle = geojson.extractedStyle || extractSymbologyFromCode(htmlText);

      results.push({
        fileName: `${defaultName}.html`,
        layerName: defaultName,
        featureCount: geojson.features.length,
        bounds: bounds || undefined,
        data: geojson,
        detectedFields: sampleFields,
        extractedStyle
      });
    } catch (e) {
      throw new Error('Gagal mengekstrak lapisan peta & simbologi dari berkas HTML qgis2web.');
    }
  }

  return results;
}

/**
 * Normalizes property names and ensures valid GeoJSON collection structure
 */
export function normalizeGeoJSON(rawJson: any, nameHint: string): GeoJSONCollection {
  if (!rawJson || typeof rawJson !== 'object') {
    throw new Error('Struktur GeoJSON tidak valid');
  }

  const featuresList: any[] = Array.isArray(rawJson.features) ? rawJson.features : [];

  const normalizedFeatures: GeoJSONFeature[] = featuresList.map((feat, idx) => {
    const props = feat.properties || {};

    // Normalize property keys for agriculture cetak sawah attributes
    const nib = props.NIB || props.nib || props.NIB_1 || props.kode_bidang || `NIB-${idx + 100}`;
    const nama_petani = props.Nama_Petani || props.nama_petani || props.Petani || props.PEMILIK || props.pemilik || 'Petani Penggarap';
    const kelompok_tani = props.Poktan || props.poktan || props.Kelompok_Tani || props.kelompok_tani || 'Poktan Desa';
    const luas_ha = Number(props.Luas_Ha || props.luas_ha || props.LUAS_HA || props.luas || props.HEKTAR || 1.5);
    const luas_m2 = Number(props.Luas_M2 || props.luas_m2 || luas_ha * 10000);
    const status_cetak_sawah = props.Status || props.status || props.STATUS || props.status_cetak_sawah || 'Sawah Eksisting (Irigasi Teknis)';
    const jenis_irigasi = props.Irigasi || props.irigasi || props.IRIGASI || props.jenis_irigasi || 'Irigasi Primer/Sekunder';
    const indeks_pertanaman = props.IP || props.ip || props.Indeks_Pertanaman || props.indeks_pertanaman || 'IP 200';
    const varietas = props.Varietas || props.varietas || props.VARIETAS || 'Inpari 32';
    const potensi_panen_ton_ha = Number(props.Hasil_Panen || props.potensi_panen || props.TON_HA || 6.5);
    const kecamatan = props.Kecamatan || props.kecamatan || props.KECAMATAN || 'Kecamatan Utama';
    const desa = props.Desa || props.desa || props.DESA || 'Desa Makmur';
    const kabupaten = props.Kabupaten || props.kabupaten || props.KABUPATEN || 'Kabupaten Pertanian';
    const tahun_cetak = Number(props.Tahun || props.tahun || props.TAHUN || 2024);

    return {
      type: 'Feature',
      id: feat.id || props.id || `FID-${idx + 1}`,
      properties: {
        id: `BID-${idx + 1}`,
        nib,
        nama_petani,
        kelompok_tani,
        luas_ha,
        luas_m2,
        status_cetak_sawah,
        jenis_irigasi,
        indeks_pertanaman,
        varietas,
        potensi_panen_ton_ha,
        kecamatan,
        desa,
        kabupaten,
        tahun_cetak,
        foto_url: props.foto_url || 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=800&auto=format&fit=crop',
        keterangan: props.Keterangan || props.keterangan || 'Data bidang hasil impor QGIS qgis2web',
        ...props
      },
      geometry: feat.geometry || { type: 'Polygon', coordinates: [] }
    };
  });

  return {
    type: 'FeatureCollection',
    name: rawJson.name || nameHint,
    crs: rawJson.crs,
    features: normalizedFeatures
  };
}

/**
 * Calculates Bounding Box [minLat, minLng, maxLat, maxLng] of a GeoJSON collection
 */
export function calculateGeoJSONBounds(collection: GeoJSONCollection): [number, number, number, number] | null {
  let minLat = 90, maxLat = -90, minLng = 180, maxLng = -180;
  let count = 0;

  function traverseCoords(coords: any) {
    if (typeof coords[0] === 'number') {
      const lng = coords[0];
      const lat = coords[1];
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
      if (lng < minLng) minLng = lng;
      if (lng > maxLng) maxLng = lng;
      count++;
    } else if (Array.isArray(coords)) {
      coords.forEach(c => traverseCoords(c));
    }
  }

  collection.features.forEach(f => {
    if (f.geometry && f.geometry.coordinates) {
      traverseCoords(f.geometry.coordinates);
    }
  });

  if (count === 0) return null;
  return [minLat, minLng, maxLat, maxLng];
}

/**
 * Parses ZIP file (either Shapefile ZIP or qgis2web ZIP folder with index.html)
 */
export async function parseQgisZipFile(file: File): Promise<QgisImportResult[]> {
  const arrayBuffer = await file.arrayBuffer();

  // 1. Try parsing as Shapefile ZIP using shpjs
  try {
    const collections = await parseShapefile(arrayBuffer, file.name.replace(/\.zip$/i, ''));
    if (collections && collections.length > 0) {
      return collections.map((geojson) => {
        const bounds = calculateGeoJSONBounds(geojson);
        const sampleFields = geojson.features[0]?.properties ? Object.keys(geojson.features[0].properties) : [];
        return {
          fileName: file.name,
          layerName: geojson.name || file.name.replace(/\.zip$/i, ''),
          featureCount: geojson.features.length,
          bounds: bounds || undefined,
          data: geojson,
          detectedFields: sampleFields,
          extractedStyle: geojson.extractedStyle
        };
      });
    }
  } catch (e) {
    // Not a shapefile zip, fallback to qgis2web JS/HTML/GeoJSON zip extraction
  }

  // 2. Fallback to qgis2web ZIP extraction (index.html, JS, GeoJSON)
  const zip = new JSZip();
  const zipContent = await zip.loadAsync(file);
  const results: QgisImportResult[] = [];
  const entries = Object.keys(zipContent.files);

  // Check if index.html or any .html exists in zip
  let htmlSymbologyMap: Record<string, QgisExtractedSymbology> = {};
  const htmlFileKey = entries.find(e => e.toLowerCase().endsWith('.html') || e.toLowerCase().endsWith('.htm'));
  
  if (htmlFileKey) {
    const htmlEntry = zipContent.files[htmlFileKey];
    if (htmlEntry && !htmlEntry.dir) {
      const htmlText = await htmlEntry.async('string');
      try {
        const htmlResults = parseQgisHtmlToGeoJSON(htmlText, file.name.replace(/\.zip$/i, ''));
        if (htmlResults && htmlResults.length > 0) {
          // Keep extracted styles mapped by layer name
          htmlResults.forEach(r => {
            if (r.extractedStyle) {
              htmlSymbologyMap[r.layerName.toLowerCase()] = r.extractedStyle;
            }
          });
          // If HTML actually contained embedded layers, we can return those directly!
          if (htmlResults.some(r => r.featureCount > 0)) {
            return htmlResults;
          }
        }
      } catch (e) {
        console.warn('HTML parsing in ZIP fallback to JS entries:', e);
      }
    }
  }

  // Iterate over .js, .geojson, .json entries
  for (const filename of entries) {
    if (filename.endsWith('.js') || filename.endsWith('.geojson') || filename.endsWith('.json')) {
      const zipEntry = zipContent.files[filename];
      if (!zipEntry.dir) {
        const textContent = await zipEntry.async('string');
        if (textContent.includes('FeatureCollection') || textContent.includes('json_')) {
          try {
            const cleanName = filename.split('/').pop()?.replace(/\.(js|geojson|json)$/, '') || 'qgis_layer';
            const geojson = parseQgisJsToGeoJSON(textContent, cleanName);
            const bounds = calculateGeoJSONBounds(geojson);
            
            const sampleFields = geojson.features[0]?.properties ? Object.keys(geojson.features[0].properties) : [];

            // Match extracted style from HTML map or JS text
            const layerKeyLower = cleanName.toLowerCase().replace(/_/g, ' ');
            const matchedStyle = htmlSymbologyMap[layerKeyLower] || 
                                 htmlSymbologyMap[cleanName.toLowerCase()] || 
                                 geojson.extractedStyle || 
                                 extractSymbologyFromCode(textContent);

            results.push({
              fileName: file.name,
              layerName: geojson.name || cleanName,
              featureCount: geojson.features.length,
              bounds: bounds || undefined,
              data: geojson,
              detectedFields: sampleFields,
              extractedStyle: matchedStyle.color || matchedStyle.fillColor ? matchedStyle : undefined
            });
          } catch (e) {
            console.warn(`Skip non-map file in zip: ${filename}`, e);
          }
        }
      }
    }
  }

  if (results.length === 0) {
    throw new Error('Tidak ditemukan berkas lapisan spasial (Shapefile, GeoJSON, HTML, atau qgis2web JS) dalam arsip ZIP ini.');
  }

  return results;
}

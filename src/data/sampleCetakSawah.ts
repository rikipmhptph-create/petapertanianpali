import { GeoJSONCollection, LayerConfig } from '../types/gis';

// Real-world coordinates centered around Kabupaten Penukal Abab Lematang Ilir (PALI), Sumatera Selatan
export const sampleCetakSawahData: GeoJSONCollection = {
  type: "FeatureCollection",
  name: "cetak_sawah_kab_pali_sumsel",
  features: [
    {
      type: "Feature",
      id: "BID-001",
      properties: {
        id: "BID-001",
        nib: "16.12.01.2001.00101",
        nama_petani: "H. Zakaria PALI",
        kelompok_tani: "Poktan Lematang Mandiri I",
        luas_ha: 3.45,
        luas_m2: 34500,
        status_cetak_sawah: "Sawah Eksisting (Irigasi Teknis)",
        jenis_irigasi: "Irigasi Primer/Sekunder",
        indeks_pertanaman: "IP 300",
        varietas: "Inpari 32 HDB",
        potensi_panen_ton_ha: 7.2,
        kecamatan: "Talang Ubi",
        desa: "Handayani Mulya",
        kabupaten: "Penukal Abab Lematang Ilir",
        tahun_cetak: 2018,
        foto_url: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=800&auto=format&fit=crop",
        keterangan: "Sawah produktif unggulan PALI dengan suplai air teknis dari Bendung Sungai Lematang.",
        kontak_petani: "0812-7811-2233",
        status_kepemilikan: "Hak Milik (SHM)"
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [104.075, -3.210],
            [104.088, -3.212],
            [104.085, -3.220],
            [104.072, -3.218],
            [104.075, -3.210]
          ]
        ]
      }
    },
    {
      type: "Feature",
      id: "BID-002",
      properties: {
        id: "BID-002",
        nib: "16.12.01.2001.00102",
        nama_petani: "Bapak Maryono Subekti",
        kelompok_tani: "Poktan Lematang Mandiri I",
        luas_ha: 2.80,
        luas_m2: 28000,
        status_cetak_sawah: "Cetak Sawah Baru (Terrealisasi)",
        jenis_irigasi: "Pompanisasi",
        indeks_pertanaman: "IP 200",
        varietas: "Ciherang Jumbo",
        potensi_panen_ton_ha: 6.5,
        kecamatan: "Talang Ubi",
        desa: "Sukamaju",
        kabupaten: "Penukal Abab Lematang Ilir",
        tahun_cetak: 2024,
        foto_url: "https://images.unsplash.com/photo-1530507629858-e4977d30e9e0?q=80&w=800&auto=format&fit=crop",
        keterangan: "Lahan hasil perluasan cetak sawah baru Kementan 2024 di Kabupaten PALI. Dilengkapi pompa 8 inchi.",
        kontak_petani: "0813-7766-5544",
        status_kepemilikan: "Hak Milik (SHM)"
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [104.090, -3.220],
            [104.102, -3.222],
            [104.098, -3.230],
            [104.086, -3.228],
            [104.090, -3.220]
          ]
        ]
      }
    },
    {
      type: "Feature",
      id: "BID-003",
      properties: {
        id: "BID-003",
        nib: "16.12.02.2002.00205",
        nama_petani: "Hj. Sumarni Kalsum",
        kelompok_tani: "Poktan Penukal Subur",
        luas_ha: 4.20,
        luas_m2: 42000,
        status_cetak_sawah: "Sawah Eksisting (Irigasi Teknis)",
        jenis_irigasi: "Irigasi Primer/Sekunder",
        indeks_pertanaman: "IP 300",
        varietas: "Inpari 42 Agritan",
        potensi_panen_ton_ha: 8.0,
        kecamatan: "Penukal",
        desa: "Babahat",
        kabupaten: "Penukal Abab Lematang Ilir",
        tahun_cetak: 2017,
        foto_url: "https://images.unsplash.com/photo-1592982537447-7440770cbfc9?q=80&w=800&auto=format&fit=crop",
        keterangan: "Lahan sawah irigasi teknis produktif di Penukal PALI. Kualitas tanah dan pengairan optimal.",
        kontak_petani: "0821-8899-0011",
        status_kepemilikan: "Hak Milik (SHM)"
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [104.120, -3.180],
            [104.135, -3.182],
            [104.132, -3.192],
            [104.118, -3.190],
            [104.120, -3.180]
          ]
        ]
      }
    },
    {
      type: "Feature",
      id: "BID-004",
      properties: {
        id: "BID-004",
        nib: "16.12.03.2003.00310",
        nama_petani: "Suharto PALI",
        kelompok_tani: "Poktan Abab Tani Jaya",
        luas_ha: 5.10,
        luas_m2: 51000,
        status_cetak_sawah: "Potensi Cetak Sawah (Rencana)",
        jenis_irigasi: "Embung / Sumur Bor",
        indeks_pertanaman: "IP 100",
        varietas: "Menthik Wangi",
        potensi_panen_ton_ha: 5.8,
        kecamatan: "Abab",
        desa: "Betung",
        kabupaten: "Penukal Abab Lematang Ilir",
        tahun_cetak: 2025,
        foto_url: "https://images.unsplash.com/photo-1535242208474-9a279b23267d?q=80&w=800&auto=format&fit=crop",
        keterangan: "Rencana pengembangan cetak sawah baru PALI TA 2025. Perlu pembuatan saluran tersier.",
        kontak_petani: "0856-9900-1122",
        status_kepemilikan: "Garapan"
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [104.150, -3.250],
            [104.165, -3.252],
            [104.162, -3.262],
            [104.148, -3.260],
            [104.150, -3.250]
          ]
        ]
      }
    },
    {
      type: "Feature",
      id: "BID-005",
      properties: {
        id: "BID-005",
        nib: "16.12.04.2004.00412",
        nama_petani: "Ahmad Rivai",
        kelompok_tani: "Poktan Tanah Abang Bersatu",
        luas_ha: 2.50,
        luas_m2: 25000,
        status_cetak_sawah: "Kendala Irigasi/Lahan",
        jenis_irigasi: "Tadah Hujan",
        indeks_pertanaman: "IP 100",
        varietas: "Ciherang",
        potensi_panen_ton_ha: 4.5,
        kecamatan: "Tanah Abang",
        desa: "Sedupi",
        kabupaten: "Penukal Abab Lematang Ilir",
        tahun_cetak: 2022,
        foto_url: "https://images.unsplash.com/photo-1595113316349-9fa4eb24f884?q=80&w=800&auto=format&fit=crop",
        keterangan: "Lahan tadah hujan memerlukan pompa air tambahan untuk mengatasi kekeringan musim kemarau.",
        kontak_petani: "0815-4455-6677",
        status_kepemilikan: "Hak Milik (SHM)"
      },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [104.065, -3.230],
            [104.080, -3.232],
            [104.078, -3.242],
            [104.062, -3.240],
            [104.065, -3.230]
          ]
        ]
      }
    }
  ]
};

// Line vector layer representing main & secondary irrigation canals in PALI
export const sampleSaluranIrigasiData: GeoJSONCollection = {
  type: "FeatureCollection",
  name: "jaringan_irigasi_pali",
  features: [
    {
      type: "Feature",
      id: "IRG-1",
      properties: {
        id: "IRG-1",
        nama: "Saluran Primer Sungai Lematang PALI",
        debit_m3s: 6.5,
        panjang_km: 14.2,
        kondisi: "Baik (Betonisasi)",
        kabupaten: "Penukal Abab Lematang Ilir"
      },
      geometry: {
        type: "LineString",
        coordinates: [
          [104.060, -3.210],
          [104.080, -3.215],
          [104.095, -3.222],
          [104.110, -3.228],
          [104.130, -3.235],
          [104.150, -3.245]
        ]
      }
    },
    {
      type: "Feature",
      id: "IRG-2",
      properties: {
        id: "IRG-2",
        nama: "Saluran Sekunder Talang Ubi - Penukal",
        debit_m3s: 2.8,
        panjang_km: 8.5,
        kondisi: "Sedang",
        kabupaten: "Penukal Abab Lematang Ilir"
      },
      geometry: {
        type: "LineString",
        coordinates: [
          [104.080, -3.215],
          [104.095, -3.200],
          [104.115, -3.188],
          [104.130, -3.180]
        ]
      }
    }
  ]
};

// Point vector layer representing irrigation pumps & deep wells in PALI
export const samplePompanisasiData: GeoJSONCollection = {
  type: "FeatureCollection",
  name: "titik_pompanisasi_pali",
  features: [
    {
      type: "Feature",
      id: "POM-01",
      properties: {
        id: "POM-01",
        nama: "Stasiun Pompa Utama Handayani Mulya",
        kapasitas: "8 inchi (120 L/detik)",
        sumber: "Sungai Lematang",
        tahun_bantuan: 2024,
        status: "Berfungsi Aktif"
      },
      geometry: {
        type: "Point",
        coordinates: [104.082, -3.215]
      }
    },
    {
      type: "Feature",
      id: "POM-02",
      properties: {
        id: "POM-02",
        nama: "Embung Desa Sukamaju Talang Ubi",
        kapasitas: "Volume 8.000 m3",
        sumber: "Tampungan Air Hujan",
        tahun_bantuan: 2023,
        status: "Berfungsi Aktif"
      },
      geometry: {
        type: "Point",
        coordinates: [104.095, -3.225]
      }
    },
    {
      type: "Feature",
      id: "POM-03",
      properties: {
        id: "POM-03",
        nama: "Sumur Bor Dalam Penukal",
        kapasitas: "4 inchi (50 L/detik)",
        sumber: "Air Tanah Dalam",
        tahun_bantuan: 2023,
        status: "Berfungsi Aktif"
      },
      geometry: {
        type: "Point",
        coordinates: [104.125, -3.185]
      }
    }
  ]
};

// Initial Layer Configurations representing QGIS Export Layer Stack
export const initialLayers: LayerConfig[] = [
  {
    id: "layer-cetak-sawah",
    name: "Peta Bidang Cetak Sawah PALI (Poligon)",
    visible: true,
    color: "#10b981",
    fillColor: "#059669",
    opacity: 0.9,
    fillOpacity: 0.55,
    type: "polygon",
    qgisSource: "QGIS qgis2web: cetak_sawah_pali.js",
    featureCount: sampleCetakSawahData.features.length,
    totalAreaHa: sampleCetakSawahData.features.reduce((acc, f) => acc + (f.properties.luas_ha || 0), 0),
    geoJsonData: sampleCetakSawahData,
    labelConfig: {
      enabled: true,
      field: 'nama_petani',
      fontSize: 11,
      color: '#ffffff',
      bufferEnabled: true,
      bufferColor: '#0f172a',
      bufferWidth: 2,
      maskEnabled: false,
      maskColor: '#0f172a'
    },
    isSample: true
  },
  {
    id: "layer-saluran-irigasi",
    name: "Jaringan Saluran Irigasi PALI (Garis)",
    visible: true,
    color: "#06b6d4",
    fillColor: "#06b6d4",
    opacity: 0.85,
    fillOpacity: 0.85,
    type: "line",
    qgisSource: "QGIS qgis2web: irigasi_pali.js",
    featureCount: sampleSaluranIrigasiData.features.length,
    totalAreaHa: 0,
    geoJsonData: sampleSaluranIrigasiData,
    isSample: true
  },
  {
    id: "layer-pompanisasi",
    name: "Titik Pompanisasi & Embung PALI (Titik)",
    visible: true,
    color: "#f59e0b",
    fillColor: "#fbbf24",
    opacity: 1,
    fillOpacity: 0.9,
    type: "point",
    qgisSource: "QGIS qgis2web: pompanisasi_pali.js",
    featureCount: samplePompanisasiData.features.length,
    totalAreaHa: 0,
    geoJsonData: samplePompanisasiData,
    isSample: true
  }
];

// QGIS Export Sample JS Snippet string for the Demo modal
export const sampleQgis2webJsSnippet = `
/* =============================================================
 * Exported by qgis2web (QGIS 3.34) Leaflet Plugin
 * Layer Name: cetak_sawah_pali_2024
 * CRS: EPSG:4326 - WGS 84
 * Location: Kabupaten Penukal Abab Lematang Ilir (PALI)
 * ============================================================= */

var json_cetak_sawah_pali_2024 = {
  "type": "FeatureCollection",
  "name": "cetak_sawah_pali_2024",
  "crs": { "type": "name", "properties": { "name": "urn:ogc:def:crs:OGC:1.3:CRS84" } },
  "features": [
    {
      "type": "Feature",
      "properties": {
        "NIB": "16.12.01.2001.00101",
        "Nama_Petani": "H. Zakaria PALI",
        "Poktan": "Poktan Lematang Mandiri I",
        "Luas_Ha": 3.45,
        "Status": "Sawah Eksisting (Irigasi Teknis)",
        "Irigasi": "Irigasi Primer Sungai Lematang",
        "IP": "IP 300",
        "Desa": "Handayani Mulya",
        "Kecamatan": "Talang Ubi",
        "Kabupaten": "Penukal Abab Lematang Ilir"
      },
      "geometry": {
        "type": "Polygon",
        "coordinates": [[[104.075, -3.210], [104.088, -3.212], [104.085, -3.220], [104.072, -3.218], [104.075, -3.210]]]
      }
    }
  ]
};
`;

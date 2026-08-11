import React, { useState, useEffect } from 'react';
import { GeoJSONFeature } from '../types/gis';
import { X, MapPin, User, Layers, Calendar, Phone, ShieldCheck, Printer, Sprout, Droplets, Wheat, FileText, Edit3, Save, Check } from 'lucide-react';

interface FieldDetailModalProps {
  feature: GeoJSONFeature | null;
  onClose: () => void;
  isAdmin?: boolean;
  onUpdateFeatureProperties?: (featureId: string, updatedProps: Record<string, any>) => void;
}

export const FieldDetailModal: React.FC<FieldDetailModalProps> = ({ 
  feature, 
  onClose,
  isAdmin = false,
  onUpdateFeatureProperties
}) => {
  const [showCertificateView, setShowCertificateView] = useState<boolean>(false);
  const [isEditingAdmin, setIsEditingAdmin] = useState<boolean>(false);
  const [editableProps, setEditableProps] = useState<Record<string, any>>({});

  useEffect(() => {
    if (feature?.properties) {
      setEditableProps({ ...feature.properties });
    }
  }, [feature]);

  if (!feature) return null;

  const props = feature.properties || {};

  const handlePrintCertificate = () => {
    window.print();
  };

  const handleSaveAdminEdits = () => {
    if (onUpdateFeatureProperties && feature.id) {
      onUpdateFeatureProperties(feature.id, editableProps);
      setIsEditingAdmin(false);
    }
  };

  const handlePropChange = (key: string, val: any) => {
    setEditableProps(prev => ({
      ...prev,
      [key]: val
    }));
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-end pointer-events-none">
      <div className="bg-slate-900/95 border-l border-slate-700/80 w-full max-w-md md:max-w-lg lg:max-w-xl h-full shadow-2xl flex flex-col overflow-hidden text-slate-100 pointer-events-auto animate-in slide-in-from-right duration-300">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
              <Sprout className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono tracking-wider text-emerald-400 uppercase">
                {props.nib || 'NIB-UNMAPPED'}
              </span>
              <h3 className="font-bold text-base text-white">{props.nama_petani || 'Pemilik Bidang'}</h3>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowCertificateView(!showCertificateView)}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>{showCertificateView ? 'Tampilan Data' : 'Format Surat Ket.'}</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {showCertificateView ? (
            /* Printable Official Certificate Layout View */
            <div className="bg-white text-slate-900 p-6 rounded-xl border border-slate-300 shadow-xl space-y-4 print-container">
              <div className="text-center border-b-2 border-slate-900 pb-3">
                <h2 className="font-bold text-sm uppercase tracking-wider text-slate-900">
                  PEMERINTAH KABUPATEN {props.kabupaten?.toUpperCase() || 'PERTANIAN'}
                </h2>
                <h1 className="font-black text-base uppercase text-emerald-800">
                  DINAS PERTANIAN &amp; KETAHANAN PANGAN
                </h1>
                <p className="text-[10px] text-slate-600">
                  Sistem Informasi Geografis (SIG) Cetak Sawah &amp; Peta Bidang Pertanian
                </p>
              </div>

              <div className="text-center py-2">
                <h3 className="font-bold text-xs uppercase underline">
                  SURAT KETERANGAN IDENTIFIKASI BIDANG TANAH SAWAH
                </h3>
                <p className="text-[10px] font-mono text-slate-500">
                  Nomor REG: {props.nib}/SIG-CS/{new Date().getFullYear()}
                </p>
              </div>

              <p className="text-xs text-slate-700 leading-relaxed">
                Menyatakan bahwa lokasi bidang tanah pertanian berikut telah terdaftar dalam Peta Digital Cetak Sawah berbasis data spasial QGIS qgis2web:
              </p>

              <table className="w-full text-xs border-collapse">
                <tbody>
                  <tr className="border-b border-slate-200">
                    <td className="py-1.5 font-semibold text-slate-600 w-1/3">Nomor Induk Bidang (NIB)</td>
                    <td className="py-1.5 font-mono font-bold text-slate-900">: {props.nib}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-1.5 font-semibold text-slate-600">Nama Petani / Pemilik</td>
                    <td className="py-1.5 font-bold text-slate-900">: {props.nama_petani}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-1.5 font-semibold text-slate-600">Kelompok Tani (Poktan)</td>
                    <td className="py-1.5 text-slate-800">: {props.kelompok_tani}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-1.5 font-semibold text-slate-600">Luas Bidang Tanah</td>
                    <td className="py-1.5 font-bold text-emerald-700">: {props.luas_ha} Hektar ({props.luas_m2?.toLocaleString('id-ID')} m²)</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-1.5 font-semibold text-slate-600">Status Cetak Sawah</td>
                    <td className="py-1.5 font-semibold text-slate-900">: {props.status_cetak_sawah}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-1.5 font-semibold text-slate-600">Sistem Irigasi</td>
                    <td className="py-1.5 text-slate-800">: {props.jenis_irigasi}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-1.5 font-semibold text-slate-600">Lokasi Desa / Kecamatan</td>
                    <td className="py-1.5 text-slate-800">: Desa {props.desa}, Kec. {props.kecamatan}, Kab. {props.kabupaten}</td>
                  </tr>
                  <tr className="border-b border-slate-200">
                    <td className="py-1.5 font-semibold text-slate-600">Estimasi Produksi Panen</td>
                    <td className="py-1.5 font-bold text-slate-900">: {props.potensi_panen_ton_ha} Ton/Ha (Total Est. {(props.luas_ha * props.potensi_panen_ton_ha).toFixed(1)} Ton GKP)</td>
                  </tr>
                </tbody>
              </table>

              <div className="pt-6 flex justify-between items-end text-xs">
                <div>
                  <p className="text-[10px] text-slate-500">Koordinat Sistem: WGS 84 / UTM</p>
                  <p className="text-[10px] text-slate-500">Diverifikasi oleh SIG Dinas Pertanian</p>
                </div>
                <div className="text-center">
                  <p className="text-[10px] text-slate-600 mb-8">
                    {props.kabupaten}, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}
                  </p>
                  <p className="font-bold underline text-slate-900">Petugas Pemetaan Spasial</p>
                  <p className="text-[9px] text-slate-500">NIP. 19850312 201001 1 002</p>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-300 flex justify-end">
                <button
                  onClick={handlePrintCertificate}
                  className="bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4 py-2 rounded-lg flex items-center gap-2 cursor-pointer no-print"
                >
                  <Printer className="w-4 h-4" />
                  <span>Cetak Surat Ket. (PDF)</span>
                </button>
              </div>
            </div>
          ) : (
            /* Regular Detailed Dossier View */
            <>
              {/* Image Preview */}
              <div className="relative rounded-2xl overflow-hidden border border-slate-800 h-44 shadow-lg group">
                <img
                  src={props.foto_url || 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=800&auto=format&fit=crop'}
                  alt={props.nama_petani}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                  <span className="bg-emerald-500/90 text-white font-semibold text-xs px-2.5 py-1 rounded-md shadow-md">
                    {props.status_cetak_sawah || 'Terdata'}
                  </span>
                  <span className="bg-slate-900/90 text-slate-300 text-[11px] font-mono px-2 py-0.5 rounded border border-slate-700">
                    Tahun {props.tahun_cetak || 2024}
                  </span>
                </div>
              </div>

              {/* Status & Key Metrics Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5">
                  <span className="text-[11px] text-slate-400 block mb-1">Luas Bidang (Hektar)</span>
                  <p className="text-xl font-bold font-mono text-emerald-400">{props.luas_ha} Ha</p>
                  <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                    ({props.luas_m2?.toLocaleString('id-ID')} m²)
                  </p>
                </div>

                <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3.5">
                  <span className="text-[11px] text-slate-400 block mb-1">Estimasi Produksi Panen</span>
                  <p className="text-xl font-bold font-mono text-amber-400">{props.potensi_panen_ton_ha} Ton/Ha</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Est. Total: <span className="text-amber-300 font-semibold font-mono">{(props.luas_ha * props.potensi_panen_ton_ha).toFixed(1)} Ton</span>
                  </p>
                </div>
              </div>

              {/* Details Sections */}
              <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <User className="w-4 h-4 text-emerald-400" />
                  Data Kepemilikan &amp; Kelompok Tani
                </h4>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Nama Petani</span>
                    <span className="font-semibold text-white">{props.nama_petani}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Kelompok Tani (Poktan)</span>
                    <span className="font-semibold text-white">{props.kelompok_tani}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Kontak Petani</span>
                    <span className="font-mono text-slate-200">{props.kontak_petani || '-'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Status Kepemilikan</span>
                    <span className="font-semibold text-emerald-300">{props.status_kepemilikan || 'Hak Milik'}</span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <Droplets className="w-4 h-4 text-sky-400" />
                  Irigasi &amp; Teknik Budidaya
                </h4>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Sistem Irigasi</span>
                    <span className="font-semibold text-slate-200">{props.jenis_irigasi}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Indeks Pertanaman (IP)</span>
                    <span className="font-bold text-sky-400">{props.indeks_pertanaman}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Varietas Unggul</span>
                    <span className="font-semibold text-emerald-400">{props.varietas}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Kabupaten / Kota</span>
                    <span className="text-slate-200">{props.kabupaten}</span>
                  </div>
                </div>
              </div>

              {/* Location */}
              <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-4 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-rose-400" />
                  Alamat Administratif
                </h4>
                <p className="text-xs text-slate-300">
                  Desa {props.desa}, Kecamatan {props.kecamatan}, Kabupaten {props.kabupaten}, Jawa Barat.
                </p>
              </div>

              {/* Remarks */}
              <div className="bg-slate-800/50 border border-slate-800 rounded-2xl p-4 space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Catatan Lapangan GIS
                </h4>
                <p className="text-xs text-slate-300 leading-relaxed italic">
                  "{props.keterangan || 'Tidak ada catatan tambahan.'}"
                </p>
              </div>

              {/* Dynamic Complete Attributes Table from Shapefile/QGIS */}
              <div className="bg-slate-800/60 border border-slate-700/80 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-700 pb-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-emerald-400" />
                    <span>Tabel Seluruh Atribut Berkas ({Object.keys(props).length} Kolom)</span>
                  </h4>

                  {isAdmin && (
                    isEditingAdmin ? (
                      <button
                        onClick={handleSaveAdminEdits}
                        className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan Perubahan</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => setIsEditingAdmin(true)}
                        className="px-2 py-1 bg-slate-700 hover:bg-slate-600 text-amber-300 border border-amber-500/30 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Edit Atribut (Admin)</span>
                      </button>
                    )
                  )}
                </div>

                <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-700/60 bg-slate-950/80 p-2">
                  <table className="w-full text-[11px] font-mono">
                    <thead>
                      <tr className="text-left text-slate-400 border-b border-slate-800 pb-1">
                        <th className="py-1 px-2 font-bold uppercase text-[10px] text-emerald-400">Nama Atribut</th>
                        <th className="py-1 px-2 font-bold uppercase text-[10px] text-slate-300">Nilai Atribut</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {Object.entries(props).map(([key, value]) => (
                        <tr key={key} className="hover:bg-slate-800/50">
                          <td className="py-1.5 px-2 text-slate-400 font-semibold">{key}</td>
                          <td className="py-1.5 px-2 text-slate-200">
                            {isEditingAdmin ? (
                              <input
                                type="text"
                                value={editableProps[key] !== undefined ? String(editableProps[key]) : ''}
                                onChange={(e) => handlePropChange(key, e.target.value)}
                                className="w-full bg-slate-900 border border-slate-700 rounded px-2 py-1 text-xs text-amber-200 focus:outline-none focus:border-amber-400 font-mono"
                              />
                            ) : (
                              typeof value === 'object' ? JSON.stringify(value) : String(value ?? '-')
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/80 flex items-center justify-between">
          <span className="text-[10px] text-slate-500 font-mono">
            CRS: EPSG:4326 (WGS 84)
          </span>
          <button
            onClick={() => setShowCertificateView(!showCertificateView)}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>{showCertificateView ? 'Kembali ke Detail' : 'Cetak Dokumen'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

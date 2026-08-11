export interface VisitorUser {
  id: string;
  name: string;
  email: string;
  occupation: string;
  phone: string;
  status: 'Pengunjung Laman';
  createdAt: string;
}

export const OCCUPATION_OPTIONS = [
  'PNS / ASN (Pegawai Negeri)',
  'Petani / Pekebun',
  'Penyuluh Pertanian / PPL',
  'Pegawai Swasta / BUMD / BUMN',
  'Pelajar / Mahasiswa',
  'Peneliti / Dosen / Akademisi',
  'Wiraswasta / Usaha Mandiri',
  'Masyarakat Umum',
  'Lainnya'
] as const;

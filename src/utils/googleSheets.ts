import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User, signOut } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { LayerConfig } from '../types/gis';
import { VisitorUser } from '../types/visitor';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

const provider = new GoogleAuthProvider();
provider.addScope('https://www.googleapis.com/auth/spreadsheets');
provider.addScope('https://www.googleapis.com/auth/drive.file');

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export const initGoogleAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const signInWithGoogle = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Gagal mendapatkan Access Token dari Google OAuth');
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error: any) {
    console.error('SignIn Google error:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getCachedAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const googleSignOut = async () => {
  await signOut(auth);
  cachedAccessToken = null;
};

/**
 * Creates a new Google Spreadsheet with title and initial row data
 */
export async function createGoogleSpreadsheet(
  title: string,
  headers: string[],
  rows: (string | number)[][],
  accessToken: string
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  // 1. Create Spreadsheet
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        title: title,
      },
      sheets: [
        {
          properties: {
            title: 'Data GIS',
          },
        },
      ],
    }),
  });

  if (!createRes.ok) {
    const errData = await createRes.json();
    throw new Error(errData.error?.message || 'Gagal membuat Google Spreadsheet baru.');
  }

  const createData = await createRes.json();
  const spreadsheetId = createData.spreadsheetId;
  const spreadsheetUrl = createData.spreadsheetUrl;

  // 2. Append Headers and Values
  const values = [headers, ...rows];
  const appendRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/Data GIS!A1:append?valueInputOption=USER_ENTERED`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        values: values,
      }),
    }
  );

  if (!appendRes.ok) {
    const errData = await appendRes.json();
    throw new Error(errData.error?.message || 'Gagal mengisikan baris data ke Google Spreadsheet.');
  }

  return { spreadsheetId, spreadsheetUrl };
}

/**
 * Reads values from an existing Google Spreadsheet ID
 */
export async function readGoogleSpreadsheet(
  spreadsheetId: string,
  range = 'A1:Z100',
  accessToken: string
): Promise<(string | number)[][]> {
  const res = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(range)}`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    }
  );

  if (!res.ok) {
    const errData = await res.json();
    throw new Error(errData.error?.message || 'Gagal membaca data dari Google Spreadsheet.');
  }

  const data = await res.json();
  return data.values || [];
}

/**
 * Helper to convert a GIS Layer's feature properties into spreadsheet rows
 */
export function formatLayerToSpreadsheetData(layer: LayerConfig) {
  if (!layer.geoJsonData || !layer.geoJsonData.features || layer.geoJsonData.features.length === 0) {
    return { headers: ['ID', 'Nama Layer'], rows: [] };
  }

  // Collect unique property keys across features
  const propertyKeysSet = new Set<string>();
  layer.geoJsonData.features.forEach((feat) => {
    if (feat.properties) {
      Object.keys(feat.properties).forEach((k) => propertyKeysSet.add(k));
    }
  });

  const propertyKeys = Array.from(propertyKeysSet);
  const headers = ['NO', 'TIPE GEOMETRI', ...propertyKeys];

  const rows = layer.geoJsonData.features.map((feat, idx) => {
    const props = feat.properties || {};
    const propValues = propertyKeys.map((k) => props[k] ?? '');
    return [idx + 1, feat.geometry?.type || 'Unknown', ...propValues];
  });

  return { headers, rows };
}

/**
 * Helper to convert Visitor Users into spreadsheet rows
 */
export function formatVisitorsToSpreadsheetData(visitors: VisitorUser[]) {
  const headers = ['NO', 'ID PENGUNJUNG', 'NAMA LENGKAP', 'EMAIL AKTIF', 'PEKERJAAN', 'NO. HP / WA', 'STATUS', 'WAKTU DAFTAR'];
  const rows = visitors.map((v, idx) => [
    idx + 1,
    v.id,
    v.name,
    v.email,
    v.occupation,
    v.phone,
    v.status,
    new Date(v.createdAt).toLocaleString('id-ID'),
  ]);

  return { headers, rows };
}

/**
 * Syncs/Uploads visitor logs directly to Google Drive as a Google Spreadsheet
 */
export async function syncVisitorsToGoogleDriveSheet(
  visitors: VisitorUser[],
  token?: string
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  const accessToken = token || cachedAccessToken;
  if (!accessToken) {
    throw new Error('Sesi Google OAuth tidak ditemukan. Silakan Sign In dengan akun Google terlebih dahulu.');
  }

  const { headers, rows } = formatVisitorsToSpreadsheetData(visitors);
  const title = `Rekaman Pengunjung WebGIS PALI (${new Date().toLocaleDateString('id-ID')})`;

  return await createGoogleSpreadsheet(title, headers, rows, accessToken);
}


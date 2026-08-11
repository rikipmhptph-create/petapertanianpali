import { get, set, del } from 'idb-keyval';
import { LayerConfig } from '../types/gis';
import { initialLayers } from '../data/sampleCetakSawah';

const LAYERS_STORAGE_KEY = 'gis_pali_saved_layers_v1';
const DASHBOARD_CONFIG_KEY = 'gis_pali_dashboard_config_v1';

export interface DashboardConfig {
  title: string;
  subtitle: string;
}

export const DEFAULT_DASHBOARD_CONFIG: DashboardConfig = {
  title: 'DASHBOARD GIS PERTANIAN',
  subtitle: 'Sistem Informasi Geografis Bidang Pertanian PALI'
};

/**
 * Loads layers from IndexedDB. If none are found, initializes with initial sample layers.
 */
export async function loadSavedLayers(): Promise<LayerConfig[]> {
  try {
    const saved = await get<LayerConfig[]>(LAYERS_STORAGE_KEY);
    if (saved && Array.isArray(saved) && saved.length > 0) {
      return saved;
    }
  } catch (err) {
    console.warn('Gagal membaca data spatial dari IndexedDB:', err);
  }
  return initialLayers;
}

/**
 * Saves layers array to IndexedDB asynchronously.
 */
export async function saveLayersToStorage(layers: LayerConfig[]): Promise<void> {
  try {
    await set(LAYERS_STORAGE_KEY, layers);
  } catch (err) {
    console.error('Gagal menyimpan layers ke IndexedDB:', err);
  }
}

/**
 * Loads dashboard title and subtitle config.
 */
export async function loadDashboardConfig(): Promise<DashboardConfig> {
  try {
    const saved = await get<DashboardConfig>(DASHBOARD_CONFIG_KEY);
    if (saved && saved.title) {
      if (saved.title === 'Dashboard Cetak Sawah GIS') {
        saved.title = 'DASHBOARD GIS PERTANIAN';
      }
      return saved;
    }
  } catch (err) {
    console.warn('Gagal membaca konfig dashboard dari IndexedDB:', err);
  }
  return DEFAULT_DASHBOARD_CONFIG;
}

/**
 * Saves dashboard title and subtitle config.
 */
export async function saveDashboardConfig(config: DashboardConfig): Promise<void> {
  try {
    await set(DASHBOARD_CONFIG_KEY, config);
  } catch (err) {
    console.error('Gagal menyimpan konfig dashboard ke IndexedDB:', err);
  }
}

/**
 * Resets storage back to default sample layers.
 */
export async function resetLayersStorage(): Promise<LayerConfig[]> {
  try {
    await del(LAYERS_STORAGE_KEY);
    await del(DASHBOARD_CONFIG_KEY);
  } catch (err) {
    console.error('Gagal mereset IndexedDB:', err);
  }
  return initialLayers;
}


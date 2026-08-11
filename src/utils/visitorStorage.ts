import { VisitorUser } from '../types/visitor';

const VISITOR_SESSION_KEY = 'gis_pali_active_visitor_v1';
const VISITOR_LOGS_KEY = 'gis_pali_visitor_logs_v1';

// Initial sample visitor logs so the admin dashboard has recorded history right away
const INITIAL_VISITOR_LOGS: VisitorUser[] = [
  {
    id: 'vlog-101',
    name: 'Ir. Hendra Gunawan',
    email: 'hendra.gunawan@agri.id',
    occupation: 'Penyuluh Pertanian / PPL',
    phone: '081278901234',
    status: 'Pengunjung Laman',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString()
  },
  {
    id: 'vlog-102',
    name: 'Siti Rahmawati, S.P.',
    email: 'siti.rahma@ununsri.ac.id',
    occupation: 'Peneliti / Dosen / Akademisi',
    phone: '085267118900',
    status: 'Pengunjung Laman',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString()
  },
  {
    id: 'vlog-103',
    name: 'Supriyanto',
    email: 'supri.poktan@gmail.com',
    occupation: 'Petani / Pekebun',
    phone: '081369004512',
    status: 'Pengunjung Laman',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString()
  }
];

/**
 * Gets the current active visitor session from localStorage
 */
export function getActiveVisitor(): VisitorUser | null {
  try {
    const data = localStorage.getItem(VISITOR_SESSION_KEY);
    if (data) {
      return JSON.parse(data) as VisitorUser;
    }
  } catch (err) {
    console.warn('Gagal membaca sesi pengunjung:', err);
  }
  return null;
}

/**
 * Sets active visitor session and records them into visitor logs history
 */
export function setActiveVisitor(visitor: Omit<VisitorUser, 'id' | 'createdAt' | 'status'>): VisitorUser {
  const newVisitor: VisitorUser = {
    ...visitor,
    id: `vlog-${Date.now()}`,
    status: 'Pengunjung Laman',
    createdAt: new Date().toISOString()
  };

  try {
    localStorage.setItem(VISITOR_SESSION_KEY, JSON.stringify(newVisitor));
    
    // Also append to visitor logs
    const existingLogs = getVisitorLogs();
    const updatedLogs = [newVisitor, ...existingLogs];
    localStorage.setItem(VISITOR_LOGS_KEY, JSON.stringify(updatedLogs));
  } catch (err) {
    console.error('Gagal menyimpan data pengunjung:', err);
  }

  return newVisitor;
}

/**
 * Clears active visitor session (Logout visitor)
 */
export function clearActiveVisitor(): void {
  try {
    localStorage.removeItem(VISITOR_SESSION_KEY);
  } catch (err) {
    console.error('Gagal menghapus sesi pengunjung:', err);
  }
}

/**
 * Gets all recorded visitor logs
 */
export function getVisitorLogs(): VisitorUser[] {
  try {
    const data = localStorage.getItem(VISITOR_LOGS_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (err) {
    console.warn('Gagal membaca log pengunjung:', err);
  }
  
  // Seed initial logs if empty
  try {
    localStorage.setItem(VISITOR_LOGS_KEY, JSON.stringify(INITIAL_VISITOR_LOGS));
  } catch (_) {}
  return INITIAL_VISITOR_LOGS;
}

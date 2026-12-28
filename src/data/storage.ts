import { DB_STORAGE_KEY, SESSION_STORAGE_KEY } from '../constants';
import { DatabaseSchema, JobSeekerProfile, ResumeFileMeta, Session } from '../types';
import { buildSampleResumeDataUrl } from '../utils/pdf';

const BLOB_DB_NAME = 'careerconnect_blobs_v1';
const BLOB_STORE_NAME = 'blobs';

// In-memory fallback used in Node/Vitest or when storage APIs are restricted
const memoryStorage = new Map<string, string>();
const memoryBlobs = new Map<string, string>();

type ChangeListener = () => void;
const listeners = new Set<ChangeListener>();

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function getRawItem(key: string): string | null {
  if (hasLocalStorage()) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memoryStorage.get(key) ?? null;
    }
  }
  return memoryStorage.get(key) ?? null;
}

export function setRawItem(key: string, value: string): void {
  if (hasLocalStorage()) {
    try {
      window.localStorage.setItem(key, value);
      return;
    } catch {
      memoryStorage.set(key, value);
      throw new Error(
        'Browser storage quota exceeded. Try uploading smaller files or exporting and clearing old data.',
      );
    }
  }
  memoryStorage.set(key, value);
}

export function removeRawItem(key: string): void {
  if (hasLocalStorage()) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
  memoryStorage.delete(key);
}

export function notifyChange(): void {
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeStorageChange(listener: ChangeListener): () => void {
  listeners.add(listener);
  if (typeof window === 'undefined') {
    return () => {
      listeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === DB_STORAGE_KEY || event.key === SESSION_STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function readDatabase(): DatabaseSchema | null {
  const raw = getRawItem(DB_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.users)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeDatabase(db: DatabaseSchema): void {
  setRawItem(DB_STORAGE_KEY, JSON.stringify(db));
  notifyChange();
}

export function readSession(): Session | null {
  const raw = getRawItem(SESSION_STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Session;
    if (!parsed?.userId || !parsed?.role) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeSession(session: Session | null): void {
  if (session) {
    setRawItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } else {
    removeRawItem(SESSION_STORAGE_KEY);
  }
  notifyChange();
}

export function clearMemoryStorageForTests(): void {
  memoryStorage.clear();
  memoryBlobs.clear();
  removeRawItem(DB_STORAGE_KEY);
  removeRawItem(SESSION_STORAGE_KEY);
}

// ---------- IndexedDB Blob Store for PDFs, Photos & Company Logos ----------

function hasIndexedDB(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openBlobDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(BLOB_DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(BLOB_STORE_NAME)) {
        db.createObjectStore(BLOB_STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveBlobDataUrl(blobId: string, dataUrl: string): Promise<void> {
  memoryBlobs.set(blobId, dataUrl);
  if (!hasIndexedDB()) return;
  try {
    const db = await openBlobDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BLOB_STORE_NAME, 'readwrite');
      tx.objectStore(BLOB_STORE_NAME).put(dataUrl, blobId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Fallback to in-memory cache already set above
  }
}

export async function getBlobDataUrl(blobId: string): Promise<string | null> {
  if (!blobId) return null;
  const cached = memoryBlobs.get(blobId);
  if (cached) return cached;
  if (!hasIndexedDB()) return null;
  try {
    const db = await openBlobDb();
    const result = await new Promise<string | null>((resolve, reject) => {
      const tx = db.transaction(BLOB_STORE_NAME, 'readonly');
      const req = tx.objectStore(BLOB_STORE_NAME).get(blobId);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    if (result) memoryBlobs.set(blobId, result);
    return result;
  } catch {
    return null;
  }
}

export async function deleteBlobDataUrl(blobId: string): Promise<void> {
  memoryBlobs.delete(blobId);
  if (!hasIndexedDB()) return;
  try {
    const db = await openBlobDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BLOB_STORE_NAME, 'readwrite');
      tx.objectStore(BLOB_STORE_NAME).delete(blobId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

export async function clearAllBlobs(): Promise<void> {
  memoryBlobs.clear();
  if (!hasIndexedDB()) return;
  try {
    const db = await openBlobDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(BLOB_STORE_NAME, 'readwrite');
      tx.objectStore(BLOB_STORE_NAME).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}

/**
 * Resolves a resume file data URL from IndexedDB, or dynamically constructs a valid PDF
 * for seeded sample candidates so Download / Preview always works offline.
 */
export async function resolveResumeDataUrl(
  resume: ResumeFileMeta | undefined,
  profile: JobSeekerProfile | undefined,
): Promise<string | null> {
  if (!resume) return null;
  const stored = await getBlobDataUrl(resume.blobId);
  if (stored) return stored;
  if (resume.isSampleGenerated && profile) {
    return buildSampleResumeDataUrl({
      fullName: profile.fullName,
      headline: profile.headline,
      email: profile.email,
      phone: profile.phone,
      location: profile.location,
      qualification: profile.qualification,
      collegeName: profile.collegeName,
      experienceLevel: profile.experienceLevel,
      skills: profile.skills,
      preferredCategories: profile.preferredCategories,
      bio: profile.bio,
      linkedinUrl: profile.linkedinUrl,
      githubUrl: profile.githubUrl,
      portfolioUrl: profile.portfolioUrl,
    });
  }
  return null;
}

export function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to read selected file.'));
    };
    reader.onerror = () => reject(reader.error || new Error('File read error.'));
    reader.readAsDataURL(file);
  });
}

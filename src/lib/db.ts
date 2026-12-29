export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  favorite: boolean;
  playCount: number;
  lastPlayedAt: number | null;
  addedAt: number;
  mime: string;
  hasArtwork: boolean;
}

export interface TrackBlob {
  id: string;
  audio: Blob;
  artwork: Blob | null;
}

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
}

const DB_NAME = 'muzik-calar';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('tracks')) {
        db.createObjectStore('tracks', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('blobs')) {
        db.createObjectStore('blobs', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('playlists')) {
        db.createObjectStore('playlists', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function withStore<T>(
  name: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(name, mode);
    const req = fn(tx.objectStore(name));
    tx.oncomplete = () => resolve(req.result as T);
    tx.onerror = () => reject(tx.error);
  });
}

export const db = {
  getTracks: () => withStore<Track[]>('tracks', 'readonly', (s) => s.getAll()),
  putTrack: (track: Track) => withStore('tracks', 'readwrite', (s) => s.put(track)),
  deleteTrack: (id: string) => withStore('tracks', 'readwrite', (s) => s.delete(id)),

  getBlob: (id: string) =>
    withStore<TrackBlob | undefined>('blobs', 'readonly', (s) => s.get(id)),
  putBlob: (blob: TrackBlob) => withStore('blobs', 'readwrite', (s) => s.put(blob)),
  deleteBlob: (id: string) => withStore('blobs', 'readwrite', (s) => s.delete(id)),

  getPlaylists: () => withStore<Playlist[]>('playlists', 'readonly', (s) => s.getAll()),
  putPlaylist: (pl: Playlist) => withStore('playlists', 'readwrite', (s) => s.put(pl)),
  deletePlaylist: (id: string) => withStore('playlists', 'readwrite', (s) => s.delete(id)),
};

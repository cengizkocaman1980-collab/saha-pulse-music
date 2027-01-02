// Isolated storage keys (strictly `sp_music_` prefix)
export const SCREEN_THEME_ACTIVE_KEY = 'sp_music_active_screen_theme';
export const TRACK_SCREEN_THEMES_KEY = 'sp_music_track_screen_themes';
export const SCREEN_THEME_UPLOADS_KEY = 'sp_music_uploaded_themes';
export const SCREEN_THEME_DB_NAME = 'sp_music_themes_db';
const STORE_NAME = 'media';
const DB_VERSION = 1;

export type ScreenThemeSelection =
  | { kind: 'tube'; id: 'tube' }
  | { kind: 'preset'; id: BuiltInScreenThemeId }
  | { kind: 'custom'; id: string };

export type BuiltInScreenThemeId = 'ice-glass';

export type BuiltInScreenThemeDef = {
  id: BuiltInScreenThemeId;
  kind: 'preset';
  name: string;
  subtitle: string;
};

export interface UploadedScreenThemeMeta {
  id: string;
  name: string;
  mediaType: 'image' | 'video';
  mime: string;
  source: 'file' | 'url';
  createdAt: number;
}

export const BUILT_IN_SCREEN_THEMES: BuiltInScreenThemeDef[] = [
  {
    id: 'ice-glass',
    kind: 'preset',
    name: 'Buz Cam Işığı',
    subtitle: 'Mavi cam ve ışık parıltısı',
  },
];

const DEFAULT_SELECTION: ScreenThemeSelection = { kind: 'tube', id: 'tube' };
const VALID_PRESETS = new Set<string>(['ice-glass']);

function normalizeSelection(raw: unknown): ScreenThemeSelection {
  if (!raw || typeof raw !== 'object') return DEFAULT_SELECTION;
  const parsed = raw as Partial<ScreenThemeSelection>;
  if (parsed.kind === 'preset' && typeof parsed.id === 'string' && VALID_PRESETS.has(parsed.id)) {
    return { kind: 'preset', id: parsed.id as BuiltInScreenThemeId };
  }
  if (parsed.kind === 'custom' && typeof parsed.id === 'string' && parsed.id.trim()) {
    return { kind: 'custom', id: parsed.id };
  }
  return DEFAULT_SELECTION;
}

export function loadActiveScreenTheme(): ScreenThemeSelection {
  try {
    const raw = localStorage.getItem(SCREEN_THEME_ACTIVE_KEY);
    if (!raw) return DEFAULT_SELECTION;
    return normalizeSelection(JSON.parse(raw));
  } catch {
    return DEFAULT_SELECTION;
  }
}

export function saveActiveScreenTheme(sel: ScreenThemeSelection): void {
  try {
    localStorage.setItem(SCREEN_THEME_ACTIVE_KEY, JSON.stringify(sel));
  } catch {
    // ignore storage errors
  }
}

export function loadTrackScreenThemes(): Record<string, ScreenThemeSelection> {
  try {
    const raw = localStorage.getItem(TRACK_SCREEN_THEMES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    const result: Record<string, ScreenThemeSelection> = {};
    for (const [trackId, val] of Object.entries(parsed)) {
      const sel = normalizeSelection(val);
      if (sel.kind !== 'tube') {
        result[trackId] = sel;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function saveTrackScreenThemes(map: Record<string, ScreenThemeSelection>): void {
  try {
    localStorage.setItem(TRACK_SCREEN_THEMES_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function loadUploadedThemeMetas(): UploadedScreenThemeMeta[] {
  try {
    const raw = localStorage.getItem(SCREEN_THEME_UPLOADS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is UploadedScreenThemeMeta =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        (item.mediaType === 'image' || item.mediaType === 'video') &&
        typeof item.mime === 'string'
    );
  } catch {
    return [];
  }
}

export function saveUploadedThemeMetas(list: UploadedScreenThemeMeta[]): void {
  try {
    localStorage.setItem(SCREEN_THEME_UPLOADS_KEY, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

// ---------- IndexedDB: sp_music_themes_db ----------

function openThemesDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(SCREEN_THEME_DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const database = req.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function putThemeBlob(id: string, blob: Blob): Promise<void> {
  const database = await openThemesDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({ id, blob });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    database.close();
  }
}

export async function getThemeBlob(id: string): Promise<Blob | null> {
  const database = await openThemesDb();
  try {
    return await new Promise<Blob | null>((resolve, reject) => {
      const tx = database.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(id);
      req.onsuccess = () => {
        const rec = req.result as { id: string; blob: Blob } | undefined;
        resolve(rec?.blob ?? null);
      };
      req.onerror = () => reject(req.error);
    });
  } finally {
    database.close();
  }
}

export async function deleteThemeBlob(id: string): Promise<void> {
  const database = await openThemesDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = database.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    database.close();
  }
}

// ---------- Helpers for File & URL Import ----------

function makeId(prefix = 'st'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function cleanFileName(raw: string): string {
  const stripped = raw.replace(/\.[^.]+$/, '').trim();
  return stripped.length > 0 ? stripped.slice(0, 32) : 'Özel Görsel';
}

function isVideoMimeOrName(mime: string, name: string): boolean {
  return mime.startsWith('video/') || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(name);
}

function isImageMimeOrName(mime: string, name: string): boolean {
  return mime.startsWith('image/') || /\.(jpe?g|png|webp|gif|bmp|avif)(\?|$)/i.test(name);
}

export async function saveMediaThemeBlob(
  blob: Blob,
  name: string,
  source: 'file' | 'url',
  hintName = ''
): Promise<UploadedScreenThemeMeta> {
  const mime = blob.type || '';
  const video = isVideoMimeOrName(mime, hintName);
  const image = isImageMimeOrName(mime, hintName);
  if (!video && !image) {
    throw new Error('Desteklenen formatlar: JPG, PNG, WEBP, GIF, MP4 veya JSON tema dosyası.');
  }
  const id = makeId('st');
  await putThemeBlob(id, blob);
  return {
    id,
    name: cleanFileName(name),
    mediaType: video ? 'video' : 'image',
    mime: mime || (video ? 'video/mp4' : 'image/png'),
    source,
    createdAt: Date.now(),
  };
}

export async function downloadThemeFromUrl(
  rawUrl: string
): Promise<
  | { type: 'media'; meta: UploadedScreenThemeMeta; blob: Blob }
  | { type: 'palette'; data: unknown; name: string }
> {
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    throw new Error('Lütfen http:// veya https:// ile başlayan geçerli bir bağlantı gir.');
  }

  let res: Response;
  try {
    res = await fetch(trimmed, { mode: 'cors' });
  } catch {
    throw new Error(
      'Bağlantı indirilemedi (çevrimdışı veya sunucu CORS kısıtı olabilir). Dosyayı cihaza indirip "Telefondan Yükle" ile ekleyebilirsiniz.'
    );
  }

  if (!res.ok) {
    throw new Error(
      `Sunucu dosyayı göndermedi (${res.status}). Cihaza indirip "Telefondan Yükle" ile ekleyebilirsiniz.`
    );
  }

  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  const urlPath = trimmed.split('?')[0];
  const fileName = urlPath.split('/').pop() || 'İndirilen Tema';

  if (contentType.includes('application/json') || /\.json$/i.test(urlPath)) {
    try {
      const data = await res.json();
      return { type: 'palette', data, name: cleanFileName(fileName) };
    } catch {
      throw new Error('JSON tema dosyası okunamadı.');
    }
  }

  const blob = await res.blob();
  if (blob.size === 0) {
    throw new Error('Boş dosya döndü. Cihaza indirip "Telefondan Yükle" ile deneyebilirsiniz.');
  }
  const meta = await saveMediaThemeBlob(blob, fileName, 'url', urlPath);
  return { type: 'media', meta, blob };
}

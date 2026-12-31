export interface AudioMeta {
  title?: string;
  artist?: string;
  album?: string;
  artwork?: Blob;
}

export interface ResolvedTrackMeta {
  title: string;
  artist: string;
  album: string;
  artwork?: Blob;
}

const UNKNOWN_ARTIST_PATTERNS = new Set([
  'bilinmeyen sanatçı',
  'bilinmeyen sanatci',
  'unknown artist',
  'unknown',
  '<unknown>',
]);

const AUDIO_EXTENSION_RE = /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|weba|webm|wma|aiff|alac)$/i;

const BRACKET_JUNK_RE =
  /\s*[([]\s*(?:official\s*(?:music\s*)?(?:video|audio|lyric\s*video|visualizer|hd|hq)?|lyric(?:s|\s*video)?|audio(?:\s*only)?|music\s*video|video\s*clip|full\s*(?:audio|video|song)|visualizer|hq|hd|4k|uhd|mv|m\/v|topic|clean|explicit|original\s*(?:mix|audio|video)?|remastered(?:\s*\d{4})?|\d{4}\s*remaster|320\s*kbps|128\s*kbps|256\s*kbps|flac|mp3)\s*[)\]]\s*/gi;

const DASH_SPLIT_RE = /\s+(?:[-–—])\s+/;

export function isUnknownArtist(artist?: string | null): boolean {
  if (!artist) return true;
  const normalized = artist.trim().toLocaleLowerCase('tr-TR');
  if (!normalized) return true;
  return (
    UNKNOWN_ARTIST_PATTERNS.has(normalized) ||
    UNKNOWN_ARTIST_PATTERNS.has(artist.trim().toLowerCase())
  );
}

export function cleanMediaText(raw: string): string {
  if (!raw) return '';
  let s = raw.replace(/\0/g, '').trim();
  s = s.replace(AUDIO_EXTENSION_RE, '');
  // Replace underscores with spaces when the name looks underscore-delimited
  if (s.includes('_') && !s.includes(' ')) {
    s = s.replace(/_+/g, ' ');
  } else {
    s = s.replace(/\s*_\s*/g, ' ');
  }
  // Strip bracketed junk tags repeatedly (in case multiple appear in a row)
  let prev = '';
  while (prev !== s) {
    prev = s;
    s = s.replace(BRACKET_JUNK_RE, ' ');
  }
  // Remove trailing orphan quality markers without brackets (e.g. " - Official Audio")
  s = s.replace(/\s*[-–—]\s*(?:official\s*(?:music\s*)?(?:video|audio)|lyric\s*video|audio|hd|hq)\s*$/i, '');
  s = s.replace(/\s{2,}/g, ' ').replace(/^[\s\-–—._]+|[\s\-–—._]+$/g, '');
  return s.trim();
}

export function parseFilenameMeta(rawName: string): { artist: string; title: string } {
  const cleaned = cleanMediaText(rawName);
  if (!cleaned) return { artist: '', title: '' };

  // Strip leading numeric track index like "01. " or "02 - "
  const withoutTrackNum = cleaned.replace(/^\d{1,3}\s*[.)]\s+/, '').trim();
  const base = withoutTrackNum || cleaned;

  const match = base.match(DASH_SPLIT_RE);
  if (match && match.index != null) {
    const left = base.slice(0, match.index).trim();
    const right = base.slice(match.index + match[0].length).trim();
    if (left && right) {
      return {
        artist: isUnknownArtist(left) ? '' : left,
        title: right,
      };
    }
  }
  return { artist: '', title: base };
}

export function resolveTrackMeta(fileName: string, id3Meta: AudioMeta): ResolvedTrackMeta {
  const fallback = parseFilenameMeta(fileName);
  let title = id3Meta.title ? cleanMediaText(id3Meta.title) : '';
  let artist = id3Meta.artist && !isUnknownArtist(id3Meta.artist) ? id3Meta.artist.trim() : '';
  const album = id3Meta.album ? id3Meta.album.trim() : '';

  // If ID3 title itself contains "Artist - Title" and artist is missing, split it cleanly
  if (!artist && title) {
    const split = parseFilenameMeta(title);
    if (split.artist && split.title) {
      artist = split.artist;
      title = split.title;
    }
  }

  if (!title) {
    title = fallback.title || fileName.replace(AUDIO_EXTENSION_RE, '').trim() || 'İsimsiz Parça';
  }
  if (!artist && fallback.artist) {
    artist = fallback.artist;
  }

  return {
    title,
    artist: isUnknownArtist(artist) ? '' : artist,
    album,
    artwork: id3Meta.artwork,
  };
}

export function migrateTrackMeta<T extends { title: string; artist: string }>(
  track: T
): { next: T; changed: boolean } {
  let nextArtist = isUnknownArtist(track.artist) ? '' : track.artist.trim();
  let nextTitle = track.title.trim();

  const cleanedTitle = cleanMediaText(nextTitle);
  if (cleanedTitle) {
    nextTitle = cleanedTitle;
  }

  if (!nextArtist && nextTitle) {
    const split = parseFilenameMeta(nextTitle);
    if (split.artist && split.title) {
      nextArtist = split.artist;
      nextTitle = split.title;
    }
  }

  const changed = nextArtist !== track.artist || nextTitle !== track.title;
  if (!changed) return { next: track, changed: false };
  return { next: { ...track, title: nextTitle, artist: nextArtist }, changed: true };
}

function decodeText(data: Uint8Array, enc: number): string {
  try {
    let raw = '';
    if (enc === 1) raw = new TextDecoder('utf-16').decode(data);
    else if (enc === 2) raw = new TextDecoder('utf-16be').decode(data);
    else if (enc === 3) raw = new TextDecoder('utf-8').decode(data);
    else raw = new TextDecoder('iso-8859-1').decode(data);
    return raw.replace(/\0+$/, '').replace(/\0+/g, ' ').trim();
  } catch {
    return '';
  }
}

function readTextFrame(buf: Uint8Array, start: number, len: number): string {
  if (len < 1) return '';
  const enc = buf[start];
  return decodeText(buf.subarray(start + 1, start + len), enc);
}

function readArtFrame(buf: Uint8Array, start: number, len: number, legacy: boolean): Blob | undefined {
  const frame = buf.subarray(start, start + len);
  if (frame.length < 4) return undefined;
  let p = 1;
  if (legacy) {
    p = 4;
  } else {
    while (p < frame.length && frame[p] !== 0) p++;
    p++;
  }
  p++; // picture type byte
  if (p >= frame.length) return undefined;
  // Skip optional null-terminated description
  const enc = frame[0];
  if (enc === 1 || enc === 2) {
    while (p + 1 < frame.length && !(frame[p] === 0 && frame[p + 1] === 0)) p += 2;
    p += 2;
  } else {
    while (p < frame.length && frame[p] !== 0) p++;
    p++;
  }
  if (p >= frame.length) {
    // Fallback if frame had no description terminator before image magic bytes
    let magicIdx = 4;
    for (let i = 1; i < Math.min(frame.length - 4, 128); i++) {
      if (
        (frame[i] === 0xff && frame[i + 1] === 0xd8 && frame[i + 2] === 0xff) ||
        (frame[i] === 0x89 && frame[i + 1] === 0x50 && frame[i + 2] === 0x4e && frame[i + 3] === 0x47)
      ) {
        magicIdx = i;
        break;
      }
    }
    p = magicIdx;
  }
  const data = frame.subarray(p);
  if (data.length < 8) return undefined;
  const rawMime = legacy
    ? decodeText(frame.subarray(1, 4), 0)
    : decodeText(frame.subarray(1, frame.indexOf(0, 1) > 1 ? frame.indexOf(0, 1) : 11), 0);
  let type = 'image/jpeg';
  if (rawMime.toLowerCase().includes('png')) type = 'image/png';
  else if (rawMime.toLowerCase().includes('webp')) type = 'image/webp';
  else if (rawMime.toLowerCase().includes('gif')) type = 'image/gif';
  else if (rawMime.startsWith('image/')) type = rawMime;
  return new Blob([data.slice()], { type });
}

function decodeId3v1String(bytes: Uint8Array): string {
  const zeroIdx = bytes.indexOf(0);
  const sliced = zeroIdx >= 0 ? bytes.subarray(0, zeroIdx) : bytes;
  // Prefer UTF-8 when valid without replacement characters, else latin1
  try {
    const utf8 = new TextDecoder('utf-8', { fatal: true }).decode(sliced).trim();
    if (utf8) return utf8;
  } catch {
    // fall back to iso-8859-1 / windows-1254 for Turkish legacy ID3v1 tags
  }
  try {
    return new TextDecoder('windows-1254').decode(sliced).trim();
  } catch {
    return new TextDecoder('iso-8859-1').decode(sliced).trim();
  }
}

async function parseId3v1(file: Blob): Promise<AudioMeta> {
  if (file.size < 128) return {};
  try {
    const tail = new Uint8Array(await file.slice(file.size - 128, file.size).arrayBuffer());
    if (tail.length !== 128 || tail[0] !== 0x54 || tail[1] !== 0x41 || tail[2] !== 0x47) {
      return {};
    }
    const title = decodeId3v1String(tail.subarray(3, 33));
    const artist = decodeId3v1String(tail.subarray(33, 63));
    const album = decodeId3v1String(tail.subarray(63, 93));
    const meta: AudioMeta = {};
    if (title) meta.title = title;
    if (artist && !isUnknownArtist(artist)) meta.artist = artist;
    if (album) meta.album = album;
    return meta;
  } catch {
    return {};
  }
}

export async function parseId3(file: Blob): Promise<AudioMeta> {
  const meta: AudioMeta = {};
  try {
    const header = new Uint8Array(await file.slice(0, 10).arrayBuffer());
    if (header.length >= 10 && header[0] === 0x49 && header[1] === 0x44 && header[2] === 0x33) {
      const major = header[3];
      const tagSize = (header[6] << 21) | (header[7] << 14) | (header[8] << 7) | header[9];
      const tag = new Uint8Array(await file.slice(10, 10 + tagSize).arrayBuffer());
      let pos = 0;

      if (major === 2) {
        while (pos + 6 <= tag.length) {
          const id = String.fromCharCode(tag[pos], tag[pos + 1], tag[pos + 2]);
          const fsize = (tag[pos + 3] << 16) | (tag[pos + 4] << 8) | tag[pos + 5];
          if (fsize <= 0 || pos + 6 + fsize > tag.length) break;
          if (id === 'TT2') meta.title = readTextFrame(tag, pos + 6, fsize);
          else if (id === 'TP1') meta.artist = readTextFrame(tag, pos + 6, fsize);
          else if (id === 'TAL') meta.album = readTextFrame(tag, pos + 6, fsize);
          else if (id === 'PIC' && !meta.artwork) {
            const art = readArtFrame(tag, pos + 6, fsize, true);
            if (art) meta.artwork = art;
          }
          pos += 6 + fsize;
        }
      } else {
        while (pos + 10 <= tag.length) {
          const id = String.fromCharCode(tag[pos], tag[pos + 1], tag[pos + 2], tag[pos + 3]);
          if (!/^[A-Z0-9]{4}$/.test(id)) break;
          let fsize =
            major === 4
              ? (tag[pos + 4] << 21) | (tag[pos + 5] << 14) | (tag[pos + 6] << 7) | tag[pos + 7]
              : (tag[pos + 4] << 24) | (tag[pos + 5] << 16) | (tag[pos + 6] << 8) | tag[pos + 7];
          const flags = (tag[pos + 8] << 8) | tag[pos + 9];
          let dataStart = pos + 10;
          if (major === 4 && flags & 0x01 && fsize >= 4) {
            dataStart += 4;
            fsize -= 4;
          }
          if (fsize <= 0 || dataStart + fsize > tag.length) break;
          if (id === 'TIT2') meta.title = readTextFrame(tag, dataStart, fsize);
          else if (id === 'TPE1') meta.artist = readTextFrame(tag, dataStart, fsize);
          else if (id === 'TALB') meta.album = readTextFrame(tag, dataStart, fsize);
          else if (id === 'APIC' && !meta.artwork) {
            const art = readArtFrame(tag, dataStart, fsize, false);
            if (art) meta.artwork = art;
          }
          pos = dataStart + fsize;
        }
      }
    }
  } catch {
    // ignore ID3v2 parse failure and try ID3v1 fallback below
  }

  // Fallback to ID3v1 at end of file if any text field is missing
  if (!meta.title || !meta.artist || !meta.album) {
    const v1 = await parseId3v1(file);
    if (!meta.title && v1.title) meta.title = v1.title;
    if (!meta.artist && v1.artist) meta.artist = v1.artist;
    if (!meta.album && v1.album) meta.album = v1.album;
  }

  if (meta.artist && isUnknownArtist(meta.artist)) {
    delete meta.artist;
  }
  return meta;
}

export function probeDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    const done = (value: number) => {
      URL.revokeObjectURL(url);
      resolve(value);
    };
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const d = audio.duration;
      done(Number.isFinite(d) ? d : 0);
    };
    audio.onerror = () => done(0);
    audio.src = url;
  });
}

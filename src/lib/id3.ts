export interface AudioMeta {
  title?: string;
  artist?: string;
  album?: string;
  artwork?: Blob;
}

function decodeText(data: Uint8Array, enc: number): string {
  try {
    if (enc === 1) return new TextDecoder('utf-16').decode(data).replace(/\0+$/, '');
    if (enc === 2) return new TextDecoder('utf-16be').decode(data).replace(/\0+$/, '');
    if (enc === 3) return new TextDecoder('utf-8').decode(data).replace(/\0+$/, '');
    return new TextDecoder('iso-8859-1').decode(data).replace(/\0+$/, '');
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
  const enc = frame[0];
  let p = 1;
  if (legacy) {
    p = 4;
  } else {
    while (p < frame.length && frame[p] !== 0) p++;
    p++;
  }
  p++; // picture type byte
  if (p >= frame.length) return undefined;
  const data = frame.subarray(p);
  const mime = legacy
    ? 'image/jpeg'
    : decodeText(frame.subarray(1, p - 1), 0) || 'image/jpeg';
  const type = mime.startsWith('image/') ? mime : 'image/jpeg';
  return new Blob([data], { type });
}

export async function parseId3(file: Blob): Promise<AudioMeta> {
  try {
    const header = new Uint8Array(await file.slice(0, 10).arrayBuffer());
    if (header.length < 10 || header[0] !== 0x49 || header[1] !== 0x44 || header[2] !== 0x33) {
      return {};
    }
    const major = header[3];
    const tagSize = (header[6] << 21) | (header[7] << 14) | (header[8] << 7) | header[9];
    const tag = new Uint8Array(await file.slice(10, 10 + tagSize).arrayBuffer());
    const meta: AudioMeta = {};
    let pos = 0;

    if (major === 2) {
      while (pos + 6 <= tag.length) {
        const id = String.fromCharCode(tag[pos], tag[pos + 1], tag[pos + 2]);
        const fsize = (tag[pos + 3] << 16) | (tag[pos + 4] << 8) | tag[pos + 5];
        if (fsize <= 0 || pos + 6 + fsize > tag.length) break;
        if (id === 'TT2') meta.title = readTextFrame(tag, pos + 6, fsize);
        else if (id === 'TP1') meta.artist = readTextFrame(tag, pos + 6, fsize);
        else if (id === 'TAL') meta.album = readTextFrame(tag, pos + 6, fsize);
        else if (id === 'PIC') {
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
        else if (id === 'APIC') {
          const art = readArtFrame(tag, dataStart, fsize, false);
          if (art) meta.artwork = art;
        }
        pos = dataStart + fsize;
      }
    }
    return meta;
  } catch {
    return {};
  }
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

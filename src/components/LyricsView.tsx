import { FileText, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  getActiveLyricIndex,
  parseLrc,
} from '../lib/lyrics';

interface LyricsViewProps {
  rawLyrics: string;
  currentTime: number;
  fullscreen?: boolean;
  onSeek: (time: number) => void;
  onOpenEditor: () => void;
}

export function LyricsView({
  rawLyrics,
  currentTime,
  fullscreen = false,
  onSeek,
  onOpenEditor,
}: LyricsViewProps) {
  const parsed = useMemo(() => parseLrc(rawLyrics), [rawLyrics]);
  const activeIndex = useMemo(
    () => (parsed.isSynced ? getActiveLyricIndex(parsed.lines, currentTime) : -1),
    [parsed.isSynced, parsed.lines, currentTime]
  );

  const lineRefs = useRef<Array<HTMLButtonElement | HTMLParagraphElement | null>>([]);
  const userScrollingRef = useRef(false);
  const scrollTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (scrollTimeoutRef.current != null) window.clearTimeout(scrollTimeoutRef.current);
    };
  }, []);

  useEffect(() => {
    if (!parsed.isSynced || activeIndex < 0 || userScrollingRef.current) return;
    const el = lineRefs.current[activeIndex];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeIndex, parsed.isSynced]);

  const handleUserScroll = () => {
    userScrollingRef.current = true;
    if (scrollTimeoutRef.current != null) window.clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = window.setTimeout(() => {
      userScrollingRef.current = false;
      scrollTimeoutRef.current = null;
    }, 3000);
  };

  if (parsed.lines.length === 0) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center gap-3 px-6 text-center">
        <div
          className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/10 text-white/80 backdrop-blur-sm"
        >
          <FileText size={26} />
        </div>
        <p className="sp-fs-sm max-w-[240px] font-semibold text-white/85">
          Bu parça için henüz söz eklenmedi.
        </p>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenEditor();
          }}
          className="glass-3d-btn glass-3d-btn-active flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold"
        >
          <Plus size={14} strokeWidth={2.8} />
          <span>Söz / .LRC Ekle</span>
        </button>
      </div>
    );
  }

  return (
    <div
      className="relative flex h-full w-full flex-col"
      onClick={(e) => e.stopPropagation()}
    >
      <div
        onWheel={handleUserScroll}
        onTouchMove={handleUserScroll}
        onScroll={handleUserScroll}
        className={`sp-lyrics-scroll flex-1 overflow-y-auto px-5 text-center ${
          fullscreen ? 'py-[36vh] px-6 sm:px-10' : 'py-[24%]'
        }`}
      >
        <div className="mx-auto flex max-w-xl flex-col gap-4">
          {parsed.lines.map((line, i) => {
            const isActive = parsed.isSynced && i === activeIndex;
            const isPast = parsed.isSynced && activeIndex >= 0 && i < activeIndex;
            const textSizeClass = fullscreen ? 'sp-fs-lyric-fs' : 'sp-fs-lyric';

            if (line.time !== null) {
              const targetTime = line.time;
              return (
                <button
                  key={`${i}_${targetTime}`}
                  ref={(el) => {
                    lineRefs.current[i] = el;
                  }}
                  type="button"
                  onClick={() => {
                    userScrollingRef.current = false;
                    onSeek(targetTime);
                  }}
                  className={`mx-auto block w-full origin-center px-2 py-1 text-center font-extrabold leading-snug transition-all duration-300 ${textSizeClass} ${
                    isActive
                      ? 'sp-lyric-line-active scale-[1.06] opacity-100'
                      : isPast
                        ? 'scale-[0.97] text-white/40 hover:text-white/75'
                        : 'scale-[0.97] text-white/50 hover:text-white/80'
                  }`}
                >
                  {line.text}
                </button>
              );
            }

            return (
              <p
                key={`p_${i}`}
                ref={(el) => {
                  lineRefs.current[i] = el;
                }}
                className={`mx-auto px-2 py-0.5 font-bold leading-relaxed text-white/90 ${textSizeClass}`}
              >
                {line.text}
              </p>
            );
          })}
        </div>
      </div>

      {/* Subtle corner edit button */}
      <button
        type="button"
        onClick={onOpenEditor}
        aria-label="Sözleri düzenle"
        title="Söz / .LRC Düzenle"
        className="glass-3d-btn absolute right-2.5 top-2.5 z-10 flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-bold"
      >
        <FileText size={12} />
        <span>Düzenle</span>
      </button>
    </div>
  );
}

interface LyricsEditorModalProps {
  open: boolean;
  trackTitle: string;
  initialLyrics: string;
  onSave: (raw: string) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function LyricsEditorModal({
  open,
  trackTitle,
  initialLyrics,
  onSave,
  onDelete,
  onClose,
}: LyricsEditorModalProps) {
  const [draft, setDraft] = useState(initialLyrics);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) setDraft(initialLyrics);
  }, [open, initialLyrics]);

  if (!open) return null;

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setDraft(text);
    } catch {
      // ignore read errors
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Şarkı sözleri ve LRC düzenleyici"
      onClick={onClose}
    >
      <div
        className="glass-3d-card flex max-h-[86dvh] w-full max-w-md flex-col rounded-3xl p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="min-w-0 flex-1">
            <h3
              className="sp-fs-base truncate font-extrabold"
              style={{ color: 'var(--sp-surface-text)' }}
            >
              Söz / .LRC Ekle
            </h3>
            <p
              className="sp-fs-xs truncate"
              style={{ color: 'var(--sp-surface-muted)' }}
            >
              {trackTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
            aria-label="Kapat"
          >
            <X size={17} />
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept=".lrc,.txt,text/plain"
          className="hidden"
          onChange={(e) => void handleImportFile(e)}
        />

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="glass-3d-btn mb-2.5 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl px-3 text-xs font-extrabold"
        >
          <Upload size={15} />
          <span>Cihazdan .LRC / .TXT Dosyası Seç</span>
        </button>

        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={'[00:12.50] Zaman etiketli .LRC satırları...\nveya düz şarkı sözlerini buraya yapıştır'}
          className="glass-3d-inset min-h-[190px] w-full flex-1 resize-none rounded-2xl p-3 font-mono text-xs leading-relaxed outline-none focus:ring-2 focus:ring-[var(--sp-active)]"
          style={{ color: '#f4f8ff' }}
        />

        <div className="mt-3 flex items-center gap-2">
          {initialLyrics.trim() && (
            <button
              type="button"
              onClick={() => {
                onDelete();
                onClose();
              }}
              className="glass-3d-btn flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl"
              aria-label="Sözleri sil"
              title="Sözleri sil"
            >
              <Trash2 size={17} />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="glass-3d-btn flex min-h-[44px] flex-1 items-center justify-center rounded-2xl px-3 text-xs font-bold"
          >
            Vazgeç
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="glass-3d-btn glass-3d-btn-active flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-2xl px-3 text-xs font-extrabold"
          >
            <Save size={15} />
            <span>Kaydet</span>
          </button>
        </div>
      </div>
    </div>
  );
}

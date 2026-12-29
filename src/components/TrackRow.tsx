import { Heart, MoreVertical, Play, Trash2, ListPlus } from 'lucide-react';
import { useState } from 'react';
import type { Track } from '../lib/db';
import { formatTime } from '../lib/format';

interface Props {
  track: Track;
  artworkUrl?: string;
  active: boolean;
  playing: boolean;
  onPlay: () => void;
  onToggleFavorite: () => void;
  onAddToPlaylist: () => void;
  onDelete: () => void;
  subtitle?: string;
}

export default function TrackRow({
  track,
  artworkUrl,
  active,
  playing,
  onPlay,
  onToggleFavorite,
  onAddToPlaylist,
  onDelete,
  subtitle,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div
      className="relative flex items-center gap-3 px-4 py-2.5 transition-colors"
      style={{
        backgroundColor: active ? 'var(--theme-hover-strong)' : undefined,
      }}
    >
      <button
        onClick={onPlay}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
        aria-label={`${track.title} çal`}
      >
        <div
          className="tactile-card relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-lg border"
          style={{
            backgroundColor: 'var(--theme-surface-elevated)',
            borderColor: 'var(--theme-border)',
          }}
        >
          {artworkUrl ? (
            <img src={artworkUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <div
              className="flex h-full w-full items-center justify-center"
              style={{ color: 'var(--theme-inactive)' }}
            >
              <Play size={16} />
            </div>
          )}
          {active && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60">
              {playing ? (
                <div className="flex items-end gap-0.5">
                  <span
                    className="eq-bar h-2 w-0.5 animate-eq1"
                    style={{ backgroundColor: 'var(--theme-active-bright)' }}
                  />
                  <span
                    className="eq-bar h-3 w-0.5 animate-eq2"
                    style={{ backgroundColor: 'var(--theme-active-bright)' }}
                  />
                  <span
                    className="eq-bar h-1.5 w-0.5 animate-eq3"
                    style={{ backgroundColor: 'var(--theme-active-bright)' }}
                  />
                </div>
              ) : (
                <Play size={14} className="text-white" />
              )}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p
            className="truncate text-sm font-medium"
            style={{
              color: active ? 'var(--theme-active-bright)' : 'var(--theme-text)',
            }}
          >
            {track.title}
          </p>
          <p className="truncate text-xs" style={{ color: 'var(--theme-text-muted)' }}>
            {subtitle ?? [track.artist || 'Bilinmeyen Sanatçı', track.album].filter(Boolean).join(' • ')}
            {subtitle ? '' : ` • ${formatTime(track.duration)}`}
          </p>
        </div>
      </button>

      <button
        onClick={onToggleFavorite}
        className="flex-shrink-0 p-2"
        aria-label="Favorilere ekle"
      >
        <Heart
          size={18}
          className={track.favorite ? 'fill-rose-500 text-rose-500' : ''}
          style={track.favorite ? undefined : { color: 'var(--theme-inactive)' }}
        />
      </button>

      <button
        onClick={() => setMenuOpen((v) => !v)}
        className="flex-shrink-0 p-2"
        style={{ color: 'var(--theme-inactive)' }}
        aria-label="Seçenekler"
      >
        <MoreVertical size={18} />
      </button>

      {menuOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
          <div
            className="tactile-card absolute right-3 top-10 z-40 w-52 overflow-hidden rounded-xl border shadow-2xl"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-border)',
            }}
          >
            <button
              onClick={() => {
                setMenuOpen(false);
                onAddToPlaylist();
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm active:opacity-80"
              style={{ color: 'var(--theme-text)' }}
            >
              <ListPlus size={18} /> Oynatma listesine ekle
            </button>
            <button
              onClick={() => {
                setMenuOpen(false);
                onDelete();
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm text-rose-400 active:opacity-80"
            >
              <Trash2 size={18} /> Şarkıyı sil
            </button>
          </div>
        </>
      )}
    </div>
  );
}

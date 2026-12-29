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
      className="glass-3d-card relative my-1.5 flex items-center gap-2.5 rounded-2xl px-2.5 py-2 transition-all"
      style={
        active
          ? {
              borderColor: 'var(--theme-active)',
              boxShadow:
                '0 6px 14px rgba(0,0,0,0.65), 0 0 14px var(--theme-active-glow), inset 0 1.5px 1px rgba(255,255,255,0.48)',
            }
          : undefined
      }
    >
      <button
        onClick={onPlay}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
        aria-label={`${track.title} çal`}
      >
        <div
          className="glass-3d-icon-box relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-xl"
          style={{ backgroundColor: 'var(--theme-surface-elevated)' }}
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
            className="truncate text-sm font-bold"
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
        className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
        aria-label="Favorilere ekle"
      >
        <Heart
          size={16}
          className={track.favorite ? 'fill-rose-500 text-rose-500' : ''}
          style={track.favorite ? undefined : { color: 'var(--theme-inactive)' }}
        />
      </button>

      <button
        onClick={() => setMenuOpen((v) => !v)}
        className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
        style={{ color: 'var(--theme-inactive)' }}
        aria-label="Seçenekler"
      >
        <MoreVertical size={16} />
      </button>

      {menuOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
          <div className="glass-3d-card absolute right-2 top-12 z-40 w-52 overflow-hidden rounded-2xl p-1.5">
            <button
              onClick={() => {
                setMenuOpen(false);
                onAddToPlaylist();
              }}
              className="glass-3d-btn mb-1 flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-white"
            >
              <ListPlus size={17} /> Oynatma listesine ekle
            </button>
            <button
              onClick={() => {
                setMenuOpen(false);
                onDelete();
              }}
              className="glass-3d-btn glass-3d-btn-danger flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold"
            >
              <Trash2 size={17} /> Şarkıyı sil
            </button>
          </div>
        </>
      )}
    </div>
  );
}

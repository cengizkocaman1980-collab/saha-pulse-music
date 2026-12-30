import { Heart, MoreVertical, Play } from 'lucide-react';
import type { Track } from '../lib/db';
import { formatTime } from '../lib/format';

interface Props {
  track: Track;
  artworkUrl?: string;
  active: boolean;
  playing: boolean;
  onPlay: () => void;
  onToggleFavorite: () => void;
  onOpenMenu: () => void;
  subtitle?: string;
}

export default function TrackRow({
  track,
  artworkUrl,
  active,
  playing,
  onPlay,
  onToggleFavorite,
  onOpenMenu,
  subtitle,
}: Props) {
  return (
    <div
      className={`glass-3d-card sp-track-card relative my-1.5 flex items-center gap-2.5 rounded-2xl px-2.5 py-2 transition-all ${
        active ? 'sp-track-card-active' : ''
      }`}
    >
      <button
        onClick={onPlay}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
        aria-label={`${track.title} çal`}
      >
        <div
          className={`glass-3d-btn relative flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-full ${
            active ? 'glass-3d-btn-active' : ''
          }`}
        >
          {artworkUrl ? (
            <img
              src={artworkUrl}
              alt=""
              className="h-full w-full rounded-full object-cover"
            />
          ) : (
            <Play size={16} className="translate-x-[1px] fill-current" />
          )}
          {active && (
            <div
              className={`sp-btn-overlay flex items-center justify-center rounded-full ${
                artworkUrl ? 'bg-black/48' : 'bg-black/22'
              }`}
            >
              {playing ? (
                <div className="flex items-end gap-0.5">
                  <span
                    className="eq-bar h-2 w-0.5 animate-eq1"
                    style={{
                      backgroundColor: artworkUrl
                        ? 'var(--sp-active-bright)'
                        : 'var(--sp-active-contrast)',
                    }}
                  />
                  <span
                    className="eq-bar h-3 w-0.5 animate-eq2"
                    style={{
                      backgroundColor: artworkUrl
                        ? 'var(--sp-active-bright)'
                        : 'var(--sp-active-contrast)',
                    }}
                  />
                  <span
                    className="eq-bar h-1.5 w-0.5 animate-eq3"
                    style={{
                      backgroundColor: artworkUrl
                        ? 'var(--sp-active-bright)'
                        : 'var(--sp-active-contrast)',
                    }}
                  />
                </div>
              ) : (
                <Play
                  size={15}
                  className="translate-x-[1px] fill-current"
                  style={{
                    color: artworkUrl
                      ? 'var(--sp-active-bright)'
                      : 'var(--sp-active-contrast)',
                  }}
                />
              )}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p
            className="text-sm font-bold leading-snug line-clamp-1"
            style={{
              color: active ? 'var(--sp-active)' : 'var(--sp-surface-text)',
            }}
          >
            {track.title}
          </p>
          <p
            className="text-xs leading-tight line-clamp-1"
            style={{ color: 'var(--sp-surface-muted)' }}
          >
            {subtitle ??
              [track.artist || 'Bilinmeyen Sanatçı', track.album]
                .filter(Boolean)
                .join(' • ')}
            {subtitle ? '' : ` • ${formatTime(track.duration)}`}
          </p>
        </div>
      </button>

      <button
        onClick={onToggleFavorite}
        className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full"
        aria-label={track.favorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}
      >
        <Heart
          size={16}
          className={track.favorite ? 'fill-rose-500 text-rose-500' : ''}
        />
      </button>

      <button
        type="button"
        onClick={onOpenMenu}
        className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full"
        aria-label="Seçenekler"
      >
        <MoreVertical size={16} />
      </button>
    </div>
  );
}

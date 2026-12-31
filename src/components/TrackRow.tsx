import { Heart, MoreVertical, Pause, Play } from 'lucide-react';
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
          className={`glass-3d-btn relative flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl ${
            active ? 'glass-3d-btn-active' : ''
          }`}
        >
          {artworkUrl ? (
            <img
              src={artworkUrl}
              alt=""
              className="h-full w-full rounded-xl object-cover"
            />
          ) : active && playing ? (
            <Pause size={16} className="fill-current" />
          ) : (
            <Play size={16} className="translate-x-[1px] fill-current" />
          )}
        </div>
        <div className="min-w-0 flex-1 overflow-hidden">
          <p
            className="sp-fs-sm truncate font-bold leading-snug"
            style={{
              color: active ? 'var(--sp-active-card-text)' : 'var(--sp-surface-text)',
            }}
          >
            {track.title}
          </p>
          <p
            className="sp-fs-xs truncate leading-tight"
            style={{
              color: active ? 'var(--sp-active-card-muted)' : 'var(--sp-surface-muted)',
            }}
          >
            {subtitle ??
              [track.artist, track.album, formatTime(track.duration)]
                .filter(Boolean)
                .join(' • ')}
          </p>
        </div>
      </button>

      <button
        onClick={onToggleFavorite}
        className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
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
        className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
        aria-label="Seçenekler"
      >
        <MoreVertical size={16} />
      </button>
    </div>
  );
}

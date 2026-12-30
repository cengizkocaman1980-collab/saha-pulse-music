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
      className="glass-3d-card relative my-1.5 flex items-center gap-2.5 rounded-2xl px-2.5 py-2 transition-all"
      style={
        active
          ? {
              borderColor: 'var(--sp-active)',
              boxShadow:
                '0 6px 14px rgba(0,0,0,0.45), 0 0 12px var(--sp-active-glow), inset 0 1.5px 1px rgba(255,255,255,0.42)',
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
          style={
            active
              ? {
                  background:
                    'linear-gradient(180deg, var(--sp-active-bright) 0%, var(--sp-active) 52%, var(--sp-active-dark) 100%)',
                  color: 'var(--sp-active-contrast)',
                  borderColor: 'var(--sp-active-border)',
                  boxShadow:
                    '0 4px 10px rgba(0,0,0,0.46), 0 0 10px var(--sp-active-glow), inset 0 1px 1px rgba(255,255,255,0.55)',
                }
              : {
                  background:
                    'linear-gradient(180deg, var(--sp-passive-top) 0%, var(--sp-passive) 52%, var(--sp-passive-bottom) 100%)',
                  color: 'var(--sp-passive-contrast)',
                  borderColor: 'var(--sp-passive-border)',
                }
          }
        >
          {artworkUrl ? (
            <img src={artworkUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Play size={16} />
            </div>
          )}
          {active && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/52">
              {playing ? (
                <div className="flex items-end gap-0.5">
                  <span
                    className="eq-bar h-2 w-0.5 animate-eq1"
                    style={{ backgroundColor: 'var(--sp-active-bright)' }}
                  />
                  <span
                    className="eq-bar h-3 w-0.5 animate-eq2"
                    style={{ backgroundColor: 'var(--sp-active-bright)' }}
                  />
                  <span
                    className="eq-bar h-1.5 w-0.5 animate-eq3"
                    style={{ backgroundColor: 'var(--sp-active-bright)' }}
                  />
                </div>
              ) : (
                <Play size={14} style={{ color: 'var(--sp-active-bright)' }} />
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

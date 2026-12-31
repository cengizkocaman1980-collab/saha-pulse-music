import { Heart, MoreVertical, Play } from 'lucide-react';
import { useCamTestLevel, useIsCamDimension } from '../lib/camTest';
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
  const titleLower = track.title?.toLowerCase() ?? '';
  const titleTr = track.title?.toLocaleLowerCase('tr-TR') ?? '';
  const isDeliEtBeniTest =
    titleLower.includes('deli et beni') || titleTr.includes('deli et beni');
  const isCamMode = useIsCamDimension(isDeliEtBeniTest);
  const [camTestLevel] = useCamTestLevel();
  const camTestClass =
    isDeliEtBeniTest && isCamMode ? `sp-cam-test-v${camTestLevel}` : '';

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
          } ${camTestClass}`}
        >
          {artworkUrl ? (
            <img
              src={artworkUrl}
              alt=""
              className={`h-full w-full rounded-xl object-cover ${
                camTestClass ? 'relative z-[0]' : ''
              }`}
            />
          ) : (
            <Play
              size={16}
              className={`translate-x-[1px] fill-current ${
                camTestClass ? 'relative z-[3]' : ''
              }`}
            />
          )}
          {active && (
            <div
              className={`sp-btn-overlay flex items-center justify-center rounded-xl ${
                artworkUrl ? 'bg-black/48' : 'bg-black/22'
              } ${camTestClass ? 'z-[3]' : ''}`}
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

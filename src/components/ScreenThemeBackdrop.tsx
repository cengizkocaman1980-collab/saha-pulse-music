import type { ScreenThemeSelection, UploadedScreenThemeMeta } from '../lib/screenThemes';

interface Props {
  selection: ScreenThemeSelection;
  mediaUrl?: string | null;
  mediaMeta?: UploadedScreenThemeMeta | null;
  artworkUrl?: string;
  isPlaying?: boolean;
  /** When true and selection is 'tube', cover art fills the stage edge-to-edge */
  showArtworkWhenTube?: boolean;
  className?: string;
}

export default function ScreenThemeBackdrop({
  selection,
  mediaUrl,
  mediaMeta,
  artworkUrl,
  isPlaying = false,
  showArtworkWhenTube = false,
  className = '',
}: Props) {
  // 1) Custom uploaded/downloaded image or video theme
  if (selection.kind === 'custom' && mediaUrl) {
    if (mediaMeta?.mediaType === 'video') {
      return (
        <div className={`relative overflow-hidden ${className}`}>
          <video
            src={mediaUrl}
            autoPlay
            loop
            muted
            playsInline
            className="h-full w-full object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/38 via-transparent to-black/16"
          />
        </div>
      );
    }
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <img src={mediaUrl} alt="" className="h-full w-full object-cover" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/34 via-transparent to-black/14"
        />
      </div>
    );
  }

  // 2) Built-in offline animated CSS visual themes
  if (selection.kind === 'preset') {
    if (selection.id === 'golden-vinyl') {
      return (
        <div className={`sp-theme-golden-vinyl relative overflow-hidden ${className}`}>
          <div
            aria-hidden="true"
            className={`sp-vinyl-disc pointer-events-none ${isPlaying ? 'sp-vinyl-spin' : ''}`}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_18%,rgba(253,224,71,0.3),transparent_56%)]"
          />
        </div>
      );
    }

    if (selection.id === 'neon-wave') {
      return (
        <div className={`sp-theme-neon-wave relative overflow-hidden ${className}`}>
          <div aria-hidden="true" className="sp-neon-orb sp-neon-orb-a pointer-events-none" />
          <div aria-hidden="true" className="sp-neon-orb sp-neon-orb-b pointer-events-none" />
        </div>
      );
    }

    if (selection.id === 'ice-glass') {
      return (
        <div className={`sp-theme-ice-glass relative overflow-hidden ${className}`}>
          <div aria-hidden="true" className="sp-ice-sheen pointer-events-none" />
        </div>
      );
    }

    if (selection.id === 'night-studio') {
      return (
        <div className={`sp-theme-night-studio relative overflow-hidden ${className}`}>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 flex h-[44%] items-end justify-center gap-1.5 px-6 pb-4 opacity-50"
          >
            {[0.4, 0.78, 0.56, 0.92, 0.65, 0.85, 0.48, 0.72, 0.6, 0.88, 0.44].map((h, i) => (
              <span
                key={i}
                className={isPlaying ? 'animate-eq2' : ''}
                style={{
                  width: '8%',
                  maxWidth: '14px',
                  height: `${Math.round(h * 100)}%`,
                  borderRadius: '999px',
                  background:
                    'linear-gradient(180deg, #38bdf8 0%, #6366f1 55%, rgba(15,23,42,0.2) 100%)',
                  animationDelay: `${(i * 0.11).toFixed(2)}s`,
                  animationDuration: `${0.75 + (i % 4) * 0.16}s`,
                }}
              />
            ))}
          </div>
        </div>
      );
    }

    if (selection.id === 'burgundy-velvet') {
      return (
        <div className={`sp-theme-burgundy-velvet relative overflow-hidden ${className}`}>
          <div aria-hidden="true" className="sp-velvet-glow pointer-events-none" />
        </div>
      );
    }
  }

  // 3) Default 'tube' mode: live --sp-music-bg color tube (or edge-to-edge album artwork if available)
  return (
    <div
      className={`relative overflow-hidden ${className}`}
      style={{
        background:
          'linear-gradient(180deg, var(--sp-music-bg-top) 0%, var(--sp-music-bg) 52%, var(--sp-music-bg-bottom) 100%)',
      }}
    >
      {showArtworkWhenTube && artworkUrl && (
        <img src={artworkUrl} alt="" className="h-full w-full object-cover" />
      )}
    </div>
  );
}

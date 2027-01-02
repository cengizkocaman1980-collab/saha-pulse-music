import { useEffect, useRef, useState } from 'react';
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
  const videoRef = useRef<HTMLVideoElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const freezeCanvasRef = useRef<HTMLCanvasElement>(null);
  const [imgFrozen, setImgFrozen] = useState(false);

  const isCustomVideo =
    selection.kind === 'custom' && Boolean(mediaUrl) && mediaMeta?.mediaType === 'video';
  const isCustomImage =
    selection.kind === 'custom' && Boolean(mediaUrl) && mediaMeta?.mediaType !== 'video';

  // Pause / resume <video> playback strictly in sync with music playback
  useEffect(() => {
    const vid = videoRef.current;
    if (!isCustomVideo || !vid) return;
    if (isPlaying) {
      void vid.play().catch(() => {
        // Autoplay restriction fallback
      });
    } else {
      vid.pause();
    }
  }, [isCustomVideo, isPlaying, mediaUrl]);

  // Freeze animated GIF on pause by capturing the current frame onto an opaque canvas
  const captureFrozenFrame = () => {
    const img = imgRef.current;
    const canvas = freezeCanvasRef.current;
    if (!img || !canvas || !img.complete || img.naturalWidth <= 0) return;
    try {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      setImgFrozen(true);
    } catch {
      // Cross-origin tainted image fallback
      setImgFrozen(false);
    }
  };

  useEffect(() => {
    if (!isCustomImage) {
      setImgFrozen(false);
      return;
    }
    if (isPlaying) {
      setImgFrozen(false);
      return;
    }
    captureFrozenFrame();
  }, [isCustomImage, isPlaying, mediaUrl]);

  // 1) Custom uploaded/downloaded image, GIF, or video
  if (isCustomVideo && mediaUrl) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <video
          ref={videoRef}
          src={mediaUrl}
          loop
          muted
          playsInline
          onLoadedData={() => {
            const vid = videoRef.current;
            if (!vid) return;
            if (isPlaying) {
              void vid.play().catch(() => {});
            } else {
              vid.pause();
            }
          }}
          className="h-full w-full object-cover"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/38 via-transparent to-black/16"
        />
      </div>
    );
  }

  if (isCustomImage && mediaUrl) {
    return (
      <div className={`relative overflow-hidden ${className}`}>
        <img
          ref={imgRef}
          src={mediaUrl}
          alt=""
          onLoad={() => {
            if (!isPlaying) captureFrozenFrame();
          }}
          className="h-full w-full object-cover"
        />
        <canvas
          ref={freezeCanvasRef}
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 h-full w-full object-cover ${
            !isPlaying && imgFrozen ? 'opacity-100' : 'opacity-0'
          }`}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/34 via-transparent to-black/14"
        />
      </div>
    );
  }

  // 2) Only remaining built-in screen template: Buz Cam Işığı (pauses sheen when paused)
  if (selection.kind === 'preset' && selection.id === 'ice-glass') {
    return (
      <div className={`sp-theme-ice-glass relative overflow-hidden ${className}`}>
        <div
          aria-hidden="true"
          className="sp-ice-sheen pointer-events-none"
          style={{ animationPlayState: isPlaying ? 'running' : 'paused' }}
        />
      </div>
    );
  }

  // 3) Default blank/empty stage when no track visual is assigned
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

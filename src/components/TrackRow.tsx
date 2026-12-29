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
      className={`relative flex items-center gap-3 px-4 py-2.5 transition-colors ${
        active ? 'bg-white/10' : 'active:bg-white/5'
      }`}
    >
      <button
        onClick={onPlay}
        className="flex min-w-0 flex-1 items-center gap-3 text-left"
        aria-label={`${track.title} çal`}
      >
        <div className="relative h-11 w-11 flex-shrink-0 overflow-hidden rounded-lg bg-neutral-800">
          {artworkUrl ? (
            <img src={artworkUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-neutral-600">
              <Play size={16} />
            </div>
          )}
          {active && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60">
              {playing ? (
                <div className="flex items-end gap-0.5">
                  <span className="eq-bar h-2 w-0.5 animate-eq1 bg-emerald-400" />
                  <span className="eq-bar h-3 w-0.5 animate-eq2 bg-emerald-400" />
                  <span className="eq-bar h-1.5 w-0.5 animate-eq3 bg-emerald-400" />
                </div>
              ) : (
                <Play size={14} className="text-white" />
              )}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p
            className={`truncate text-sm font-medium ${
              active ? 'text-emerald-400' : 'text-white'
            }`}
          >
            {track.title}
          </p>
          <p className="truncate text-xs text-neutral-400">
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
          className={track.favorite ? 'fill-rose-500 text-rose-500' : 'text-neutral-500'}
        />
      </button>

      <button
        onClick={() => setMenuOpen((v) => !v)}
        className="flex-shrink-0 p-2 text-neutral-500"
        aria-label="Seçenekler"
      >
        <MoreVertical size={18} />
      </button>

      {menuOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)} />
          <div className="absolute right-3 top-10 z-40 w-52 overflow-hidden rounded-xl border border-white/10 bg-neutral-900 shadow-2xl">
            <button
              onClick={() => {
                setMenuOpen(false);
                onAddToPlaylist();
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm text-neutral-200 active:bg-white/10"
            >
              <ListPlus size={18} /> Oynatma listesine ekle
            </button>
            <button
              onClick={() => {
                setMenuOpen(false);
                onDelete();
              }}
              className="flex w-full items-center gap-3 px-4 py-3 text-sm text-rose-400 active:bg-white/10"
            >
              <Trash2 size={18} /> Şarkıyı sil
            </button>
          </div>
        </>
      )}
    </div>
  );
}

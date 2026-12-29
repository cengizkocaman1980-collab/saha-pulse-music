import { Music, Plus, Settings, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { Playlist } from '../lib/db';
import type { Track } from '../lib/db';

interface Props {
  playlists: Playlist[];
  tracks: Track[];
  onCreate: (name: string) => void;
  onDelete: (id: string) => void;
  onOpen: (pl: Playlist) => void;
  currentPlaylistId: string | null;
  onOpenSettings?: () => void;
}

export default function PlaylistsScreen({
  playlists,
  tracks,
  onCreate,
  onDelete,
  onOpen,
  currentPlaylistId,
  onOpenSettings,
}: Props) {
  const [showInput, setShowInput] = useState(false);
  const [name, setName] = useState('');

  const create = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onCreate(trimmed);
    setName('');
    setShowInput(false);
  };

  return (
    <div className="flex-1 overflow-y-auto pb-40">
      <header
        className="tactile-topbar flex items-center justify-between border-b px-4 pb-3 pt-4"
        style={{
          backgroundColor: 'var(--theme-topbar)',
          borderColor: 'var(--theme-border)',
        }}
      >
        <h1
          className="text-2xl font-bold"
          style={{ color: 'var(--theme-topbar-text)' }}
        >
          Oynatma Listeleri
        </h1>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowInput((v) => !v)}
            className="tactile-btn flex h-10 w-10 items-center justify-center rounded-full active:scale-95"
            style={{
              backgroundColor: 'var(--theme-active)',
              color: 'var(--theme-active-contrast)',
            }}
            aria-label="Yeni liste"
          >
            {showInput ? <X size={20} /> : <Plus size={20} />}
          </button>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="tactile-btn flex h-10 w-10 items-center justify-center rounded-full border active:scale-95"
              style={{
                backgroundColor: 'var(--theme-surface)',
                borderColor: 'var(--theme-border)',
                color: 'var(--theme-topbar-text)',
              }}
              aria-label="Ayarlar"
              title="Ayarlar"
            >
              <Settings size={19} />
            </button>
          )}
        </div>
      </header>

      {showInput && (
        <div className="mx-4 mt-3 mb-2 flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && create()}
            placeholder="Liste adı"
            className="tactile-inset flex-1 rounded-lg border px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-[var(--theme-active)]"
            style={{
              backgroundColor: 'var(--theme-surface)',
              borderColor: 'var(--theme-border)',
              color: 'var(--theme-text)',
            }}
            autoFocus
          />
          <button
            onClick={create}
            className="tactile-btn rounded-lg px-4 text-sm font-medium active:scale-95"
            style={{
              backgroundColor: 'var(--theme-active)',
              color: 'var(--theme-active-contrast)',
            }}
          >
            Ekle
          </button>
        </div>
      )}

      {playlists.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <Music size={40} style={{ color: 'var(--theme-inactive)' }} />
          <p className="text-sm" style={{ color: 'var(--theme-text-muted)' }}>
            Henüz oynatma listesi yok
          </p>
        </div>
      ) : (
        <div className="mt-2">
          {playlists.map((pl) => (
            <div key={pl.id} className="flex items-center gap-3 px-4 py-3">
              <button
                onClick={() => onOpen(pl)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <div
                  className="tactile-card flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg border"
                  style={{
                    backgroundColor: 'var(--theme-active-soft)',
                    borderColor: 'var(--theme-border)',
                    color: 'var(--theme-active-bright)',
                  }}
                >
                  <Music size={20} />
                </div>
                <div className="min-w-0">
                  <p
                    className="truncate text-sm font-medium"
                    style={{
                      color:
                        currentPlaylistId === pl.id
                          ? 'var(--theme-active-bright)'
                          : 'var(--theme-text)',
                    }}
                  >
                    {pl.name}
                  </p>
                  <p className="text-xs" style={{ color: 'var(--theme-text-muted)' }}>
                    {pl.trackIds.length} şarkı •{' '}
                    {tracks.filter((t) => pl.trackIds.includes(t.id)).length} yüklü
                  </p>
                </div>
              </button>
              <button
                onClick={() => onDelete(pl.id)}
                className="p-2"
                style={{ color: 'var(--theme-inactive)' }}
                aria-label="Listeyi sil"
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { Music, Plus, Settings, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { Playlist } from '../lib/db';
import type { Track } from '../lib/db';
import SahaPulseLogo from './SahaPulseLogo';

interface Props {
  playlists: Playlist[];
  tracks: Track[];
  onCreate: (name: string) => void;
  onDelete: (id: string) => void;
  onOpen: (pl: Playlist) => void;
  currentPlaylistId: string | null;
  onOpenSettings?: () => void;
  onCycleTheme?: () => void;
  themeLocked?: boolean;
}

export default function PlaylistsScreen({
  playlists,
  tracks,
  onCreate,
  onDelete,
  onOpen,
  currentPlaylistId,
  onOpenSettings,
  onCycleTheme,
  themeLocked = false,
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
    <div className="flex-1 overflow-y-auto pb-44">
      <header className="glass-3d-topbar flex items-center justify-between gap-2 px-3.5 pb-3 pt-3.5 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <SahaPulseLogo
            onClick={onCycleTheme}
            ariaLabel={themeLocked ? 'Tema Kilidi açık' : 'Hazır tema değiştir'}
            title={themeLocked ? 'Tema Kilidi açık' : 'Dokunarak temayı değiştir'}
          />
          <h1
            className="truncate text-[17px] font-extrabold tracking-tight"
            style={{ color: 'var(--theme-topbar-text)' }}
          >
            Listeler
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowInput((v) => !v)}
            className="glass-3d-btn glass-3d-btn-active flex h-[42px] w-[42px] items-center justify-center rounded-full"
            aria-label="Yeni liste"
          >
            {showInput ? <X size={19} /> : <Plus size={19} />}
          </button>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="glass-3d-btn flex h-[42px] w-[42px] items-center justify-center rounded-full"
              style={{ color: 'var(--theme-topbar-text)' }}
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
            className="glass-3d-inset flex-1 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-1 focus:ring-[var(--theme-active)]"
            style={{ color: 'var(--theme-text)' }}
            autoFocus
          />
          <button
            onClick={create}
            className="glass-3d-btn glass-3d-btn-active rounded-xl px-4 text-sm font-extrabold"
          >
            Ekle
          </button>
        </div>
      )}

      {playlists.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <div className="glass-3d-card flex h-20 w-20 items-center justify-center rounded-3xl">
            <Music size={34} style={{ color: 'var(--theme-inactive)' }} />
          </div>
          <p className="text-sm font-medium" style={{ color: 'var(--theme-text-muted)' }}>
            Henüz oynatma listesi yok
          </p>
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-2 px-3">
          {playlists.map((pl) => (
            <div
              key={pl.id}
              className="glass-3d-card flex items-center gap-3 rounded-2xl px-3 py-2.5"
            >
              <button
                onClick={() => onOpen(pl)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <div
                  className="glass-3d-icon-box flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl"
                  style={{
                    background:
                      'linear-gradient(180deg, var(--theme-active-bright) 0%, var(--theme-active) 55%, var(--theme-active-dark) 100%)',
                    color: 'var(--theme-active-contrast)',
                  }}
                >
                  <Music size={20} />
                </div>
                <div className="min-w-0">
                  <p
                    className="truncate text-sm font-bold"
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
                className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
                style={{ color: 'var(--theme-inactive)' }}
                aria-label="Listeyi sil"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

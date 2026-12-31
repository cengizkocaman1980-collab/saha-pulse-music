import { Music, Plus, Trash2, X } from 'lucide-react';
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
  onGoHome?: () => void;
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
  onGoHome,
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
    <div className="flex flex-1 flex-col overflow-hidden">
      <header className="glass-3d-topbar flex items-center justify-between gap-2 px-2.5 pb-2.5 pt-2.5 sm:px-3.5">
        <div className="flex min-w-0 items-center gap-2">
          <SahaPulseLogo
            onClick={onCycleTheme}
            ariaLabel={themeLocked ? 'Tema kilidi açık' : 'Hazır veya kayıtlı tema değiştir'}
            title={themeLocked ? 'Tema kilidi açık' : 'Dokunarak temayı değiştir'}
          />
          <h1
            className="text-[16px] font-extrabold leading-tight sm:text-[18px]"
            style={{ color: 'var(--sp-frame-text)' }}
          >
            Listeler
          </h1>
        </div>
        <div className="flex flex-shrink-0 items-center gap-1.5">
          <button
            onClick={() => setShowInput((v) => !v)}
            className="glass-3d-btn glass-3d-btn-active flex h-[34px] w-[34px] items-center justify-center rounded-full"
            aria-label="Yeni liste"
          >
            {showInput ? <X size={17} /> : <Plus size={17} />}
          </button>
          {onGoHome && (
            <button
              type="button"
              onClick={onGoHome}
              className="glass-3d-btn flex h-[32px] w-[32px] flex-shrink-0 items-center justify-center rounded-xl text-[15px] leading-none"
              aria-label="Ana menü"
              title="Ana menü"
            >
              <span aria-hidden="true">🏡</span>
            </button>
          )}
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="glass-3d-btn flex h-[32px] w-[32px] flex-shrink-0 items-center justify-center rounded-xl text-[15px] leading-none"
              aria-label="Ayarlar"
              title="Ayarlar"
            >
              <span aria-hidden="true">⚙️</span>
            </button>
          )}
        </div>
      </header>

      {/* Rounded Inner Main Panel inside --sp-frame */}
      <div className="flex min-h-0 flex-1 flex-col px-1.5 pt-1.5 sm:px-2 sm:pt-2">
        <div className="sp-main-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-t-[24px]">
          <div className="flex-1 overflow-y-auto px-3 pb-[180px] pt-3">
            {showInput && (
              <div className="mb-3 flex gap-2">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && create()}
                  placeholder="Liste adı"
                  className="glass-3d-inset flex-1 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--sp-active)]"
                  style={{ color: '#f4f8ff' }}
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
                  <Music size={34} style={{ color: 'var(--sp-text-muted)' }} />
                </div>
                <p className="text-sm font-medium" style={{ color: 'var(--sp-text-muted)' }}>
                  Henüz oynatma listesi yok
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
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
                        style={
                          currentPlaylistId === pl.id
                            ? {
                                background:
                                  'linear-gradient(180deg, var(--sp-active-bright) 0%, var(--sp-active) 55%, var(--sp-active-dark) 100%)',
                                color: 'var(--sp-active-contrast)',
                                borderColor: 'var(--sp-active-border)',
                              }
                            : {
                                background:
                                  'linear-gradient(180deg, var(--sp-passive-top) 0%, var(--sp-passive) 52%, var(--sp-passive-bottom) 100%)',
                                color: 'var(--sp-passive-contrast)',
                                borderColor: 'var(--sp-passive-border)',
                              }
                        }
                      >
                        <Music size={20} />
                      </div>
                      <div className="min-w-0">
                        <p
                          className="text-sm font-bold leading-snug"
                          style={{
                            color:
                              currentPlaylistId === pl.id
                                ? 'var(--sp-active)'
                                : 'var(--sp-surface-text)',
                          }}
                        >
                          {pl.name}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--sp-surface-muted)' }}>
                          {pl.trackIds.length} şarkı •{' '}
                          {tracks.filter((t) => pl.trackIds.includes(t.id)).length} yüklü
                        </p>
                      </div>
                    </button>
                    <button
                      onClick={() => onDelete(pl.id)}
                      className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
                      aria-label="Listeyi sil"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

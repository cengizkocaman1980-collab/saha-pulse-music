import { Music, Plus, Trash2, X } from 'lucide-react';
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
}

export default function PlaylistsScreen({
  playlists,
  tracks,
  onCreate,
  onDelete,
  onOpen,
  currentPlaylistId,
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
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <h1 className="text-2xl font-bold text-white">Oynatma Listeleri</h1>
        <button
          onClick={() => setShowInput((v) => !v)}
          className="rounded-full bg-emerald-500 p-2 text-black"
          aria-label="Yeni liste"
        >
          {showInput ? <X size={20} /> : <Plus size={20} />}
        </button>
      </div>

      {showInput && (
        <div className="mx-4 mb-2 flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && create()}
            placeholder="Liste adı"
            className="flex-1 rounded-lg bg-neutral-800 px-3 py-2 text-sm text-white placeholder-neutral-500 outline-none focus:ring-1 focus:ring-emerald-500"
            autoFocus
          />
          <button
            onClick={create}
            className="rounded-lg bg-emerald-500 px-4 text-sm font-medium text-black"
          >
            Ekle
          </button>
        </div>
      )}

      {playlists.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <Music size={40} className="text-neutral-700" />
          <p className="text-sm text-neutral-500">Henüz oynatma listesi yok</p>
        </div>
      ) : (
        <div className="mt-2">
          {playlists.map((pl) => (
            <div key={pl.id} className="flex items-center gap-3 px-4 py-3 active:bg-white/5">
              <button
                onClick={() => onOpen(pl)}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-emerald-500/30 to-teal-700/30 text-emerald-400">
                  <Music size={20} />
                </div>
                <div className="min-w-0">
                  <p
                    className={`truncate text-sm font-medium ${
                      currentPlaylistId === pl.id ? 'text-emerald-400' : 'text-white'
                    }`}
                  >
                    {pl.name}
                  </p>
                  <p className="text-xs text-neutral-400">
                    {pl.trackIds.length} şarkı • {tracks.filter((t) => pl.trackIds.includes(t.id)).length} yüklü
                  </p>
                </div>
              </button>
              <button
                onClick={() => onDelete(pl.id)}
                className="p-2 text-neutral-500"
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

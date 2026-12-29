import {
  Library,
  ListMusic,
  ListPlus,
  Music2,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PlayerBar from './components/PlayerBar';
import EqualizerSheet from './components/EqualizerSheet';
import SleepTimerSheet from './components/SleepTimerSheet';
import PlaylistsScreen from './components/PlaylistsScreen';
import TrackRow from './components/TrackRow';
import type { Playlist, Track } from './lib/db';
import { db } from './lib/db';
import { formatTime } from './lib/format';
import { parseId3, probeDuration } from './lib/id3';
import { usePlayer } from './lib/usePlayer';
import type { EqSettings } from './lib/equalizer';
import type { SleepTimerMode } from './lib/usePlayer';

type Tab = 'kutuphane' | 'listeler';

type LibraryView =
  | { kind: 'all' }
  | { kind: 'favorites' }
  | { kind: 'recent' }
  | { kind: 'playlist'; id: string; name: string };

const AUDIO_EXTS = /\.(mp3|wav|m4a|aac|ogg|oga|opus|flac|weba|webm)$/i;

export default function App() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [tab, setTab] = useState<Tab>('kutuphane');
  const [view, setView] = useState<LibraryView>({ kind: 'all' });
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<'eklenen' | 'baslik' | 'sanatci' | 'sure'>('eklenen');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [addToPlaylistTrack, setAddToPlaylistTrack] = useState<Track | null>(null);
  const [eqOpen, setEqOpen] = useState(false);
  const [sleepOpen, setSleepOpen] = useState(false);
  const [artworkUrls, setArtworkUrls] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const tracksRef = useRef<Track[]>([]);

  tracksRef.current = tracks;

  const refreshArtwork = useCallback((ids: string[]) => {
    ids.forEach((id) => {
      void db.getBlob(id).then((rec) => {
        if (rec?.artwork) {
          const url = URL.createObjectURL(rec.artwork);
          setArtworkUrls((prev) => {
            const prevUrl = prev[id];
            if (prevUrl) URL.revokeObjectURL(prevUrl);
            return { ...prev, [id]: url };
          });
        }
      });
    });
  }, []);

  const loadTracks = useCallback(() => {
    void db.getTracks().then((list) => {
      list.sort((a, b) => b.addedAt - a.addedAt);
      setTracks(list);
      refreshArtwork(list.filter((t) => t.hasArtwork).map((t) => t.id));
    });
    void db.getPlaylists().then(setPlaylists);
  }, [refreshArtwork]);

  useEffect(() => {
    loadTracks();
  }, [loadTracks]);

  const onTracksChanged = useCallback(() => {
    void db.getTracks().then((list) => {
      list.sort((a, b) => b.addedAt - a.addedAt);
      setTracks(list);
    });
  }, []);

  const player = usePlayer(onTracksChanged);

  const handleFiles = useCallback(
    async (fileList: FileList | null) => {
      if (!fileList || fileList.length === 0) return;
      setUploadError(null);
      setUploading(true);
      const files = Array.from(fileList);
      let skipped = 0;

      for (const file of files) {
        const looksAudio =
          file.type.startsWith('audio/') || AUDIO_EXTS.test(file.name) || file.type === '';
        if (!looksAudio) {
          skipped++;
          continue;
        }
        const id = `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
        const cleanName = file.name.replace(/\.[^.]+$/, '');
        const meta = await parseId3(file);
        const duration = await probeDuration(file);

        const track: Track = {
          id,
          title: meta.title?.trim() || cleanName,
          artist: meta.artist?.trim() || 'Bilinmeyen Sanatçı',
          album: meta.album?.trim() || '',
          duration,
          favorite: false,
          playCount: 0,
          lastPlayedAt: null,
          addedAt: Date.now(),
          mime: file.type || 'audio/mpeg',
          hasArtwork: Boolean(meta.artwork),
        };
        try {
          await db.putBlob({ id, audio: file, artwork: meta.artwork ?? null });
          await db.putTrack(track);
        } catch (e) {
          console.error('Dosya kaydedilemedi:', file.name, e);
          skipped++;
        }
      }

      setUploading(false);
      if (skipped > 0) {
        setUploadError(`${skipped} dosya eklenemedi. Desteklenen türler: MP3, WAV, M4A, OGG, FLAC`);
      }
      loadTracks();
      if (fileInputRef.current) fileInputRef.current.value = '';
    },
    [loadTracks]
  );

  const sortedTracks = useMemo(() => {
    const base = [...tracks];
    switch (sort) {
      case 'baslik':
        return base.sort((a, b) => a.title.localeCompare(b.title, 'tr'));
      case 'sanatci':
        return base.sort((a, b) => a.artist.localeCompare(b.artist, 'tr'));
      case 'sure':
        return base.sort((a, b) => b.duration - a.duration);
      default:
        return base.sort((a, b) => b.addedAt - a.addedAt);
    }
  }, [tracks, sort]);

  const viewTracks = useMemo(() => {
    let list = sortedTracks;
    if (view.kind === 'favorites') list = list.filter((t) => t.favorite);
    if (view.kind === 'recent') {
      list = list
        .filter((t) => t.lastPlayedAt != null)
        .sort((a, b) => (b.lastPlayedAt ?? 0) - (a.lastPlayedAt ?? 0))
        .slice(0, 50);
    }
    if (view.kind === 'playlist') {
      const pl = playlists.find((p) => p.id === view.id);
      if (!pl) return [];
      const order = new Map(pl.trackIds.map((id, i) => [id, i]));
      return sortedTracks
        .filter((t) => order.has(t.id))
        .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
    }
    const q = query.trim().toLocaleLowerCase('tr');
    if (q) {
      list = list.filter(
        (t) =>
          t.title.toLocaleLowerCase('tr').includes(q) ||
          t.artist.toLocaleLowerCase('tr').includes(q) ||
          t.album.toLocaleLowerCase('tr').includes(q)
      );
    }
    return list;
  }, [sortedTracks, view, playlists, query]);

  const playFromList = (track: Track) => {
    const idx = viewTracks.findIndex((t) => t.id === track.id);
    const queue = idx >= 0 ? viewTracks : [track];
    void player.playTracks(queue, Math.max(0, idx));
    setPlayerOpen(true);
  };

  const currentTrack = useMemo(
    () => tracks.find((t) => t.id === player.trackId) ?? null,
    [tracks, player.trackId]
  );

  const toggleFavorite = async (track: Track) => {
    const updated = { ...track, favorite: !track.favorite };
    await db.putTrack(updated);
    onTracksChanged();
  };

  const deleteTrack = async (track: Track) => {
    await db.deleteTrack(track.id);
    await db.deleteBlob(track.id);
    const cleaned = playlists.map((pl) => ({
      ...pl,
      trackIds: pl.trackIds.filter((id) => id !== track.id),
    }));
    for (const pl of cleaned) await db.putPlaylist(pl);
    loadTracks();
  };

  const createPlaylist = async (name: string) => {
    const pl: Playlist = {
      id: `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      name,
      trackIds: [],
      createdAt: Date.now(),
    };
    await db.putPlaylist(pl);
    loadTracks();
  };

  const deletePlaylist = async (id: string) => {
    await db.deletePlaylist(id);
    if (view.kind === 'playlist' && view.id === id) setView({ kind: 'all' });
    loadTracks();
  };

  const addTrackToPlaylist = async (plId: string, trackId: string) => {
    const pl = playlists.find((p) => p.id === plId);
    if (!pl || pl.trackIds.includes(trackId)) return;
    await db.putPlaylist({ ...pl, trackIds: [...pl.trackIds, trackId] });
    loadTracks();
  };

  const removeTrackFromCurrentPlaylist = async (track: Track) => {
    if (view.kind !== 'playlist') return;
    const pl = playlists.find((p) => p.id === view.id);
    if (!pl) return;
    await db.putPlaylist({ ...pl, trackIds: pl.trackIds.filter((id) => id !== track.id) });
    loadTracks();
  };

  const screenTitle =
    view.kind === 'all'
      ? 'Kitaplık'
      : view.kind === 'favorites'
        ? 'Favoriler'
        : view.kind === 'recent'
          ? 'Son Çalınanlar'
          : playlists.find((p) => p.id === view.id)?.name ?? 'Liste';

  return (
    <div className="flex h-dvh flex-col bg-neutral-950 text-white antialiased">
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.wav,.m4a,.aac,.ogg,.opus,.flac"
        multiple
        className="hidden"
        onChange={(e) => void handleFiles(e.target.files)}
      />

      {tab === 'kutuphane' ? (
        <div className="flex flex-1 flex-col overflow-hidden pt-4">
          <div className="px-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {view.kind !== 'all' && (
                  <button
                    onClick={() => setView({ kind: 'all' })}
                    className="rounded-full p-1 text-neutral-400 active:bg-white/10"
                    aria-label="Geri"
                  >
                    <X size={20} />
                  </button>
                )}
                <h1 className="text-2xl font-bold">{screenTitle}</h1>
              </div>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="flex items-center gap-1.5 rounded-full bg-emerald-500 px-3.5 py-2 text-sm font-semibold text-black active:scale-95 disabled:opacity-50"
              >
                {uploading ? (
                  <Music2 size={16} className="animate-spin" />
                ) : (
                  <Upload size={16} />
                )}
                Müzik Ekle
              </button>
            </div>

            <div className="mt-3 flex gap-2">
              <div className="relative flex-1">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500"
                />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Şarkı, sanatçı, albüm ara"
                  className="w-full rounded-full bg-neutral-800/80 py-2 pl-9 pr-3 text-sm text-white placeholder-neutral-500 outline-none focus:ring-1 focus:ring-emerald-500"
                />
              </div>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as typeof sort)}
                className="rounded-full bg-neutral-800/80 px-3 text-xs text-neutral-300 outline-none"
                aria-label="Sıralama"
              >
                <option value="eklenen">Eklenme</option>
                <option value="baslik">Başlık</option>
                <option value="sanatci">Sanatçı</option>
                <option value="sure">Süre</option>
              </select>
            </div>
          </div>

          {uploadError && (
            <p className="mx-4 mt-2 rounded-lg bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
              {uploadError}
            </p>
          )}

          <div className="mt-2 flex gap-2 px-4 pb-1">
            {[
              { label: 'Tümü', active: view.kind === 'all', onClick: () => setView({ kind: 'all' }) },
              { label: 'Favoriler', active: view.kind === 'favorites', onClick: () => setView({ kind: 'favorites' }) },
              { label: 'Son Çalınanlar', active: view.kind === 'recent', onClick: () => setView({ kind: 'recent' }) },
            ].map((chip) => (
              <button
                key={chip.label}
                onClick={chip.onClick}
                className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                  chip.active
                    ? 'bg-emerald-500 text-black'
                    : 'bg-neutral-800/80 text-neutral-300'
                }`}
              >
                {chip.label}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto pb-40">
            {tracks.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-4 px-8 pt-20 text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-neutral-800/80">
                  <Music2 size={36} className="text-emerald-400" />
                </div>
                <div>
                  <p className="font-semibold">Kitaplığın boş</p>
                  <p className="mt-1 text-sm text-neutral-400">
                    Müzik Ekle düğmesine dokunup telefonundan şarkı seç. Dosyalar cihazında saklanır,
                    internet gerekmez.
                  </p>
                </div>
              </div>
            ) : viewTracks.length === 0 ? (
              <p className="px-4 pt-10 text-center text-sm text-neutral-500">
                {query ? 'Aramaya uyan şarkı yok' : 'Bu listede henüz şarkı yok'}
              </p>
            ) : (
              viewTracks.map((track) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  artworkUrl={artworkUrls[track.id]}
                  active={currentTrack?.id === track.id}
                  playing={player.isPlaying}
                  onPlay={() => playFromList(track)}
                  onToggleFavorite={() => void toggleFavorite(track)}
                  onAddToPlaylist={() => setAddToPlaylistTrack(track)}
                  onDelete={() => {
                    if (view.kind === 'playlist') void removeTrackFromCurrentPlaylist(track);
                    else void deleteTrack(track);
                  }}
                  subtitle={
                    view.kind === 'recent' && track.lastPlayedAt
                      ? `${formatTime(track.duration)} • ${new Date(track.lastPlayedAt).toLocaleDateString('tr-TR')}`
                      : undefined
                  }
                />
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col overflow-hidden pt-4">
          <PlaylistsScreen
            playlists={playlists}
            tracks={tracks}
            onCreate={(name) => void createPlaylist(name)}
            onDelete={(id) => void deletePlaylist(id)}
            onOpen={(pl) => {
              setView({ kind: 'playlist', id: pl.id, name: pl.name });
              setTab('kutuphane');
            }}
            currentPlaylistId={view.kind === 'playlist' ? view.id : null}
          />
        </div>
      )}

      <PlayerBar
        track={currentTrack}
        artworkUrl={currentTrack ? artworkUrls[currentTrack.id] : undefined}
        isPlaying={player.isPlaying}
        currentTime={player.currentTime}
        duration={player.duration}
        volume={player.volume}
        muted={player.muted}
        repeat={player.repeat}
        shuffle={player.shuffle}
        onTogglePlay={() => void player.togglePlay()}
        onNext={() => player.next(true)}
        onPrev={() => player.prev()}
        onSeek={(t) => player.seek(t)}
        onVolume={(v) => player.setVolume(v)}
        onToggleMute={player.toggleMute}
        onCycleRepeat={player.cycleRepeat}
        onToggleShuffle={player.toggleShuffle}
        onToggleFavorite={() => currentTrack && void toggleFavorite(currentTrack)}
        onOpen={() => setPlayerOpen(true)}
        open={playerOpen}
        onClose={() => setPlayerOpen(false)}
        onOpenEqualizer={() => setEqOpen(true)}
        onOpenSleepTimer={() => setSleepOpen(true)}
        sleepActive={player.sleepRemaining != null || player.sleepEndOfTrack}
      />

      <EqualizerSheet
        open={eqOpen}
        onClose={() => setEqOpen(false)}
        onApply={(settings: EqSettings) => player.applyEq(settings)}
      />

      <SleepTimerSheet
        open={sleepOpen}
        onClose={() => setSleepOpen(false)}
        onSet={(value) => {
          const mode: SleepTimerMode =
            value === 'off'
              ? { type: 'off' }
              : value === 'endOfTrack'
                ? { type: 'endOfTrack' }
                : { type: 'minutes', minutes: value };
          player.setSleepTimer(mode);
          if (value !== 'off') setSleepOpen(false);
        }}
        remainingSeconds={player.sleepRemaining}
        endOfTrack={player.sleepEndOfTrack}
      />

      {/* Bottom navigation */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-white/10 bg-neutral-900/95 backdrop-blur-lg">
        {[
          { id: 'kutuphane' as Tab, label: 'Kitaplık', Icon: Library },
          { id: 'listeler' as Tab, label: 'Listeler', Icon: ListMusic },
        ].map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] font-medium ${
              tab === id ? 'text-emerald-400' : 'text-neutral-500'
            }`}
          >
            <Icon size={22} />
            {label}
          </button>
        ))}
      </nav>

      {/* Add to playlist sheet */}
      {addToPlaylistTrack && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/60" onClick={() => setAddToPlaylistTrack(null)}>
          <div
            className="w-full rounded-t-3xl border-t border-white/10 bg-neutral-900 p-5 pb-10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center gap-3">
              <ListPlus size={20} className="text-emerald-400" />
              <p className="font-semibold">Oynatma listesine ekle</p>
              <button
                onClick={() => setAddToPlaylistTrack(null)}
                className="ml-auto rounded-full p-1 active:bg-white/10"
                aria-label="Kapat"
              >
                <X size={20} className="text-neutral-400" />
              </button>
            </div>
            {playlists.length === 0 ? (
              <p className="text-sm text-neutral-400">
                Önce Listeler sekmesinden bir oynatma listesi oluştur.
              </p>
            ) : (
              <div className="flex flex-col gap-1">
                {playlists.map((pl) => (
                  <button
                    key={pl.id}
                    onClick={() => {
                      void addTrackToPlaylist(pl.id, addToPlaylistTrack.id);
                      setAddToPlaylistTrack(null);
                    }}
                    className="rounded-lg px-3 py-3 text-left text-sm text-white active:bg-white/10"
                  >
                    {pl.name}
                    <span className="text-neutral-500"> • {pl.trackIds.length} şarkı</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

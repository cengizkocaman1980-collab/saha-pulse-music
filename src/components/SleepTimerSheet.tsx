import {
  AlarmClock,
  Check,
  ChevronDown,
  ChevronUp,
  Music2,
  Search,
  Timer,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import ModalHeader from './ModalHeader';
import type { Track } from '../lib/db';
import { formatClock } from '../lib/alarm';
import type { AlarmConfig } from '../lib/alarm';

export const SLEEP_PRESETS: Array<{ minutes: number; label: string }> = [
  { minutes: 5, label: '5 dk' },
  { minutes: 10, label: '10 dk' },
  { minutes: 15, label: '15 dk' },
  { minutes: 30, label: '30 dk' },
  { minutes: 45, label: '45 dk' },
  { minutes: 60, label: '60 dk' },
  { minutes: 90, label: '90 dk' },
  { minutes: 180, label: '3 saat' },
  { minutes: 360, label: '6 saat' },
  { minutes: 480, label: '8 saat' },
];

export const SLEEP_MINUTES = SLEEP_PRESETS.map((p) => p.minutes);

interface Props {
  open: boolean;
  onClose: () => void;
  onSet: (minutes: number | 'endOfTrack' | 'off') => void;
  remainingSeconds: number | null;
  endOfTrack: boolean;
  alarm: AlarmConfig;
  alarmRinging: boolean;
  tracks: Track[];
  onStartAlarm: (hour: number, minute: number) => void;
  onCancelAlarm: () => void;
  onStopAlarm: () => void;
  onSelectAlarmTrack: (trackId: string) => void;
  onGoHome: () => void;
  onOpenSettings: () => void;
}

const WHEEL_ITEM_H = 44;

function formatRemaining(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  if (h > 0) {
    return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

interface WheelPickerProps {
  label: string;
  value: number;
  max: number;
  onChange: (next: number) => void;
}

/**
 * Effortless 1-swipe Scroll-Wheel + Direct Tap-to-Type numeric drum.
 * Colors bind strictly to --sp-surface-text / --sp-surface-muted so Auto-Contrast
 * always keeps digits dark/black on light/white/gray backgrounds and crisp white on dark backgrounds.
 */
function TimeWheelColumn({ label, value, max, onChange }: WheelPickerProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollEndTimerRef = useRef<number | null>(null);
  const programmaticRef = useRef(false);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const items = Array.from({ length: max + 1 }, (_, i) => i);

  // Keep scroll position aligned with value when opening or after direct numeric entry
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || editing) return;
    const targetTop = value * WHEEL_ITEM_H;
    if (Math.abs(el.scrollTop - targetTop) > 2) {
      programmaticRef.current = true;
      el.scrollTo({ top: targetTop, behavior: 'auto' });
      window.setTimeout(() => {
        programmaticRef.current = false;
      }, 80);
    }
  }, [value, editing]);

  useEffect(() => {
    return () => {
      if (scrollEndTimerRef.current != null) {
        window.clearTimeout(scrollEndTimerRef.current);
      }
    };
  }, []);

  const handleScroll = () => {
    if (programmaticRef.current) return;
    const el = scrollRef.current;
    if (!el) return;
    const idx = Math.min(max, Math.max(0, Math.round(el.scrollTop / WHEEL_ITEM_H)));
    if (idx !== value) {
      onChange(idx);
    }
    if (scrollEndTimerRef.current != null) {
      window.clearTimeout(scrollEndTimerRef.current);
    }
    scrollEndTimerRef.current = window.setTimeout(() => {
      const node = scrollRef.current;
      if (!node) return;
      const snapped = Math.min(max, Math.max(0, Math.round(node.scrollTop / WHEEL_ITEM_H)));
      const exactTop = snapped * WHEEL_ITEM_H;
      if (Math.abs(node.scrollTop - exactTop) > 1) {
        programmaticRef.current = true;
        node.scrollTo({ top: exactTop, behavior: 'smooth' });
        window.setTimeout(() => {
          programmaticRef.current = false;
        }, 180);
      }
    }, 110);
  };

  const scrollToItem = (n: number) => {
    onChange(n);
    const el = scrollRef.current;
    if (!el) return;
    programmaticRef.current = true;
    el.scrollTo({ top: n * WHEEL_ITEM_H, behavior: 'smooth' });
    window.setTimeout(() => {
      programmaticRef.current = false;
    }, 220);
  };

  const startDirectEdit = () => {
    setDraft(value.toString().padStart(2, '0'));
    setEditing(true);
  };

  const commitDirectEdit = () => {
    const parsed = parseInt(draft.replace(/\D/g, ''), 10);
    if (!Number.isNaN(parsed)) {
      const clamped = Math.min(max, Math.max(0, parsed));
      onChange(clamped);
    }
    setEditing(false);
  };

  return (
    <div className="flex flex-col items-center gap-1.5">
      <span
        className="text-[10.5px] font-extrabold uppercase tracking-wider"
        style={{ color: 'var(--sp-surface-muted)' }}
      >
        {label}
      </span>

      <div
        className="sp-inset-surface relative h-[132px] w-[88px] overflow-hidden rounded-2xl select-none"
        aria-label={`${label} seçici`}
      >
        {/* Center selection highlight band */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1.5 top-1/2 z-0 h-[44px] -translate-y-1/2 rounded-xl"
          style={{
            backgroundColor: 'var(--sp-active-tint)',
            border: '1.5px solid var(--sp-frame-soft-border)',
          }}
        />

        {editing ? (
          <div className="relative z-20 flex h-full w-full items-center justify-center px-2">
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={2}
              autoFocus
              value={draft}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => setDraft(e.target.value.replace(/\D/g, '').slice(0, 2))}
              onBlur={commitDirectEdit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitDirectEdit();
                } else if (e.key === 'Escape') {
                  setEditing(false);
                }
              }}
              aria-label={`${label} değeri yaz`}
              className="h-[44px] w-full rounded-xl bg-transparent text-center font-mono text-3xl font-black tabular-nums outline-none"
              style={{ color: 'var(--sp-surface-text)' }}
            />
          </div>
        ) : (
          <div
            ref={scrollRef}
            onScroll={handleScroll}
            className="sp-no-scrollbar relative z-10 h-full w-full overflow-y-auto"
            style={{
              scrollSnapType: 'y mandatory',
              WebkitOverflowScrolling: 'touch',
              touchAction: 'pan-y',
            }}
          >
            {/* Top spacer so item 00 centers */}
            <div style={{ height: `${WHEEL_ITEM_H}px` }} aria-hidden="true" />
            {items.map((n) => {
              const isSelected = n === value;
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => {
                    if (isSelected) {
                      startDirectEdit();
                    } else {
                      scrollToItem(n);
                    }
                  }}
                  style={{
                    height: `${WHEEL_ITEM_H}px`,
                    scrollSnapAlign: 'center',
                    color: isSelected
                      ? 'var(--sp-surface-text)'
                      : 'var(--sp-surface-muted)',
                    opacity: isSelected ? 1 : 0.48,
                  }}
                  className={`flex w-full items-center justify-center font-mono tabular-nums transition-all ${
                    isSelected ? 'text-[28px] font-black' : 'text-[18px] font-bold'
                  }`}
                  title={isSelected ? 'Sayı yazmak için dokun' : undefined}
                >
                  {n.toString().padStart(2, '0')}
                </button>
              );
            })}
            {/* Bottom spacer so last item centers */}
            <div style={{ height: `${WHEEL_ITEM_H}px` }} aria-hidden="true" />
          </div>
        )}
      </div>
    </div>
  );
}

export default function SleepTimerSheet({
  open,
  onClose,
  onSet,
  remainingSeconds,
  endOfTrack,
  alarm,
  alarmRinging,
  tracks,
  onStartAlarm,
  onCancelAlarm,
  onStopAlarm,
  onSelectAlarmTrack,
  onGoHome,
  onOpenSettings,
}: Props) {
  const [helpOpen, setHelpOpen] = useState(false);
  const [wheelHour, setWheelHour] = useState(alarm.hour);
  const [wheelMinute, setWheelMinute] = useState(alarm.minute);
  const [songPickerOpen, setSongPickerOpen] = useState(false);
  const [songQuery, setSongQuery] = useState('');

  const prevOpenRef = useRef(false);

  useEffect(() => {
    if (open && !prevOpenRef.current) {
      setHelpOpen(false);
      setSongPickerOpen(false);
      setSongQuery('');
      setWheelHour(alarm.hour);
      setWheelMinute(alarm.minute);
    }
    prevOpenRef.current = open;
  }, [open, alarm.hour, alarm.minute]);

  const selectedTrack = useMemo(
    () => (alarm.trackId ? tracks.find((t) => t.id === alarm.trackId) ?? null : null),
    [tracks, alarm.trackId]
  );

  const filteredTracks = useMemo(() => {
    const q = songQuery.trim().toLocaleLowerCase('tr');
    if (!q) return tracks;
    return tracks.filter(
      (t) =>
        t.title.toLocaleLowerCase('tr').includes(q) ||
        t.artist.toLocaleLowerCase('tr').includes(q)
    );
  }, [tracks, songQuery]);

  if (!open) return null;

  const sleepActive = remainingSeconds != null || endOfTrack;
  const alarmActive = alarm.enabled || alarmRinging;
  const wheelDiffersFromArmed =
    alarm.enabled && (wheelHour !== alarm.hour || wheelMinute !== alarm.minute);

  return (
    <div
      className="sp-outer-frame fixed inset-0 z-50 flex h-dvh w-full flex-col overflow-hidden px-2 py-1.5"
      role="dialog"
      aria-modal="true"
      aria-label="Uyku Zamanlayıcı & Alarm"
    >
      <div className="sp-main-panel flex h-full w-full flex-col overflow-hidden rounded-[24px]">
        <ModalHeader
          title="Uyku Zamanlayıcı & Alarm"
          roundedTop
          onBack={onClose}
          helpOpen={helpOpen}
          onToggleHelp={() => setHelpOpen((prev) => !prev)}
          onCloseHelp={() => setHelpOpen(false)}
          helpTitle="Uyku Zamanlayıcı & Alarm"
          helpText="Üst bölümdeki süreler müziği otomatik durdurur. Alt bölümdeki saat çarkı bağımsız olarak günün saatine göre alarm kurar ve seçtiğin şarkıyı otomatik çalar. İkisi aynı anda aktif kalabilir; işin bitince Geri (◄) tuşuyla çıkabilirsin."
          onGoHome={onGoHome}
          onOpenSettings={onOpenSettings}
        />

        <div className="min-h-0 flex-1 overflow-y-auto px-3.5 py-3 pb-8">
          <div className="mx-auto flex w-full max-w-md flex-col gap-3">
            {/* ============================================================== */}
            {/* ÜST BÖLÜM — UYKU ZAMANLAYICISI (GERİ SAYIM)                    */}
            {/* ============================================================== */}
            <div className="glass-3d-card flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="glass-3d-icon-box flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
                  style={{
                    background: sleepActive
                      ? 'linear-gradient(180deg, var(--sp-active-bright) 0%, var(--sp-active) 55%, var(--sp-active-dark) 100%)'
                      : 'linear-gradient(180deg, var(--sp-passive-top) 0%, var(--sp-passive) 55%, var(--sp-passive-bottom) 100%)',
                    color: sleepActive
                      ? 'var(--sp-active-contrast)'
                      : 'var(--sp-passive-contrast)',
                  }}
                >
                  <Timer size={20} strokeWidth={2.4} />
                </span>
                <p
                  className="font-mono text-2xl font-black leading-none tabular-nums"
                  style={{ color: 'var(--sp-surface-text)' }}
                >
                  {remainingSeconds != null
                    ? formatRemaining(remainingSeconds)
                    : endOfTrack
                      ? 'Şarkı Sonu'
                      : 'Kapalı'}
                </p>
              </div>
              {sleepActive && (
                <button
                  type="button"
                  onClick={() => onSet('off')}
                  className="glass-3d-btn flex h-9 flex-shrink-0 items-center justify-center rounded-xl px-4 text-xs font-extrabold"
                >
                  İptal
                </button>
              )}
            </div>

            {/* Uniform Compact Grid of 10 Preset Durations (5x2) */}
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {SLEEP_PRESETS.map((preset) => {
                const selected =
                  remainingSeconds != null &&
                  Math.abs(remainingSeconds - preset.minutes * 60) < 60;
                return (
                  <button
                    key={preset.minutes}
                    type="button"
                    onClick={() => onSet(preset.minutes)}
                    aria-pressed={selected}
                    className={`glass-3d-btn flex h-[38px] w-full items-center justify-center whitespace-nowrap rounded-xl px-1 text-[11px] font-extrabold leading-none tabular-nums sm:h-[40px] sm:text-xs ${
                      selected ? 'glass-3d-btn-active' : ''
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>

            {/* Short End-of-Track Option (stops current track even if repeat/loop is ON) */}
            <button
              type="button"
              onClick={() => onSet(endOfTrack ? 'off' : 'endOfTrack')}
              aria-pressed={endOfTrack}
              className={`glass-3d-btn flex h-[42px] w-full items-center justify-center rounded-2xl text-sm font-extrabold ${
                endOfTrack ? 'glass-3d-btn-active' : ''
              }`}
            >
              Şarkı Sonu
            </button>

            {/* ============================================================== */}
            {/* ALT BÖLÜM — ALARM (GÜNÜN SAATİ, TAMAMEN BAĞIMSIZ)              */}
            {/* ============================================================== */}
            <div className="glass-3d-card flex flex-col gap-3 rounded-2xl p-3.5">
              {/* Clear Alarm Status Line */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className="glass-3d-icon-box flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl"
                    style={{
                      background: alarmActive
                        ? 'linear-gradient(180deg, var(--sp-active-bright) 0%, var(--sp-active) 55%, var(--sp-active-dark) 100%)'
                        : 'linear-gradient(180deg, var(--sp-passive-top) 0%, var(--sp-passive) 55%, var(--sp-passive-bottom) 100%)',
                      color: alarmActive
                        ? 'var(--sp-active-contrast)'
                        : 'var(--sp-passive-contrast)',
                    }}
                  >
                    <AlarmClock size={20} strokeWidth={2.4} />
                  </span>
                  <p
                    className="truncate font-mono text-[17px] font-black leading-tight tabular-nums sm:text-lg"
                    style={{ color: 'var(--sp-surface-text)' }}
                  >
                    {alarmActive
                      ? `${formatClock(alarm.hour, alarm.minute)} — Aktif`
                      : 'Alarm Kapalı'}
                  </p>
                </div>
              </div>

              {/* Clock-Time Scroll-Wheel + Direct Tap-to-Type Picker */}
              <div className="flex items-center justify-center gap-3.5">
                <TimeWheelColumn
                  label="Saat"
                  value={wheelHour}
                  max={23}
                  onChange={setWheelHour}
                />

                <span
                  className="mt-5 font-mono text-3xl font-black"
                  style={{ color: 'var(--sp-surface-text)' }}
                  aria-hidden="true"
                >
                  :
                </span>

                <TimeWheelColumn
                  label="Dakika"
                  value={wheelMinute}
                  max={59}
                  onChange={setWheelMinute}
                />
              </div>

              {/* Alarm Song Selection Button / Row right below wheel */}
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => setSongPickerOpen((prev) => !prev)}
                  aria-expanded={songPickerOpen}
                  className={`glass-3d-btn flex min-h-[42px] w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-2 text-left ${
                    selectedTrack ? 'glass-3d-btn-active' : ''
                  }`}
                >
                  <span className="flex min-w-0 flex-1 items-center gap-2.5">
                    <Music2 size={17} className="flex-shrink-0" strokeWidth={2.3} />
                    <span className="min-w-0 flex-1 truncate text-xs font-extrabold sm:text-sm">
                      {selectedTrack ? selectedTrack.title : 'Şarkı Seç'}
                    </span>
                  </span>
                  <span className="flex flex-shrink-0 items-center gap-1 text-[11px] font-bold opacity-85">
                    {selectedTrack && <span>Şarkı Seç</span>}
                    {songPickerOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </span>
                </button>

                {/* Inline Expandable Track Picker (never auto-closes screen or list on pick) */}
                {songPickerOpen && (
                  <div className="sp-inset-surface flex flex-col gap-2 rounded-2xl p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      {tracks.length > 5 ? (
                        <div className="relative min-w-0 flex-1">
                          <Search
                            size={14}
                            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 opacity-65"
                            style={{ color: 'var(--sp-surface-muted)' }}
                          />
                          <input
                            type="text"
                            value={songQuery}
                            onChange={(e) => setSongQuery(e.target.value)}
                            placeholder="Şarkı ara..."
                            className="glass-3d-inset h-8 w-full rounded-xl pl-8 pr-2.5 text-xs font-semibold outline-none"
                            style={{ color: 'var(--sp-surface-text)' }}
                          />
                        </div>
                      ) : (
                        <span
                          className="pl-1 text-xs font-extrabold"
                          style={{ color: 'var(--sp-surface-muted)' }}
                        >
                          Şarkı Seç
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setSongPickerOpen(false)}
                        className="glass-3d-btn flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl"
                        aria-label="Şarkı listesini kapat"
                        title="Kapat"
                      >
                        <X size={15} strokeWidth={2.5} />
                      </button>
                    </div>

                    {tracks.length === 0 ? (
                      <p
                        className="px-2 py-3 text-center text-xs font-semibold"
                        style={{ color: 'var(--sp-surface-muted)' }}
                      >
                        Kitaplıkta henüz şarkı yok.
                      </p>
                    ) : filteredTracks.length === 0 ? (
                      <p
                        className="px-2 py-3 text-center text-xs font-semibold"
                        style={{ color: 'var(--sp-surface-muted)' }}
                      >
                        Aramaya uyan şarkı bulunamadı.
                      </p>
                    ) : (
                      <div className="flex max-h-[196px] flex-col gap-1.5 overflow-y-auto pr-0.5">
                        {filteredTracks.map((track) => {
                          const isSelected = alarm.trackId === track.id;
                          return (
                            <button
                              key={track.id}
                              type="button"
                              onClick={() => onSelectAlarmTrack(track.id)}
                              aria-pressed={isSelected}
                              className={`glass-3d-btn flex min-h-[38px] w-full items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left ${
                                isSelected ? 'glass-3d-btn-active' : ''
                              }`}
                            >
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-xs font-extrabold leading-tight">
                                  {track.title}
                                </span>
                                {track.artist && (
                                  <span className="block truncate text-[10.5px] leading-tight opacity-75">
                                    {track.artist}
                                  </span>
                                )}
                              </span>
                              {isSelected && (
                                <Check size={15} strokeWidth={2.8} className="flex-shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Short Single-Word Action Buttons: Başlat / İptal / Durdur */}
              {alarmRinging ? (
                <button
                  type="button"
                  onClick={onStopAlarm}
                  className="glass-3d-btn glass-3d-btn-active flex h-[42px] w-full items-center justify-center rounded-2xl text-sm font-extrabold"
                >
                  Durdur
                </button>
              ) : alarm.enabled ? (
                wheelDiffersFromArmed ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onStartAlarm(wheelHour, wheelMinute)}
                      className="glass-3d-btn glass-3d-btn-active flex h-[42px] w-full items-center justify-center rounded-2xl text-sm font-extrabold"
                    >
                      Başlat
                    </button>
                    <button
                      type="button"
                      onClick={onCancelAlarm}
                      className="glass-3d-btn flex h-[42px] w-full items-center justify-center rounded-2xl text-sm font-extrabold"
                    >
                      İptal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={onCancelAlarm}
                    className="glass-3d-btn flex h-[42px] w-full items-center justify-center rounded-2xl text-sm font-extrabold"
                  >
                    İptal
                  </button>
                )
              ) : (
                <button
                  type="button"
                  onClick={() => onStartAlarm(wheelHour, wheelMinute)}
                  className="glass-3d-btn glass-3d-btn-active flex h-[42px] w-full items-center justify-center rounded-2xl text-sm font-extrabold"
                >
                  Başlat
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

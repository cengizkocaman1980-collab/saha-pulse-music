import { Check, Save, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { getHighResRgb, rgbToHex } from '../../lib/theme';
import type { CustomTheme } from '../../lib/theme';
import { spAlert, spConfirm } from '../ui/SpDialog';

interface Props {
  open: boolean;
  onClose: () => void;
  customThemes: CustomTheme[];
  activeThemeId: string;
  onSaveNew: (name: string) => void;
  onApply: (theme: CustomTheme) => void;
  onDelete: (id: string) => void;
}

export default function CustomThemesModal({
  open,
  onClose,
  customThemes,
  activeThemeId,
  onSaveNew,
  onApply,
  onDelete,
}: Props) {
  const [name, setName] = useState('');

  if (!open) return null;

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      void spAlert('Lütfen özel tema için bir isim yaz.', 'Tema Adı Gerekli');
      return;
    }
    onSaveNew(trimmed);
    setName('');
  };

  const handleDelete = async (theme: CustomTheme) => {
    const ok = await spConfirm(
      `"${theme.name}" özel teması silinsin mi?`,
      'Özel Temayı Sil',
      'Sil',
      true
    );
    if (ok) onDelete(theme.id);
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/72 p-3 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Özel Tema Kaydet ve Temalarım"
      onClick={onClose}
    >
      <div
        className="glass-3d-card help-box-enter relative flex max-h-[84dvh] w-full max-w-md flex-col rounded-3xl p-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3
            className="text-base font-extrabold"
            style={{ color: 'var(--sp-surface-text)' }}
          >
            Özel Tema Kaydet / Temalarım
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
            aria-label="Kapat"
          >
            <X size={17} />
          </button>
        </div>

        {/* Save current palette form */}
        <div className="mb-4 flex items-center gap-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSave()}
            placeholder="Yeni tema adı yaz..."
            maxLength={28}
            className="glass-3d-inset min-w-0 flex-1 rounded-2xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--sp-active)]"
            style={{ color: '#f4f8ff' }}
          />
          <button
            type="button"
            onClick={handleSave}
            className="sp-save-disk-btn flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-2xl active:scale-95"
            aria-label="Özel temayı kaydet"
            title="Kaydet"
          >
            <Save size={20} />
          </button>
        </div>

        {/* Saved custom themes list */}
        <div className="flex-1 overflow-y-auto pr-0.5">
          {customThemes.length === 0 ? (
            <div
              className="sp-inset-surface rounded-2xl px-4 py-6 text-center text-xs font-semibold"
              style={{ color: 'var(--sp-surface-muted)' }}
            >
              Henüz kayıtlı özel tema yok. Yukarıdan isim verip mevcut renk
              düzenini kaydedebilirsin.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {customThemes.map((item) => {
                const isActive = activeThemeId === `custom:${item.id}`;
                const dots = [
                  rgbToHex(getHighResRgb(item.channels.aktif)),
                  rgbToHex(getHighResRgb(item.channels.pasif)),
                  rgbToHex(getHighResRgb(item.channels.cerceve)),
                  rgbToHex(getHighResRgb(item.channels.fon)),
                ];
                return (
                  <div
                    key={item.id}
                    className="sp-inset-surface flex items-center gap-2.5 rounded-2xl px-3 py-2.5"
                    style={
                      isActive
                        ? { borderColor: 'var(--sp-active)' }
                        : undefined
                    }
                  >
                    <div className="flex flex-shrink-0 items-center gap-1">
                      {dots.map((hex, i) => (
                        <span
                          key={i}
                          className="h-3.5 w-3.5 rounded-full border border-white/60"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className="text-sm font-bold leading-snug"
                        style={{ color: 'var(--sp-surface-text)' }}
                      >
                        {item.name}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onApply(item)}
                      className={`glass-3d-btn flex min-h-[34px] items-center gap-1 rounded-xl px-2.5 text-xs font-bold ${
                        isActive ? 'glass-3d-btn-active' : ''
                      }`}
                    >
                      {isActive && <Check size={13} />}
                      Uygula
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item)}
                      className="glass-3d-btn glass-3d-btn-danger flex h-[34px] w-[34px] flex-shrink-0 items-center justify-center rounded-xl"
                      aria-label={`${item.name} temasını sil`}
                      title="Sil"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Check, Info, Trash2, X } from 'lucide-react';

type DialogKind = 'alert' | 'confirm' | 'prompt';

interface DialogRequest {
  id: number;
  kind: DialogKind;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  hideCancel?: boolean;
  diskIconOnly?: boolean;
  defaultValue?: string;
  placeholder?: string;
  danger?: boolean;
  resolve: (value: unknown) => void;
}

type Listener = (req: DialogRequest | null) => void;

let nextId = 1;
let activeListener: Listener | null = null;
const queue: DialogRequest[] = [];
let showing: DialogRequest | null = null;

function flush() {
  if (!showing && queue.length > 0) {
    showing = queue.shift() ?? null;
    activeListener?.(showing);
  }
}

function enqueue<T>(req: Omit<DialogRequest, 'id' | 'resolve'>): Promise<T> {
  return new Promise<T>((resolve) => {
    queue.push({
      ...req,
      id: nextId++,
      resolve: (val) => resolve(val as T),
    });
    flush();
  });
}

function closeCurrent(result: unknown) {
  if (!showing) return;
  const current = showing;
  showing = null;
  activeListener?.(null);
  current.resolve(result);
  window.setTimeout(flush, 0);
}

export function spAlert(message: string, title = 'Bilgi'): Promise<void> {
  return enqueue<void>({
    kind: 'alert',
    title,
    message,
    confirmLabel: 'Tamam',
  });
}

export function spConfirm(
  message: string,
  title = 'Onay',
  confirmLabel = 'Onayla',
  danger = false
): Promise<boolean> {
  return enqueue<boolean>({
    kind: 'confirm',
    title,
    message,
    confirmLabel,
    cancelLabel: 'Vazgeç',
    danger,
  });
}

export function spPrompt(
  message: string,
  defaultValue = '',
  title = 'Giriş',
  placeholder = '',
  options?: { hideCancel?: boolean; diskIconOnly?: boolean }
): Promise<string | null> {
  return enqueue<string | null>({
    kind: 'prompt',
    title,
    message,
    defaultValue,
    placeholder,
    confirmLabel: 'Kaydet',
    cancelLabel: 'İptal',
    hideCancel: options?.hideCancel,
    diskIconOnly: options?.diskIconOnly,
  });
}

export default function SpDialogHost() {
  const [req, setReq] = useState<DialogRequest | null>(null);
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    activeListener = (next) => {
      setReq(next);
      setInputValue(next?.defaultValue ?? '');
    };
    flush();
    return () => {
      activeListener = null;
    };
  }, []);

  if (!req) return null;

  const handleCancel = () => {
    if (req.kind === 'confirm') closeCurrent(false);
    else if (req.kind === 'prompt') closeCurrent(null);
    else closeCurrent(undefined);
  };

  const handleConfirm = () => {
    if (req.kind === 'confirm') closeCurrent(true);
    else if (req.kind === 'prompt') closeCurrent(inputValue.trim());
    else closeCurrent(undefined);
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={req.title}
      onClick={handleCancel}
    >
      <div
        className="glass-3d-card help-box-enter w-full max-w-sm rounded-3xl p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center gap-2.5">
          <span
            className="glass-3d-icon-box flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
            style={{
              background: req.danger
                ? 'linear-gradient(180deg, var(--sp-passive-top) 0%, var(--sp-passive) 52%, var(--sp-passive-bottom) 100%)'
                : 'linear-gradient(180deg, var(--sp-active-bright) 0%, var(--sp-active) 58%, var(--sp-active-dark) 100%)',
              color: req.danger ? 'var(--sp-passive-contrast)' : 'var(--sp-active-contrast)',
            }}
          >
            {req.danger ? <Trash2 size={17} /> : <Info size={17} />}
          </span>
          <h3 className="min-w-0 flex-1 text-base font-extrabold" style={{ color: 'var(--sp-surface-text)' }}>
            {req.title}
          </h3>
          <button
            type="button"
            onClick={handleCancel}
            className="glass-3d-btn flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-xl"
            aria-label="Kapat"
          >
            <X size={16} />
          </button>
        </div>

        <p className="mb-4 text-sm leading-relaxed" style={{ color: 'var(--sp-surface-muted)' }}>
          {req.message}
        </p>

        {req.kind === 'prompt' && (
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleConfirm();
              if (e.key === 'Escape') handleCancel();
            }}
            placeholder={req.placeholder}
            autoFocus
            className="glass-3d-inset mb-4 w-full rounded-xl px-3.5 py-2.5 text-sm outline-none focus:ring-2 focus:ring-[var(--sp-active)]"
            style={{ color: 'var(--sp-text)' }}
          />
        )}

        <div className="flex items-center justify-end gap-2.5">
          {req.kind !== 'alert' && !req.hideCancel && (
            <button
              type="button"
              onClick={handleCancel}
              className="glass-3d-btn min-h-[42px] rounded-2xl px-4 text-sm font-bold"
            >
              {req.cancelLabel ?? 'Vazgeç'}
            </button>
          )}
          <button
            type="button"
            onClick={handleConfirm}
            aria-label={req.confirmLabel ?? 'Kaydet'}
            title={req.confirmLabel ?? 'Kaydet'}
            className={`glass-3d-btn flex min-h-[44px] items-center justify-center gap-1.5 rounded-2xl text-sm font-extrabold ${
              req.diskIconOnly ? 'w-[56px] px-0' : 'px-5'
            } ${req.danger ? '' : 'glass-3d-btn-active'}`}
          >
            {req.diskIconOnly ? (
              <span
                aria-hidden="true"
                className="text-[22px] leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.38)]"
              >
                💾
              </span>
            ) : (
              <>
                <Check size={16} />
                {req.confirmLabel ?? 'Tamam'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

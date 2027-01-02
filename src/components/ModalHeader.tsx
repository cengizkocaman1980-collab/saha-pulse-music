import { X } from 'lucide-react';
import SahaPulseLogo from './SahaPulseLogo';

interface Props {
  title: string;
  onBack: () => void;
  helpOpen: boolean;
  onToggleHelp: () => void;
  onCloseHelp: () => void;
  helpTitle?: string;
  helpText: string;
  roundedTop?: boolean;
  onGoHome?: () => void;
  onOpenSettings?: () => void;
}

export default function ModalHeader({
  title,
  onBack,
  helpOpen,
  onToggleHelp,
  onCloseHelp,
  helpTitle,
  helpText,
  roundedTop = false,
  onGoHome,
  onOpenSettings,
}: Props) {
  return (
    <div className="flex-shrink-0">
      <header
        className={`glass-3d-topbar flex min-h-[58px] items-center justify-between gap-1 px-2 py-2 ${
          roundedTop ? 'rounded-t-3xl' : 'rounded-none'
        }`}
      >
        {/* Left: Filled triangle arrow 3D back button (never double) */}
        <button
          type="button"
          onClick={onBack}
          className="glass-3d-btn flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-xl"
          style={{ color: 'var(--sp-passive-contrast)' }}
          aria-label="Geri"
          title="Geri"
        >
          <svg
            viewBox="0 0 24 24"
            className="h-[18px] w-[18px] -translate-x-[1px]"
            aria-hidden="true"
          >
            <polygon points="16,5 6,12 16,19" fill="currentColor" />
          </svg>
        </button>

        {/* Center: Full unclipped Title — cleanly bounded between Back and Home buttons */}
        <h2
          className="min-w-0 flex-1 overflow-hidden text-ellipsis px-0.5 text-center text-[12.5px] font-extrabold leading-tight whitespace-nowrap sm:text-[15px]"
          style={{ color: 'var(--sp-frame-text)' }}
        >
          {title}
        </h2>

        {/* Compact textless Home + Settings buttons */}
        {(onGoHome || onOpenSettings) && (
          <div className="flex flex-shrink-0 items-center gap-1">
            {onGoHome && (
              <button
                type="button"
                onClick={onGoHome}
                className="glass-3d-btn flex h-[30px] w-[30px] flex-shrink-0 items-center justify-center rounded-xl text-[14px] leading-none"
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
                className="glass-3d-btn flex h-[30px] w-[30px] flex-shrink-0 items-center justify-center rounded-xl text-[14px] leading-none"
                aria-label="Ayarlar"
                title="Ayarlar"
              >
                <span aria-hidden="true">⚙️</span>
              </button>
            )}
          </div>
        )}

        {/* Right: Exact 56×52px 3D Saha Pulse Logo (toggles contextual help) */}
        <SahaPulseLogo
          onClick={onToggleHelp}
          ariaLabel={`${title} hakkında bilgi ${helpOpen ? 'kapat' : 'aç'}`}
          ariaExpanded={helpOpen}
          title={helpOpen ? 'Bilgi kutusunu kapat' : 'Bu ekran hakkında bilgi'}
          className={
            helpOpen
              ? 'ring-2 ring-[var(--sp-active-bright)] ring-offset-1 ring-offset-black/70'
              : ''
          }
        />
      </header>

      {/* Collapsible Contextual Info Box (always closed by default) */}
      {helpOpen && (
        <div
          className="help-box-enter px-3 pt-2.5 sm:px-4"
          role="region"
          aria-label={`${title} bilgi kutusu`}
        >
          <div className="glass-3d-card relative rounded-2xl py-3 pl-3.5 pr-10">
            {helpTitle && (
              <p
                className="mb-1 text-xs font-extrabold tracking-wide"
                style={{ color: 'var(--sp-active)' }}
              >
                {helpTitle}
              </p>
            )}
            <p
              className="text-xs leading-relaxed"
              style={{ color: 'var(--sp-surface-text)' }}
            >
              {helpText}
            </p>
            <button
              type="button"
              onClick={onCloseHelp}
              className="glass-3d-btn absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg"
              aria-label="Bilgi kutusunu kapat"
              title="Kapat"
            >
              <X size={14} strokeWidth={2.6} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

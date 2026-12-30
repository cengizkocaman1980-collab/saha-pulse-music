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
}: Props) {
  return (
    <div className="flex-shrink-0">
      <header
        className={`glass-3d-topbar flex min-h-[66px] items-center justify-between gap-2 px-3 py-2 ${
          roundedTop ? 'rounded-t-3xl' : ''
        }`}
      >
        {/* Left: Filled triangle arrow 3D back button (never double) */}
        <button
          type="button"
          onClick={onBack}
          className="glass-3d-btn flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl"
          style={{ color: 'var(--sp-passive-contrast)' }}
          aria-label="Geri"
          title="Geri"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 16 16"
            fill="currentColor"
            aria-hidden="true"
            className="block -translate-x-[1px]"
          >
            <path d="M12.2 2.2a1 1 0 0 1 0 11.6L12.2 13.8a1 1 0 0 1-1.52.85L2.4 9.05a1.25 1.25 0 0 1 0-2.1L10.68 1.35a1 1 0 0 1 1.52.85Z" />
          </svg>
        </button>

        {/* Center: Title (zero ellipsis truncation) */}
        <h2
          className="min-w-0 flex-1 px-1 text-center text-[15px] font-extrabold leading-tight sm:text-[17px]"
          style={{ color: 'var(--sp-frame-text)' }}
        >
          {title}
        </h2>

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

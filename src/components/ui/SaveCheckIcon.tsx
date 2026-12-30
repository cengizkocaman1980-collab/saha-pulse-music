interface Props {
  size?: number;
  className?: string;
}

/**
 * Clean minimal monochrome Save / Confirm line SVG icon (no retro floppy disk).
 * Uses `currentColor` so contrast adapts automatically to --sp-passive.
 */
export default function SaveCheckIcon({ size = 18, className = '' }: Props) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M5 12.5l4.5 4.5L19 7.5" />
      <path d="M6 20h12" />
    </svg>
  );
}

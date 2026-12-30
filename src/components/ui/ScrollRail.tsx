import { useCallback, useEffect, useState } from 'react';

interface Props {
  containerRef: React.RefObject<HTMLDivElement>;
  hidden?: boolean;
  itemCount: number;
}

/**
 * Right-edge flush vertical navigation rail (▲ / ▼) for long song & playlist lists.
 * Auto-hides when list is short or any modal/sheet is open.
 */
export default function ScrollRail({ containerRef, hidden = false, itemCount }: Props) {
  const [scrollable, setScrollable] = useState(false);

  const checkScrollable = useCallback(() => {
    const el = containerRef.current;
    if (!el) {
      setScrollable(false);
      return;
    }
    setScrollable(el.scrollHeight > el.clientHeight + 24);
  }, [containerRef]);

  useEffect(() => {
    checkScrollable();
    const el = containerRef.current;
    if (!el) return;

    const ro = new ResizeObserver(() => checkScrollable());
    ro.observe(el);
    window.addEventListener('resize', checkScrollable);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', checkScrollable);
    };
  }, [containerRef, checkScrollable, itemCount, hidden]);

  if (hidden || !scrollable) return null;

  const scrollStep = (dir: -1 | 1) => {
    const el = containerRef.current;
    if (!el) return;
    const distance = Math.max(220, Math.round(el.clientHeight * 0.72));
    el.scrollBy({ top: dir * distance, behavior: 'smooth' });
  };

  return (
    <div
      className="sp-scroll-rail fixed right-0 z-20 flex flex-col gap-1"
      style={{
        top: '56%',
        transform: 'translateY(-50%)',
        width: '21px',
      }}
      aria-label="Liste hızlı kaydırma"
    >
      <button
        type="button"
        onClick={() => scrollStep(-1)}
        className="glass-3d-btn flex h-[46px] w-[21px] items-center justify-center p-0"
        style={{
          borderRadius: '10px 0 0 10px',
          borderRight: 'none',
        }}
        aria-label="Yukarı kaydır"
        title="Yukarı"
      >
        <svg width="9" height="9" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true">
          <path d="M5 1.5L9.2 8.2H0.8L5 1.5Z" />
        </svg>
      </button>
      <button
        type="button"
        onClick={() => scrollStep(1)}
        className="glass-3d-btn flex h-[46px] w-[21px] items-center justify-center p-0"
        style={{
          borderRadius: '10px 0 0 10px',
          borderRight: 'none',
        }}
        aria-label="Aşağı kaydır"
        title="Aşağı"
      >
        <svg width="9" height="9" viewBox="0 0 10 10" fill="currentColor" aria-hidden="true">
          <path d="M5 8.5L0.8 1.8H9.2L5 8.5Z" />
        </svg>
      </button>
    </div>
  );
}

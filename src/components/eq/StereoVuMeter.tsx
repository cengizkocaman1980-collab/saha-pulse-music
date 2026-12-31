import { useEffect, useRef } from 'react';

interface StereoVuMeterProps {
  getStereoAnalysers: () => { left: AnalyserNode | null; right: AnalyserNode | null };
  isPlaying: boolean;
  disabled?: boolean;
}

const SEGMENTS = 16;

function computeRmsLevel(analyser: AnalyserNode | null, buf: Uint8Array<ArrayBuffer>): number {
  if (!analyser) return 0;
  analyser.getByteTimeDomainData(buf);
  let sum = 0;
  for (let i = 0; i < buf.length; i++) {
    const v = (buf[i] - 128) / 128;
    sum += v * v;
  }
  const rms = Math.sqrt(sum / buf.length);
  return Math.min(1, rms * 2.9);
}

export default function StereoVuMeter({
  getStereoAnalysers,
  isPlaying,
  disabled = false,
}: StereoVuMeterProps) {
  const leftRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const rightRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    const paint = (refs: Array<HTMLSpanElement | null>, level: number) => {
      const litCount = Math.round(level * SEGMENTS);
      for (let i = 0; i < SEGMENTS; i++) {
        const el = refs[i];
        if (!el) continue;
        const lit = i < litCount && !disabled;
        const ratio = i / (SEGMENTS - 1);
        const onColor =
          ratio >= 0.82 ? '#ef4444' : ratio >= 0.58 ? '#facc15' : '#22c55e';
        el.style.backgroundColor = lit ? onColor : 'rgba(148, 163, 184, 0.22)';
        el.style.boxShadow = lit ? `0 0 6px ${onColor}` : 'none';
      }
    };

    if (!isPlaying || disabled) {
      paint(leftRefs.current, 0);
      paint(rightRefs.current, 0);
      return;
    }

    let rafId = 0;
    const leftBuf = new Uint8Array(new ArrayBuffer(128));
    const rightBuf = new Uint8Array(new ArrayBuffer(128));
    let smoothL = 0;
    let smoothR = 0;

    const tick = () => {
      const { left, right } = getStereoAnalysers();
      const rawL = computeRmsLevel(left, leftBuf);
      const rawR = computeRmsLevel(right, rightBuf);
      smoothL = rawL > smoothL ? rawL : smoothL * 0.82 + rawL * 0.18;
      smoothR = rawR > smoothR ? rawR : smoothR * 0.82 + rawR * 0.18;
      paint(leftRefs.current, smoothL);
      paint(rightRefs.current, smoothR);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [disabled, getStereoAnalysers, isPlaying]);

  return (
    <div className="sp-console-inset flex w-full flex-col gap-1.5 rounded-2xl px-3 py-2">
      {[
        { label: 'Sol / L', refs: leftRefs },
        { label: 'Sağ / R', refs: rightRefs },
      ].map((row) => (
        <div key={row.label} className="flex items-center gap-2">
          <span
            className="w-[46px] flex-shrink-0 text-[10px] font-extrabold tracking-tight"
            style={{ color: 'var(--sp-surface-text)' }}
          >
            {row.label}
          </span>
          <div className="flex flex-1 items-center gap-[3px]">
            {Array.from({ length: SEGMENTS }).map((_, i) => (
              <span
                key={i}
                ref={(el) => {
                  row.refs.current[i] = el;
                }}
                className="h-[10px] flex-1 rounded-[3px] transition-colors duration-75"
                style={{ backgroundColor: 'rgba(148, 163, 184, 0.22)' }}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

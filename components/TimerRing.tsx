'use client';

import { useEffect, useState } from 'react';

interface TimerRingProps {
  endsAtMs: number | null;
  durationSec: number;
  serverOffsetMs: number;
  size?: number;
}

export function TimerRing({
  endsAtMs,
  durationSec,
  serverOffsetMs,
  size = 84,
}: TimerRingProps) {
  const [remainingMs, setRemainingMs] = useState(durationSec * 1000);

  useEffect(() => {
    if (!endsAtMs) return;

    let rafId = 0;
    const tick = () => {
      const serverNow = Date.now() + serverOffsetMs;
      const left = Math.max(0, endsAtMs - serverNow);
      setRemainingMs(left);
      if (left > 0) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [endsAtMs, serverOffsetMs]);

  const effectiveRemainingMs = endsAtMs ? remainingMs : 0;
  const totalMs = Math.max(1000, durationSec * 1000);
  const ratio = Math.max(0, Math.min(1, effectiveRemainingMs / totalMs));
  const secondsDisplay = Math.ceil(effectiveRemainingMs / 1000);
  const strokeWidth = Math.max(5, Math.round(size * 0.09));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  const urgent = secondsDisplay <= 4 && endsAtMs !== null;
  const strokeColor = urgent ? '#E11D48' : ratio < 0.45 ? '#D97706' : '#2563EB';

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
      aria-live="off"
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
        />
      </svg>
      <span
        className={`absolute font-mono font-bold tabular-nums ${
          urgent ? 'text-[#E11D48]' : 'text-slate-900 dark:text-white'
        }`}
        style={{ fontSize: Math.round(size * 0.3) }}
      >
        {secondsDisplay}
      </span>
    </div>
  );
}

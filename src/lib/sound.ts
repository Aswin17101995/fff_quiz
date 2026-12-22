'use client';

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainValue = 0.08,
  delaySec = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;
  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

export function playSound(
  effect: 'tick' | 'go' | 'select' | 'lock' | 'correct' | 'wrong' | 'podium',
  muted: boolean
): void {
  if (muted) return;
  switch (effect) {
    case 'tick':
      playTone(520, 0.08, 'triangle', 0.05);
      break;
    case 'go':
      playTone(660, 0.14, 'triangle', 0.07, 0);
      playTone(880, 0.24, 'triangle', 0.08, 0.08);
      break;
    case 'select':
      playTone(587.33, 0.07, 'sine', 0.06);
      break;
    case 'lock':
      playTone(392, 0.15, 'triangle', 0.07, 0);
      playTone(293.66, 0.2, 'triangle', 0.06, 0.1);
      break;
    case 'correct':
      playTone(523.25, 0.14, 'triangle', 0.08, 0);
      playTone(659.25, 0.16, 'triangle', 0.08, 0.09);
      playTone(783.99, 0.26, 'triangle', 0.09, 0.18);
      break;
    case 'wrong':
      playTone(220, 0.18, 'sawtooth', 0.04, 0);
      playTone(174.61, 0.25, 'sawtooth', 0.035, 0.12);
      break;
    case 'podium':
      playTone(523.25, 0.2, 'triangle', 0.07, 0);
      playTone(659.25, 0.2, 'triangle', 0.07, 0.12);
      playTone(783.99, 0.22, 'triangle', 0.08, 0.24);
      playTone(1046.5, 0.45, 'triangle', 0.09, 0.36);
      break;
  }
}

import type { BuzzerSoundId } from '../types';

let audioCtx: AudioContext | null = null;
let speechTimer: ReturnType<typeof setTimeout> | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && (audioCtx.state === 'suspended' || (audioCtx.state as string) === 'interrupted')) {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio(): void {
  const ctx = getCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended' || (ctx.state as string) === 'interrupted') {
    ctx.resume().catch(() => {});
  }
}

export function playBuzzerSound(sound: BuzzerSoundId): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const tone = (
    freq: number,
    start: number,
    dur: number,
    type: OscillatorType = 'sine',
    gainVal = 0.25,
    endFreq?: number
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
    }
    gain.gain.setValueAtTime(gainVal, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur);
  };

  if (sound === 'ding') {
    tone(880, now, 0.28, 'sine', 0.3);
    tone(1318.5, now + 0.05, 0.35, 'triangle', 0.22);
  } else if (sound === 'airhorn') {
    tone(392, now, 0.45, 'sawtooth', 0.16);
    tone(493.88, now, 0.45, 'sawtooth', 0.14);
    tone(587.33, now, 0.45, 'sawtooth', 0.12);
  } else if (sound === 'laser') {
    tone(1200, now, 0.22, 'sawtooth', 0.22, 220);
  } else if (sound === 'bell') {
    tone(660, now, 0.5, 'sine', 0.28);
    tone(1320, now, 0.3, 'sine', 0.15);
    tone(1980, now + 0.02, 0.22, 'sine', 0.1);
  } else if (sound === 'fanfare') {
    tone(523.25, now, 0.14, 'triangle', 0.24);
    tone(659.25, now + 0.12, 0.14, 'triangle', 0.24);
    tone(783.99, now + 0.24, 0.14, 'triangle', 0.24);
    tone(1046.5, now + 0.36, 0.38, 'triangle', 0.28);
  }
}

export function playErrorBuzz(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(160, now);
  osc.frequency.linearRampToValueAtTime(110, now + 0.22);
  gain.gain.setValueAtTime(0.2, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.24);
}

export function playSuccessChime(): void {
  playBuzzerSound('fanfare');
}

export function vibratePhone(pattern: number | number[] = 40): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore unsupported
    }
  }
}

export function stopSpeech(): void {
  if (speechTimer) {
    clearTimeout(speechTimer);
    speechTimer = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore speech synthesis restrictions
    }
  }
}

export function speakHostLine(text: string, muted = false): void {
  if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    if (speechTimer) {
      clearTimeout(speechTimer);
      speechTimer = null;
    }
    const synth = window.speechSynthesis;
    const wasBusy = synth.speaking || synth.pending;
    const speakNow = () => {
      try {
        const utter = new SpeechSynthesisUtterance(text);
        utter.rate = 1.02;
        utter.pitch = 1.05;
        synth.speak(utter);
      } catch {
        // ignore speech synthesis restrictions
      }
    };
    if (wasBusy) {
      synth.cancel();
      speechTimer = setTimeout(() => {
        speechTimer = null;
        speakNow();
      }, 40);
    } else {
      speakNow();
    }
  } catch {
    // ignore speech synthesis restrictions
  }
}

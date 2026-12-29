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

/**
 * Synchronized ~1.85s studio logo-construction sound for Wooplio TV Splash Screen.
 * Returns true if AudioContext was running (played immediately), false if blocked by autoplay policy.
 */
export function playWooplioIntroSound(): boolean {
  const ctx = getCtx();
  if (!ctx) return false;
  if (ctx.state !== 'running') {
    ctx.resume().catch(() => {});
    return false;
  }

  const now = ctx.currentTime + 0.02;

  const master = ctx.createGain();
  master.gain.setValueAtTime(0.85, now);
  master.connect(ctx.destination);

  const playNote = (
    freq: number,
    startOffset: number,
    dur: number,
    type: OscillatorType,
    peakGain: number,
    endFreq?: number,
    attack = 0.015
  ) => {
    const t0 = now + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(peakGain, t0 + attack);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  };

  // 1. Warm cinema sub-swell as the squircle bezel materializes (0.00s - 0.55s)
  playNote(110, 0.0, 0.55, 'sine', 0.16, 130.81, 0.14);
  playNote(220, 0.04, 0.45, 'triangle', 0.05, 261.63, 0.12);

  // 2. Three ascending geometric plucks as the W arms construct (0.18s, 0.38s, 0.58s)
  playNote(261.63, 0.18, 0.28, 'triangle', 0.18); // C4
  playNote(329.63, 0.38, 0.28, 'triangle', 0.19); // E4
  playNote(392.0, 0.58, 0.32, 'triangle', 0.2);   // G4

  // 3. Mint heartbeat pulse wave laser-trace glide (0.72s - 1.18s)
  playNote(523.25, 0.72, 0.42, 'sine', 0.11, 1046.5, 0.06);
  playNote(783.99, 0.80, 0.34, 'triangle', 0.06, 1318.5, 0.05);

  // 4. Tactile gamepad D-pad pod snap-in (0.98s)
  playNote(440, 0.98, 0.11, 'sine', 0.17, 880, 0.006);

  // 5. Three crystalline sparkle twinkles (1.24s, 1.36s, 1.48s)
  playNote(987.77, 1.24, 0.32, 'sine', 0.12, undefined, 0.008);  // B5
  playNote(1174.66, 1.36, 0.34, 'sine', 0.12, undefined, 0.008); // D6
  playNote(1318.51, 1.48, 0.44, 'sine', 0.14, undefined, 0.008); // E6

  // 6. Signature Wooplio warm Major-9th studio bloom chord (1.26s - 2.15s)
  playNote(130.81, 1.26, 0.92, 'sine', 0.15, undefined, 0.06);     // C3 bass
  playNote(261.63, 1.26, 0.88, 'triangle', 0.09, undefined, 0.06); // C4
  playNote(392.0, 1.28, 0.84, 'sine', 0.08, undefined, 0.06);      // G4
  playNote(493.88, 1.30, 0.82, 'sine', 0.07, undefined, 0.06);     // B4
  playNote(587.33, 1.32, 0.80, 'sine', 0.06, undefined, 0.06);     // D5
  playNote(659.25, 1.34, 0.82, 'sine', 0.08, undefined, 0.06);     // E5

  return true;
}

export function playEnterHubChime(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + 0.01;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, idx) => {
    const t0 = now + idx * 0.055;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.001, t0);
    gain.gain.linearRampToValueAtTime(0.16, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.34);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.36);
  });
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

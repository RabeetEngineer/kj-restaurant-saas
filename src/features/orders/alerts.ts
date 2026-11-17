/**
 * Kitchen alert sound, generated with the Web Audio API (no audio assets).
 * Browsers only allow audio after a user gesture, so the AudioContext is
 * created/resumed from the "Enable sound" button click.
 */
let audioCtx: AudioContext | null = null;

type AudioWindow = Window & { webkitAudioContext?: typeof AudioContext };

export function unlockAlertAudio(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (!audioCtx) {
      const Ctor = window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
      if (!Ctor) return false;
      audioCtx = new Ctor();
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume();
    }
    return true;
  } catch {
    return false;
  }
}

function tone(ctx: AudioContext, freq: number, start: number, duration: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(0.35, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

/** Three-note "new ticket" chime. Returns false when audio is locked/unavailable. */
export function playNewTicketChime(): boolean {
  if (!audioCtx || audioCtx.state !== 'running') return false;
  const t = audioCtx.currentTime;
  tone(audioCtx, 880, t, 0.18);
  tone(audioCtx, 1175, t + 0.2, 0.18);
  tone(audioCtx, 1568, t + 0.4, 0.32);
  return true;
}

/** Short low double-beep used when a ticket turns late. */
export function playLateWarning(): boolean {
  if (!audioCtx || audioCtx.state !== 'running') return false;
  const t = audioCtx.currentTime;
  tone(audioCtx, 330, t, 0.2);
  tone(audioCtx, 330, t + 0.3, 0.2);
  return true;
}

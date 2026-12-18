// Zero-dependency Web Audio API romantic ambient pad & pentatonic chimes

const CHORD_FREQS = [174.61, 220.0, 261.63, 329.63, 392.0]; // Fmaj9 pad: F3 A3 C4 E4 G4
const CHIME_SCALE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]; // C5 D5 E5 G5 A5 C6

export interface Soundscape {
  isEnabled: () => boolean;
  toggle: () => boolean;
  playChime: (step?: number) => void;
  dispose: () => void;
}

export function createSoundscape(): Soundscape {
  let ctx: AudioContext | null = null;
  let master: GainNode | null = null;
  let enabled = false;
  let padStarted = false;
  const oscillators: OscillatorNode[] = [];

  function ensureContext() {
    if (ctx) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    ctx = new AudioCtx();
    master = ctx.createGain();
    master.gain.value = 0.0;
    master.connect(ctx.destination);
  }

  function startPad() {
    if (!ctx || !master || padStarted) return;
    padStarted = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 540;
    filter.Q.value = 0.7;

    const padGain = ctx.createGain();
    padGain.gain.value = 0.14;
    filter.connect(padGain);
    padGain.connect(master);

    // Slow breath LFO on filter cutoff
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();
    oscillators.push(lfo);

    CHORD_FREQS.forEach((freq, idx) => {
      if (!ctx) return;
      const osc = ctx.createOscillator();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = freq;
      osc.detune.value = (idx - 2) * 3.5;

      const voiceGain = ctx.createGain();
      voiceGain.gain.value = 1 / CHORD_FREQS.length;
      osc.connect(voiceGain);
      voiceGain.connect(filter);
      osc.start();
      oscillators.push(osc);
    });
  }

  function toggle(): boolean {
    ensureContext();
    if (!ctx || !master) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => undefined);
    }
    startPad();
    enabled = !enabled;
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setTargetAtTime(enabled ? 0.55 : 0.0, now, 0.35);
    if (enabled) playChime(2);
    return enabled;
  }

  function playChime(step?: number) {
    if (!enabled || !ctx || !master) return;
    const now = ctx.currentTime;
    const idx = step !== undefined ? Math.abs(step) % CHIME_SCALE.length : Math.floor(Math.random() * CHIME_SCALE.length);
    const freq = CHIME_SCALE[idx];

    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2.0, now);

    const overGain = ctx.createGain();
    overGain.gain.value = 0.14;

    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(0.16, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.85);

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(master);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + 1.9);
    overtone.stop(now + 1.9);
  }

  function dispose() {
    oscillators.forEach((o) => {
      try { o.stop(); } catch { /* ignore */ }
    });
    if (ctx) {
      ctx.close().catch(() => undefined);
    }
  }

  return {
    isEnabled: () => enabled,
    toggle,
    playChime,
    dispose,
  };
}

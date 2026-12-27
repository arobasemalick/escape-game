// All the sounds of the game. Rain and effects are computed; only the piano is a recording (see CREDITS.md).
// Browsers refuse to play anything before the first click: call start() from a click.

const MUSIC_FILE = '/audio/gnossienne-1.ogg';
/** Above 1 for the music: the recording is very quiet, and the rain would cover it. */
const LEVELS = { rain: 0.035, music: 1.6, effects: 0.6 } as const;

/** Random values: a hiss that contains every pitch, from which filters carve the other noises. */
function createNoise(context: BaseAudioContext, seconds: number): AudioBuffer {
  const buffer = context.createBuffer(2, Math.ceil(seconds * context.sampleRate), context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = buffer.getChannelData(channel);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function createGain(context: BaseAudioContext, value: number, output: AudioNode): GainNode {
  const gain = context.createGain();
  gain.gain.value = value;
  gain.connect(output);
  return gain;
}

/** Steady rain behind a window: a hiss without its lowest and highest pitches. */
export function startRain(context: BaseAudioContext, output: AudioNode) {
  const source = context.createBufferSource();
  source.buffer = createNoise(context, 5);
  source.loop = true;
  const low = new BiquadFilterNode(context, { type: 'highpass', frequency: 350 });
  const high = new BiquadFilterNode(context, { type: 'lowpass', frequency: 1800, Q: 0.3 });
  // Slow gusts: the volume drifts up and down every fourteen seconds.
  const gusts = createGain(context, 1, output);
  const drift = new OscillatorNode(context, { frequency: 1 / 14 });
  const depth = new GainNode(context, { gain: 0.25 });
  drift.connect(depth).connect(gusts.gain);
  source.connect(low).connect(high).connect(gusts);
  source.start();
  drift.start();
}

/** Short sounds, played on demand. */
export function createEffects(context: BaseAudioContext, output: AudioNode) {
  const noise = createNoise(context, 0.5);

  /** Volume that jumps to its peak, then fades out like something struck. */
  const strike = (delay: number, peak: number, seconds: number) => {
    const start = context.currentTime + delay;
    const envelope = createGain(context, 0, output);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(peak, start + 0.004);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    return { start, stop: start + seconds, envelope };
  };
  const tone = (frequency: number, delay: number, peak: number, seconds: number, endFrequency = frequency) => {
    const { start, stop, envelope } = strike(delay, peak, seconds);
    const oscillator = new OscillatorNode(context, { frequency });
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(endFrequency, stop);
    oscillator.connect(envelope);
    oscillator.start(start);
    oscillator.stop(stop);
  };
  const click = (frequency: number, delay: number, peak: number, seconds: number) => {
    const { start, stop, envelope } = strike(delay, peak, seconds);
    const source = new AudioBufferSourceNode(context, { buffer: noise });
    source.connect(new BiquadFilterNode(context, { type: 'bandpass', frequency, Q: 2 })).connect(envelope);
    source.start(start);
    source.stop(stop);
  };

  return {
    /** A dial clicks into its next notch. */
    turn() {
      click(2600, 0, 0.8, 0.04);
      tone(1250, 0, 0.06, 0.09);
      click(1500, 0.11, 0.55, 0.05);
    },
    /** The lock does not give way: two dull knocks, never harsh. */
    refuse() {
      for (const delay of [0, 0.17]) {
        tone(130, delay, 0.6, 0.22, 65);
        click(420, delay, 0.5, 0.07);
      }
    },
    /** The latch, the doors, then a rising chime in the key of the piano piece. */
    open() {
      click(1100, 0, 0.8, 0.06);
      tone(170, 0, 0.45, 0.2, 80);
      const notes = [349.23, 415.3, 523.25, 698.46]; // F, A flat, C, F
      notes.forEach((frequency, i) => {
        const delay = 0.35 + i * 0.2;
        tone(frequency, delay, 0.2, 2.6);
        tone(frequency * 2.76, delay, 0.035, 0.9); // the metallic edge of a small bell
      });
    },
  };
}

export type Effect = keyof ReturnType<typeof createEffects>;

export function createSound() {
  let context: AudioContext | undefined;
  let master: GainNode | undefined;
  let effects: ReturnType<typeof createEffects> | undefined;
  let muted = false;

  return {
    start() {
      if (context) return;
      context = new AudioContext();
      master = createGain(context, 0, context.destination);
      // Everything fades in: silence is never broken abruptly.
      master.gain.linearRampToValueAtTime(1, context.currentTime + 2);
      startRain(context, createGain(context, LEVELS.rain, master));
      effects = createEffects(context, createGain(context, LEVELS.effects, master));

      const music = document.body.appendChild(new Audio(MUSIC_FILE));
      music.loop = true;
      context.createMediaElementSource(music).connect(createGain(context, LEVELS.music, master));
      // The game stays playable without music.
      music.play().catch((error: unknown) => console.warn('Music could not start', error));
    },
    play(effect: Effect) {
      effects?.[effect]();
    },
    /** Returns true when the sound is now off. */
    toggle(): boolean {
      muted = !muted;
      if (context && master) {
        master.gain.cancelScheduledValues(context.currentTime);
        master.gain.setTargetAtTime(muted ? 0 : 1, context.currentTime, 0.05);
      }
      return muted;
    },
  };
}

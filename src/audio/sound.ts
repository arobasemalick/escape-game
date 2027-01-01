// All the sounds of the game. Rain and effects are computed; only the piano is recorded (see CREDITS.md).
// Browsers refuse to play anything before the first click: call start() from a click.

import type { Ambience } from '../game/story.ts';
import { PIECES, nextPiece } from './music.ts';

/** Volumes, to adjust by ear on /sounds.html. Each piece of music has its own, in music.ts. */
export const LEVELS = { rain: 0.035, wind: 0.2, fire: 0.12, effects: 0.6 } as const;

/** Seconds: the music fades out in FADE; a SILENCE separates two pieces. */
const FADE = 1.5;
const SILENCE = 4;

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

/** Wind around a house: the same hiss, reduced to a low whistle that slowly slides up and down. */
export function startWind(context: BaseAudioContext, output: AudioNode) {
  const source = context.createBufferSource();
  source.buffer = createNoise(context, 7);
  source.loop = true;
  const whistle = new BiquadFilterNode(context, { type: 'bandpass', frequency: 380, Q: 3 });
  const gusts = createGain(context, 0.6, output);
  source.connect(whistle).connect(gusts);
  source.start();
  // Two rhythms that never fall together, so that the ear finds no loop.
  for (const [seconds, target, amount] of [[11, whistle.frequency, 160], [17, gusts.gain, 0.4]] as const) {
    const drift = new OscillatorNode(context, { frequency: 1 / seconds });
    drift.connect(new GainNode(context, { gain: amount })).connect(target);
    drift.start();
  }
}

/** A log fire: a low rumble, and crackles at random moments. */
export function startFire(context: BaseAudioContext, output: AudioNode) {
  const seconds = 12;
  const buffer = context.createBuffer(1, seconds * context.sampleRate, context.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let crackle = 0; crackle < seconds * 9; crackle++) {
    const start = Math.floor(Math.random() * (samples.length - 2000));
    const peak = 0.15 + 0.85 * Math.random() ** 4; // many small ones, a few loud ones
    const length = 60 + Math.random() * 500;
    for (let i = 0; i < length * 4; i++) samples[start + i] = (samples[start + i] ?? 0) + peak * (Math.random() * 2 - 1) * Math.exp(-i / length);
  }
  const crackles = new AudioBufferSourceNode(context, { buffer, loop: true });
  crackles.connect(new BiquadFilterNode(context, { type: 'highpass', frequency: 900 })).connect(output);
  crackles.start();
  const rumble = new AudioBufferSourceNode(context, { buffer: createNoise(context, 5), loop: true });
  rumble.connect(new BiquadFilterNode(context, { type: 'lowpass', frequency: 160 })).connect(createGain(context, 0.5, output));
  rumble.start();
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
    /** A key pressed: one light tap. */
    press() {
      click(1900, 0, 0.9, 0.04);
      tone(420, 0, 0.12, 0.08, 300);
    },
    /** A sheet of paper: a soft brush, then a softer one. */
    page() {
      click(3400, 0, 0.55, 0.16);
      click(2300, 0.09, 0.6, 0.24);
    },
    /** A hint: two small notes, like someone clearing their throat politely. */
    hint() {
      tone(698.46, 0, 0.12, 0.9);
      tone(1046.5, 0.13, 0.1, 1.2);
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
    /** The end of the game: the same chime, slower and wider, that settles on a full chord. */
    finish() {
      const notes = [174.61, 261.63, 349.23, 440, 523.25, 698.46, 880]; // F major: the light version of the key
      notes.forEach((frequency, i) => {
        const delay = i * 0.24;
        tone(frequency, delay, 0.15, 5 - delay);
        tone(frequency * 2.76, delay, 0.02, 1.2);
      });
    },
  };
}

export type Effect = keyof ReturnType<typeof createEffects>;

export const AMBIENCES: Readonly<Record<Ambience, (context: BaseAudioContext, output: AudioNode) => void>> = {
  rain: startRain, wind: startWind, fire: startFire,
};

/** The chimes have their own key: the music steps back while they ring. */
const CHIME_SECONDS: Partial<Record<Effect, number>> = { open: 3, finish: 5 };

/** One piece after another, with a short silence in between. */
function createMusic(context: AudioContext, output: AudioNode) {
  const player = document.body.appendChild(new Audio());
  const volume = createGain(context, 0, output);
  context.createMediaElementSource(player).connect(volume);
  let current: number | undefined;
  let place: 1 | 2 | 3 = 1;
  let timer: number | undefined;

  function playNext(delay: number) {
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      current = nextPiece(current, place);
      const piece = PIECES[current];
      if (!piece) return;
      volume.gain.cancelScheduledValues(context.currentTime);
      volume.gain.setValueAtTime(piece.gain, context.currentTime);
      player.src = `${import.meta.env.BASE_URL}audio/${piece.file}`;
      // The game stays playable without music.
      player.play().catch((error: unknown) => console.warn('Music could not start', error));
    }, delay * 1000);
  }
  player.addEventListener('ended', () => playNext(SILENCE));

  return {
    /** Another place, another piece. */
    enter(newPlace: 1 | 2 | 3) {
      place = newPlace;
      volume.gain.setTargetAtTime(0, context.currentTime, FADE / 4);
      playNext(current === undefined ? 0 : FADE);
    },
  };
}

export function createSound() {
  let game: ReturnType<typeof createGame> | undefined;
  let muted = false;

  function createGame() {
    const context = new AudioContext();
    const master = createGain(context, 0, context.destination);
    // Everything fades in: silence is never broken abruptly.
    master.gain.linearRampToValueAtTime(muted ? 0 : 1, context.currentTime + 2);
    const musicLevel = createGain(context, 1, master);
    return {
      context, master, musicLevel,
      music: createMusic(context, musicLevel),
      effects: createEffects(context, createGain(context, LEVELS.effects, master)),
      ambiences: new Map<Ambience, GainNode>(),
    };
  }

  /** Brings in the background noises of this list, and fades out the others. */
  function setAmbiences(wanted: readonly Ambience[]) {
    if (!game) return;
    const { context, master, ambiences } = game;
    for (const name of wanted) {
      if (ambiences.has(name)) continue;
      const gain = createGain(context, 0, master);
      AMBIENCES[name](context, gain);
      ambiences.set(name, gain);
    }
    for (const [name, gain] of ambiences) {
      gain.gain.setTargetAtTime(wanted.includes(name) ? LEVELS[name] : 0, context.currentTime, 0.8);
    }
  }

  return {
    /** Starts the sound, or changes its mood. The first call must come from a click. */
    enter(place: 1 | 2 | 3, ambiences: readonly Ambience[]) {
      game ??= createGame();
      game.music.enter(place);
      setAmbiences(ambiences);
    },
    setAmbiences,
    play(effect: Effect) {
      if (!game) return;
      const { context, effects, musicLevel } = game;
      effects[effect]();
      const seconds = CHIME_SECONDS[effect];
      if (!seconds) return;
      musicLevel.gain.cancelScheduledValues(context.currentTime);
      musicLevel.gain.setTargetAtTime(0.15, context.currentTime, 0.1);
      musicLevel.gain.setTargetAtTime(1, context.currentTime + seconds, 0.7);
    },
    /** Returns true when the sound is now off. */
    toggle(): boolean {
      muted = !muted;
      if (game) {
        game.master.gain.cancelScheduledValues(game.context.currentTime);
        game.master.gain.setTargetAtTime(muted ? 0 : 1, game.context.currentTime, 0.05);
      }
      return muted;
    },
  };
}

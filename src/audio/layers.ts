/**
 * The town's sound, played as layers that each cross-fade to the level they
 * are given (src/story/sound.ts says which are alive and how near she is).
 * The wind, the far-off bell, the ticking watch and the bees are made here in
 * code; the birdsong and the six recorded layers play from files, and only
 * from files that `available.json` lists: a missing one is never asked for,
 * and stays silent. Every layer goes through the master gain in sound.ts, so
 * mute silences them all. Nothing is built until the first press makes the
 * audio context; any failure leaves that layer, or all of them, silent.
 */
import { availableAudio } from '../art/loader';
import { BELL_MAX, BELL_MIN, LAYER_FADE, LAYER_LEVEL, SOUND_TICK } from '../config';
import type { LayerId } from '../story/sound';
import { onAudioReady } from './sound';
import { DEBUG } from '../debug';

const LAYERS: LayerId[] = ['birds', 'wind', 'fiddle', 'needles', 'singing', 'murmur', 'ticking', 'bees', 'water', 'cat', 'bell'];
const RECORDED: LayerId[] = ['fiddle', 'needles', 'singing', 'murmur', 'water', 'cat'];   // played from `audio/<id>.mp3`

const BIRDS_FILE = 'ambient.mp3';
// The file is 45 s of sound that repeats, plus its first second again on the end. Looping a
// 45 s stretch well inside it is exact to the sample, whatever padding the MP3 encoder added.
const BIRDS_LOOP_START = 0.5;
const BIRDS_LOOP_SECONDS = 45;

const SETTLE = 0.0005;     // a level this close to the one already set is left alone

let ac: AudioContext | null = null;
const gains = new Map<LayerId, GainNode>();
const wanted = new Map<LayerId, number>(LAYERS.map(id => [id, 0]));
const applied = new Map<LayerId, number>();
let nextBell = Infinity;
let clock = SOUND_TICK;    // the first tick sets the layers at once
let logged: Partial<Record<LayerId, number>> = {};

onAudioReady(build);

/**
 * Each layer to its level, 0 to 1, cross-fading there over LAYER_FADE
 * seconds; a layer left out goes silent. Safe to call before any press: the
 * levels are kept until the sound is unlocked.
 */
export function setLayers(levels: Partial<Record<LayerId, number>>): void {
  try {
    for (const id of LAYERS) wanted.set(id, Math.min(1, Math.max(0, levels[id] ?? 0)));
    if (DEBUG) logLevels();
    apply();
  } catch {
    // The layers could not be set: the game goes on as it sounds now.
  }
}

/** Call every frame with `dt`: sets the layers from `levels()` ten times a second. */
export function tickLayers(dt: number, levels: () => Partial<Record<LayerId, number>>): void {
  clock += dt;
  if (clock < SOUND_TICK) return;
  clock = 0;
  setLayers(levels());
}

/** DEVELOPMENT ONLY (`?debug`): the levels, whenever one of them has moved. */
function logLevels(): void {
  const now: Partial<Record<LayerId, number>> = {};
  let moved = false;
  for (const id of LAYERS) {
    const v = Math.round((wanted.get(id) ?? 0) * 100) / 100;
    if (v > 0) now[id] = v;
    if (v !== (logged[id] ?? 0)) moved = true;
  }
  if (!moved) return;
  logged = now;
  console.debug('setLayers', now);
}

/**
 * Moves every layer's gain towards what is wanted, and rings the bell when it
 * is due. While the bell is not wanted its next strike keeps moving on, so
 * when a new town brings it back the first comes after a whole wait.
 */
function apply(): void {
  if (!ac) return;
  const now = ac.currentTime;
  for (const id of LAYERS) {
    const gain = gains.get(id), target = (wanted.get(id) ?? 0) * LAYER_LEVEL[id];
    const was = applied.get(id) ?? 0;
    if (!gain || (Math.abs(target - was) < SETTLE && !(target === 0 && was > 0))) continue;   // a layer gone is always taken right down to 0
    applied.set(id, target);
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(target, now, LAYER_FADE / 3);   // smooth from wherever it is: about there in LAYER_FADE
  }
  if ((wanted.get('bell') ?? 0) <= 0) {
    if (nextBell < now + BELL_MIN) nextBell = now + bellGap();
  } else if (ac.state === 'running' && now >= nextBell) {
    strikeBell(ac, gains.get('bell'));
    nextBell = now + bellGap();
  }
}

const bellGap = () => BELL_MIN + Math.random() * (BELL_MAX - BELL_MIN);

/** Every layer's gain, silent, into the master; then the made layers, then the recorded ones as their files arrive. */
function build(context: AudioContext, master: GainNode): void {
  try {
    for (const id of LAYERS) {
      const g = context.createGain();
      g.gain.value = 0;
      g.connect(master);
      gains.set(id, g);
    }
    ac = context;
  } catch {
    gains.clear();
    return;                      // no layers this visit; the rest of the sound goes on
  }
  nextBell = context.currentTime + bellGap();
  for (const make of [makeWind, makeBees, makeTicking]) {
    try { make(context); } catch { /* that layer stays silent */ }
  }
  void loadRecorded(context);
  apply();
}

/** A few seconds of white noise, made once; looped, its seam is just more noise. */
function noiseBuffer(context: AudioContext, seconds: number): AudioBuffer {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * seconds), context.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** A slow wobble: an oscillator at `hz`, `depth` either way, added to `param`. */
function wobble(context: AudioContext, param: AudioParam, hz: number, depth: number): void {
  const o = context.createOscillator(), g = context.createGain();
  o.frequency.value = hz; g.gain.value = depth;
  o.connect(g).connect(param);
  o.start();
}

/** The wind: noise through a low, soft filter that drifts, in slow gusts. */
function makeWind(context: AudioContext): void {
  const src = context.createBufferSource(), low = context.createBiquadFilter(), gust = context.createGain();
  src.buffer = noiseBuffer(context, 4);
  src.loop = true;
  low.type = 'lowpass'; low.frequency.value = 420; low.Q.value = 0.6;
  gust.gain.value = 0.7;
  wobble(context, low.frequency, 0.05, 160);
  wobble(context, gust.gain, 0.13, 0.3);
  src.connect(low).connect(gust).connect(gains.get('wind')!);
  src.start();
}

/** The bees: two saws a little apart through a band-pass that wanders, softened, very quiet. */
function makeBees(context: AudioContext): void {
  const band = context.createBiquadFilter(), soft = context.createBiquadFilter(), hum = context.createGain();
  band.type = 'bandpass'; band.frequency.value = 380; band.Q.value = 3;
  soft.type = 'lowpass'; soft.frequency.value = 900;
  hum.gain.value = 0.8;
  wobble(context, band.frequency, 0.37, 70);
  wobble(context, hum.gain, 0.21, 0.2);
  for (const hz of [196, 199.5]) {
    const o = context.createOscillator();
    o.type = 'sawtooth'; o.frequency.value = hz;
    o.connect(band);
    o.start();
  }
  band.connect(soft).connect(hum).connect(gains.get('bees')!);
}

/** The watch: one second with a soft tick and a softer tock in it, made once and looped. */
function makeTicking(context: AudioContext): void {
  const rate = context.sampleRate, buffer = context.createBuffer(1, rate, rate), data = buffer.getChannelData(0);
  const tick = (at: number, hz: number, vol: number) => {
    const from = Math.floor(at * rate), length = Math.floor(0.012 * rate);
    for (let i = 0; i < length; i++) {
      const t = i / rate, envelope = Math.min(1, t / 0.0006) * Math.exp(-t / 0.0018);
      data[from + i] += vol * envelope * Math.sin(2 * Math.PI * hz * t);
    }
  };
  tick(0, 3100, 1);
  tick(0.5, 2500, 0.7);
  const src = context.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  src.connect(gains.get('ticking')!);
  src.start();
}

/** A far-off bell: one struck partial and a fainter one above it, dying away over several seconds. */
function strikeBell(context: AudioContext, into: GainNode | undefined): void {
  if (!into) return;
  try {
    const t = context.currentTime + 0.05;
    for (const [hz, vol, dur] of [[294, 1, 7], [294 * 2.76, 0.25, 3]]) {
      const o = context.createOscillator(), g = context.createGain();
      o.type = 'sine'; o.frequency.value = hz;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(into);
      o.start(t); o.stop(t + dur + 0.05);
    }
  } catch {
    // No bell this time.
  }
}

/** The birdsong and the recorded layers whose files `available.json` lists, each decoded whole and looped without a gap. */
async function loadRecorded(context: AudioContext): Promise<void> {
  let listed: string[];
  try { listed = await availableAudio(); } catch { return; }
  if (listed.includes(BIRDS_FILE)) void loop(context, 'birds', BIRDS_FILE, BIRDS_LOOP_START, BIRDS_LOOP_SECONDS);
  for (const id of RECORDED) {
    const file = `${id}.mp3`;
    if (listed.includes(file)) void loop(context, id, file);
  }
}

/** Plays `audio/<file>` into layer `id`'s gain, looped: from `start` for `seconds` when given, else the whole of it. */
async function loop(context: AudioContext, id: LayerId, file: string, start = 0, seconds = 0): Promise<void> {
  try {
    const data = await (await fetch(`audio/${file}`)).arrayBuffer();
    const buffer = await context.decodeAudioData(data);
    const src = context.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    if (seconds > 0) { src.loopStart = start; src.loopEnd = start + seconds; }
    src.connect(gains.get(id)!);
    src.start(0, start);                     // silent until the context runs; a press wakes it
  } catch {
    // The file could not be played: that layer stays silent.
  }
}

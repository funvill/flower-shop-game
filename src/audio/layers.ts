/**
 * The town's sound, played as layers that each cross-fade to the level they
 * are given (src/story/sound.ts says which are alive and how near she is).
 * The wind, the far-off bell, the ticking watch, the bees (a drone and a
 * "bzz bzz" over it) and the frog are made here in code. The birdsong and the six recorded layers play from files,
 * and only from files that `available.json` lists: a missing one is never
 * asked for. The birdsong without its file stays silent; each of the six
 * without its file is made here instead, by a stand-in in code (the pond, the
 * needles, the far-off talk, the fiddle, the humming, the cat), at its own
 * STAND_IN_LEVEL; with its file the stand-in is never made. Every layer goes
 * through the master gain in sound.ts, so mute silences them all. Nothing is
 * built until the first press makes the audio context; any failure leaves
 * that layer, or all of them, silent.
 *
 * The layers that are sounds now and then (a phrase, a meow, a croak) are
 * scheduled one at a time from `apply`, like the bell: only while that layer
 * is wanted and the context is running (it sleeps while the page is hidden),
 * and never the next before the last has finished and rested, so none ever
 * pile up. One already playing when its layer goes quiet plays out into the
 * faded gain. A layer marked `prompt` (the fiddle, the frog) makes its first
 * sound as she comes near enough to hear it well, instead of whenever its
 * rest happens to end: walk up to the frog and it croaks.
 */
import { availableAudio } from '../art/loader';
import { BELL_MAX, BELL_MIN, FIDDLE_AGAIN, LAYER_FADE, LAYER_LEVEL, SOUND_PROMPT_GAP, SOUND_PROMPT_LEVEL, SOUND_REST, SOUND_TICK, STAND_IN_LEVEL } from '../config';
import type { LayerId } from '../story/sound';
import { onAudioReady } from './sound';
import { DEBUG } from '../debug';

const LAYERS: LayerId[] = ['birds', 'wind', 'fiddle', 'needles', 'singing', 'murmur', 'ticking', 'bees', 'water', 'frog', 'cat', 'bell'];
const RECORDED = ['fiddle', 'needles', 'singing', 'murmur', 'water', 'cat'] as const satisfies readonly LayerId[];   // played from `audio/<id>.mp3`, else by a stand-in
type Recorded = (typeof RECORDED)[number];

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

/**
 * A layer's sound that comes now and then: `play` schedules one from `t` and says how many seconds it lasts; `rest` is the
 * quiet after it. With `prompt` its first sound comes as soon as the layer is heard at SOUND_PROMPT_LEVEL or more.
 */
interface Occasional { play: (context: AudioContext, into: GainNode, t: number) => number; rest: () => number; prompt?: boolean }
const occasional: [LayerId, Occasional][] = [];
const due = new Map<LayerId, number>();          // when each layer's next sound may start
const armed = new Set<LayerId>();                // prompt layers gone quiet: their next sound comes as she nears them
const free = new Map<LayerId, number>();         // a prompt layer's sound never starts before this, so stepping in and out cannot rattle it
const standInLevel = new Map<LayerId, number>(); // the layers played by a stand-in, at their STAND_IN_LEVEL
const LEAD = 0.05;                               // seconds ahead a sound is scheduled, so its start is never late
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
/** Layers whose gain the next `apply` starts from silence (see `standIn`): cancelling the schedule there would otherwise undo it. */
const fromSilence = new Set<LayerId>();

function apply(): void {
  if (!ac) return;
  const now = ac.currentTime;
  for (const id of LAYERS) {
    const gain = gains.get(id), target = (wanted.get(id) ?? 0) * (standInLevel.get(id) ?? LAYER_LEVEL[id]);
    const was = applied.get(id) ?? 0;
    if (!gain || (Math.abs(target - was) < SETTLE && !(target === 0 && was > 0))) continue;   // a layer gone is always taken right down to 0
    applied.set(id, target);
    gain.gain.cancelScheduledValues(now);
    if (fromSilence.delete(id)) gain.gain.setValueAtTime(0, now);   // a stand-in just made: never from the recording's louder level
    gain.gain.setTargetAtTime(target, now, LAYER_FADE / 3);   // smooth from wherever it is: about there in LAYER_FADE
  }
  if ((wanted.get('bell') ?? 0) <= 0) {
    if (nextBell < now + BELL_MIN) nextBell = now + bellGap();
  } else if (ac.state === 'running' && now >= nextBell) {
    strikeBell(ac, gains.get('bell'));
    nextBell = now + bellGap();
  }
  for (const [id, o] of occasional) {
    const into = gains.get(id), next = due.get(id) ?? 0, level = wanted.get(id) ?? 0;
    if (level <= 0 || !into) {
      if (o.prompt) armed.add(id);
      if (next < now) due.set(id, now + o.rest());   // while it is quiet its next sound keeps moving on
      continue;
    }
    if (ac.state !== 'running') continue;
    const first = armed.has(id);
    if (first && level < SOUND_PROMPT_LEVEL) continue;             // not near enough yet to be worth its first sound
    if (first ? now >= (free.get(id) ?? 0) : now >= next) {
      let lasts = 0;
      try { lasts = o.play(ac, into, now + LEAD); } catch { /* not this time */ }
      armed.delete(id);
      due.set(id, now + LEAD + lasts + o.rest());
      free.set(id, now + LEAD + lasts + SOUND_PROMPT_GAP);
    }
  }
}

const bellGap = () => BELL_MIN + Math.random() * (BELL_MAX - BELL_MIN);
const between = ([min, max]: readonly [number, number]) => min + Math.random() * (max - min);
const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

/** Adds a layer's now-and-then sound, its first after one rest. */
function addOccasional(context: AudioContext, id: LayerId, o: Occasional): void {
  occasional.push([id, o]);
  due.set(id, context.currentTime + o.rest());
  if (o.prompt) armed.add(id);
}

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
  for (const make of [makeWind, makeBees, makeTicking, makeFrog]) {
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

/**
 * The bees, as a cartoon has them: a soft drone underneath (two saws a little
 * apart through a band that wanders), and over it, every moment or two, a
 * "bzz bzz" (see `buzz`).
 */
function makeBees(context: AudioContext): void {
  const band = context.createBiquadFilter(), soft = context.createBiquadFilter(), hum = context.createGain();
  band.type = 'bandpass'; band.frequency.value = 380; band.Q.value = 3;
  soft.type = 'lowpass'; soft.frequency.value = 900;
  hum.gain.value = 0.3;
  wobble(context, band.frequency, 0.37, 70);
  wobble(context, hum.gain, 0.21, 0.1);
  for (const hz of [196, 199.5]) {
    const o = context.createOscillator();
    o.type = 'sawtooth'; o.frequency.value = hz;
    o.connect(band);
    o.start();
  }
  band.connect(soft).connect(hum).connect(gains.get('bees')!);
  addOccasional(context, 'bees', { play: buzz, rest: () => between(SOUND_REST.bees) });
}

/**
 * "Bzz bzz": two short buzzes (now and then three, or one long one as a bee
 * goes by), each a nasal saw whose pitch swoops up and back, fluttered fast
 * as wings are, with a bright zizz on top.
 */
function buzz(context: AudioContext, into: GainNode, t: number): number {
  const kind = Math.random();
  const lens = kind < 0.15 ? [0.55 + Math.random() * 0.35] : kind < 0.35 ? [0.17, 0.17, 0.24] : [0.2, 0.28];
  const base = 215 * (0.9 + Math.random() * 0.3);
  let end = t;
  for (const len of lens) end += len * (0.85 + Math.random() * 0.3) + 0.1;
  end += 0.05;
  const o = voice(context, 'sawtooth', t, end), flutter = voice(context, 'square', t, end);
  const shake = context.createGain(), depth = context.createGain(), g = context.createGain();
  flutter.frequency.value = 36 + Math.random() * 8;
  shake.gain.value = 0.7; depth.gain.value = 0.3;          // the wings: the buzz flickers between 0.4 and 1
  flutter.connect(depth).connect(shake.gain);
  g.gain.setValueAtTime(0, t);
  let at = t;
  for (const len0 of lens) {
    const len = len0 * (0.85 + Math.random() * 0.3), top = base * (1.12 + Math.random() * 0.1);
    o.frequency.setValueAtTime(base * 0.95, at);
    o.frequency.linearRampToValueAtTime(top, at + len * 0.45);
    o.frequency.linearRampToValueAtTime(base, at + len);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(1, at + 0.025);
    g.gain.setValueAtTime(1, at + len - 0.04);
    g.gain.linearRampToValueAtTime(0, at + len);
    at += len + 0.1;
  }
  const nose = filter(context, 'bandpass', 520, 1.2), zizz = filter(context, 'bandpass', 2600, 2), bright = context.createGain();
  bright.gain.value = 0.5;
  o.connect(shake);
  shake.connect(nose).connect(g);
  shake.connect(zizz).connect(bright).connect(g);
  g.connect(into);
  return end - t;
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

/**
 * The birdsong and the recorded layers whose files `available.json` lists,
 * each decoded whole and looped without a gap; each of the six whose file is
 * not listed (or with no list at all) is made by its stand-in instead.
 */
async function loadRecorded(context: AudioContext): Promise<void> {
  let listed: string[];
  try { listed = await availableAudio(); } catch { listed = []; }
  if (listed.includes(BIRDS_FILE)) void loop(context, 'birds', BIRDS_FILE, BIRDS_LOOP_START, BIRDS_LOOP_SECONDS);
  for (const id of RECORDED) {
    const file = `${id}.mp3`;
    if (listed.includes(file)) void loop(context, id, file);
    else standIn(context, id);
  }
  apply();
}

/**
 * Makes layer `id` in code, at its STAND_IN_LEVEL. Its gain is first taken to
 * silence, since it may already be on its way to the recording's louder level;
 * the next `apply` brings it up from there.
 */
function standIn(context: AudioContext, id: Recorded): void {
  const gain = gains.get(id);
  if (!gain) return;
  try {
    gain.gain.cancelScheduledValues(context.currentTime);
    gain.gain.setValueAtTime(0, context.currentTime);
    applied.delete(id);
    fromSilence.add(id);
    standInLevel.set(id, STAND_IN_LEVEL[id]);
    if (id === 'water') makePond(context, gain);
    const sound: Record<Recorded, Occasional> = {
      water: { play: drip, rest: () => between(SOUND_REST.water) },
      needles: { play: stitches, rest: () => between(SOUND_REST.needles) },
      murmur: { play: sentence, rest: () => between(SOUND_REST.murmur) },
      fiddle: { play: practise, rest: () => between(SOUND_REST.fiddle), prompt: true },
      singing: { play: hum, rest: () => between(SOUND_REST.singing) },
      cat: { play: meow, rest: () => between(SOUND_REST.cat) },
    };
    addOccasional(context, id, sound[id]);
  } catch {
    // That layer stays silent.
  }
}

/**
 * A gain on `into` for one sound: from silence at `t` up to `peak` in
 * `attack` seconds, then dying away to nothing by `t + dur`.
 */
function envelope(context: AudioContext, into: AudioNode, t: number, attack: number, dur: number, peak: number): GainNode {
  const g = context.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(into);
  return g;
}

/** An oscillator of `type` from `t` to `end`, already started and stopped. */
function voice(context: AudioContext, type: OscillatorType, t: number, end: number): OscillatorNode {
  const o = context.createOscillator();
  o.type = type;
  o.start(t); o.stop(end);
  return o;
}

/** A filter of `type` at `hz`; `q` is the band-pass's width, or a low- or high-pass's resonance in dB. */
function filter(context: AudioContext, type: BiquadFilterType, hz: number, q: number): BiquadFilterNode {
  const f = context.createBiquadFilter();
  f.type = type; f.frequency.value = hz; f.Q.value = q;
  return f;
}

/** A vibrato for one phrase: `cents` either way at `hz` on `o`'s detune, stopped with it at `end`. */
function vibrato(context: AudioContext, o: OscillatorNode, hz: number, cents: number, t: number, end: number): void {
  const lfo = voice(context, 'sine', t, end), depth = context.createGain();
  lfo.frequency.value = hz; depth.gain.value = cents;
  lfo.connect(depth).connect(o.detune);
}

/**
 * The pond, always running: low lapping (noise through a low-pass that swells
 * and ebbs slowly) under a thin trickle (a narrow band of noise that wanders).
 * The drips over it come now and then.
 */
function makePond(context: AudioContext, into: GainNode): void {
  const src = context.createBufferSource();
  src.buffer = noiseBuffer(context, 4);
  src.loop = true;
  const low = filter(context, 'lowpass', 380, 0), lap = context.createGain();
  lap.gain.value = 0.6;
  wobble(context, lap.gain, 0.23, 0.3);
  wobble(context, low.frequency, 0.07, 90);
  const band = filter(context, 'bandpass', 1400, 5), trickle = context.createGain();
  trickle.gain.value = 0.5;
  wobble(context, band.frequency, 0.6, 400);
  wobble(context, trickle.gain, 0.9, 0.25);
  src.connect(low).connect(lap).connect(into);
  src.connect(band).connect(trickle).connect(into);
  src.start();
}

/** A drip into the pond: a tiny sine that rises in pitch as it dies, as a bubble does. */
function drip(context: AudioContext, into: GainNode, t: number): number {
  const hz = 500 + Math.random() * 600, dur = 0.07;
  const o = voice(context, 'sine', t, t + dur + 0.02);
  o.frequency.setValueAtTime(hz, t);
  o.frequency.exponentialRampToValueAtTime(hz * 2.2, t + dur);
  o.connect(envelope(context, into, t, 0.003, dur, 0.15 + Math.random() * 0.15));
  return dur;
}

/** Mary's needles: a run of three to eight soft clicks, the two needles a little apart in pitch, never quite even. */
function stitches(context: AudioContext, into: GainNode, t: number): number {
  const n = 3 + Math.floor(Math.random() * 6);
  let at = t;
  for (let i = 0; i < n; i++) {
    const o = voice(context, 'triangle', at, at + 0.05);
    o.frequency.value = (i % 2 ? 2350 : 2050) * (0.95 + Math.random() * 0.1);
    o.connect(envelope(context, into, at, 0.001, 0.035, 0.5 + Math.random() * 0.5));
    at += 0.16 + Math.random() * 0.22;          // each click over before the next begins
  }
  return at - t;
}

/** The two far-off voices, low and higher, taking turns: each a pitch and how far its mouth shifts the vowels. */
const TALKERS = [{ hz: 118, mouth: 1 }, { hz: 198, mouth: 1.17 }];
/** Vowels as the two bands a mouth makes of a voice: ah, eh, ee, oh, oo, uh. */
const VOWELS: [number, number][] = [[720, 1150], [520, 1750], [310, 2150], [460, 880], [340, 780], [600, 1250]];
let talker = 0;

/**
 * One of them says something, far off and wordless: a buzz through the two
 * bands of a vowel, which slide from one vowel to the next as a mouth does,
 * in syllables of uneven length. The pitch drifts down through the sentence
 * and leans on a syllable here and there; now and then it is a question, and
 * ends going up, or a short laugh. The last syllable is drawn out. The other
 * one answers next.
 */
function sentence(context: AudioContext, into: GainNode, t: number): number {
  const who = TALKERS[talker];
  talker = 1 - talker;
  const laugh = Math.random() < 0.12, asks = !laugh && Math.random() < 0.3;
  const syllables = laugh ? 3 + Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 7);
  const plan: [number, number][] = [];
  let at = t;
  for (let i = 0; i < syllables; i++) {
    const len = laugh ? 0.09 : (0.09 + Math.random() * 0.13) * (i === syllables - 1 ? 1.5 : 1);
    plan.push([at, len]);
    at += len + (laugh ? 0.07 : 0.025 + Math.random() * 0.06 + (Math.random() < 0.2 ? 0.16 : 0));
  }
  const end = at + 0.05, o = voice(context, 'sawtooth', t, end), g = context.createGain();
  vibrato(context, o, 4.5 + Math.random(), 14, t, end);
  const low = filter(context, 'bandpass', VOWELS[0][0] * who.mouth, 4), high = filter(context, 'bandpass', VOWELS[0][1] * who.mouth, 6);
  const thin = context.createGain(), muffle = filter(context, 'lowpass', 2200, 0);
  thin.gain.value = 0.5;
  g.gain.setValueAtTime(0, t);
  const laughVowel = pick(VOWELS);
  plan.forEach(([s, len], i) => {
    const along = i / Math.max(1, syllables - 1), last = i === syllables - 1;
    const lean = Math.random() < 0.25 ? 1.12 : 1, vol = (0.55 + Math.random() * 0.35) * (lean > 1 ? 1.15 : 1);
    const hz = who.hz * (laugh ? 1.35 - 0.3 * along : 1.08 - 0.2 * along) * lean * (0.96 + Math.random() * 0.08);
    o.frequency.setValueAtTime(hz, s);
    o.frequency.linearRampToValueAtTime(hz * (last && asks ? 1.3 : 0.93), s + len);
    const [f1, f2] = laugh ? laughVowel : pick(VOWELS);
    low.frequency.setTargetAtTime(f1 * who.mouth, s, 0.02);
    high.frequency.setTargetAtTime(f2 * who.mouth, s, 0.02);
    g.gain.setValueAtTime(0, s);
    g.gain.linearRampToValueAtTime(vol, s + 0.03);
    g.gain.linearRampToValueAtTime(vol * 0.7, s + len - 0.035);
    g.gain.linearRampToValueAtTime(0, s + len);
  });
  o.connect(low).connect(muffle);
  o.connect(high).connect(thin).connect(muffle);
  muffle.connect(g).connect(into);
  return at - t;
}

/** Tom's tunes, his own simple folk phrases in D: [Hz, beats]. */
const D4 = 293.66, E4 = 329.63, FS4 = 369.99, G4 = 392, A4 = 440, B4 = 493.88, CS5 = 554.37, D5 = 587.33;
const TUNES: [number, number][][] = [
  [[D4, 1], [FS4, 1], [A4, 1], [A4, 0.5], [B4, 0.5], [A4, 2]],
  [[A4, 1], [G4, 0.5], [FS4, 0.5], [E4, 1], [FS4, 1], [D4, 2]],
  [[D4, 0.5], [E4, 0.5], [FS4, 1], [G4, 1], [B4, 1], [A4, 2]],
  [[D5, 1], [CS5, 0.5], [B4, 0.5], [A4, 1], [FS4, 1], [E4, 1], [D4, 2]],
];
const FIDDLE_BEAT = 0.46;     // seconds: he plays slowly
const fiddler = { tune: 0 };

/**
 * Tom practising his father's fiddle, and heard to be practising: a bowed
 * tone (two saws a hair apart, a reedy body, a little vibrato once a note has
 * settled) playing one of his tunes slowly. He slides up into each note and
 * plays the odd one flat. About half the time he fumbles: a wrong note,
 * cut short, a pause, then back a couple of notes to try that bit again,
 * slower. He keeps at the same tune more often than he moves to another.
 */
function practise(context: AudioContext, into: GainNode, t: number): number {
  if (Math.random() >= FIDDLE_AGAIN) fiddler.tune = Math.floor(Math.random() * TUNES.length);
  const tune = TUNES[fiddler.tune];
  const plan: [number, number, number][] = [];          // start, seconds, Hz
  let at = t;
  const play = (from: number, to: number, slow: number) => {
    for (let i = from; i < to; i++) {
      if (i > from && Math.random() < 0.12) at += 0.15 + Math.random() * 0.25;            // a hesitation
      const [hz, beats] = tune[i], len = beats * FIDDLE_BEAT * slow * (0.92 + Math.random() * 0.2);
      const flat = Math.random() < 0.12 ? Math.pow(2, -(30 + Math.random() * 25) / 1200) : 1;   // 30 to 55 cents flat
      plan.push([at, len, hz * flat]);
      at += len;
    }
  };
  if (Math.random() < 0.5) {
    const slip = 2 + Math.floor(Math.random() * (tune.length - 3));                        // the note he gets wrong
    play(0, slip, 1);
    plan.push([at, 0.2, tune[slip][0] * Math.pow(2, (Math.random() < 0.5 ? 1 : -1) / 12)]);   // the wrong one, a semitone out
    at += 0.2 + 0.45 + Math.random() * 0.4;                                                // he stops, and thinks
    play(Math.max(0, slip - 2), tune.length, 1.15);                                        // that bit again, carefully
  } else {
    play(0, tune.length, 1);
  }
  const end = at + 0.05, g = context.createGain();
  const strings = [0, 7].map(cents => {
    const o = voice(context, 'sawtooth', t, end);
    o.detune.value = cents;
    vibrato(context, o, 5.4, 14, t, end);
    return o;
  });
  g.gain.setValueAtTime(0, t);
  for (const [s, len, hz] of plan) {
    const vol = 0.75 + Math.random() * 0.2;
    for (const o of strings) {
      o.frequency.setValueAtTime(hz * 0.975, s);
      o.frequency.exponentialRampToValueAtTime(hz, s + 0.08);    // finding the note
    }
    g.gain.setValueAtTime(0, s);
    g.gain.linearRampToValueAtTime(vol, s + 0.05);               // the bow bites
    g.gain.linearRampToValueAtTime(vol * 0.75, s + len - 0.05);
    g.gain.linearRampToValueAtTime(0, s + len - 0.008);
  }
  const body = filter(context, 'highpass', 240, 0), reed = filter(context, 'peaking', 2400, 1.2), top = filter(context, 'lowpass', 3600, 0);
  reed.gain.value = 9;                                             // the nasal edge that makes it a fiddle and not a flute
  const mix = context.createGain();
  mix.gain.value = 0.5;
  for (const o of strings) o.connect(mix);
  mix.connect(body).connect(reed).connect(top).connect(g).connect(into);
  return at - t;
}

/** Lucy's little songs, high and simple: [Hz, beats]. */
const C5 = 523.25, E5 = 659.25, G5 = 783.99, A5 = 880;
const SONGS: [number, number][][] = [
  [[E5, 0.5], [G5, 0.5], [A5, 1], [G5, 0.5], [E5, 1.5]],
  [[D5, 0.5], [E5, 0.5], [G5, 1], [E5, 0.5], [D5, 0.5], [C5, 1.5]],
  [[G5, 1], [E5, 0.5], [E5, 0.5], [D5, 1], [C5, 1.5]],
  [[C5, 0.5], [D5, 0.5], [E5, 0.5], [G5, 0.5], [E5, 2]],
];
const HUM_BEAT = 0.42;

/** Lucy humming to her flower: a soft, high triangle, one of her songs, gliding from note to note and fading at the end of a breath. */
function hum(context: AudioContext, into: GainNode, t: number): number {
  const song = pick(SONGS), length = song.reduce((sum, [, beats]) => sum + beats * HUM_BEAT, 0), end = t + length + 0.35;
  const o = voice(context, 'triangle', t, end), g = context.createGain();
  vibrato(context, o, 5.5, 10, t, end);
  o.frequency.setValueAtTime(song[0][0], t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.85, t + 0.12);
  let at = t;
  song.forEach(([hz, beats], i) => {
    if (i > 0) {
      o.frequency.setTargetAtTime(hz, at, 0.03);                                       // a little glide
      g.gain.setValueAtTime(0.85, at - 0.06);
      g.gain.linearRampToValueAtTime(0.65, at);                                        // the slightest breath between notes
      g.gain.linearRampToValueAtTime(0.85, at + 0.08);
    }
    at += beats * HUM_BEAT;
  });
  g.gain.setValueAtTime(0.85, at - 0.05);
  g.gain.linearRampToValueAtTime(0, at + 0.3);
  o.connect(filter(context, 'lowpass', 1400, 0)).connect(g).connect(into);
  return end - t;
}

/** A soft meow from somewhere behind the cottage: a buzz rising then falling, through a band that opens and closes as a mouth does, muffled. */
function meow(context: AudioContext, into: GainNode, t: number): number {
  const dur = 0.55 + Math.random() * 0.35, base = 480 + Math.random() * 120;
  const o = voice(context, 'sawtooth', t, t + dur + 0.02), mouth = filter(context, 'bandpass', 700, 4);
  o.frequency.setValueAtTime(base * 0.9, t);
  o.frequency.linearRampToValueAtTime(base * 1.35, t + dur * 0.35);
  o.frequency.exponentialRampToValueAtTime(base * 0.75, t + dur);
  mouth.frequency.setValueAtTime(700, t);
  mouth.frequency.linearRampToValueAtTime(1700, t + dur * 0.4);
  mouth.frequency.exponentialRampToValueAtTime(800, t + dur);
  const g = context.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(1, t + 0.06);
  g.gain.linearRampToValueAtTime(0.8, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(mouth).connect(filter(context, 'lowpass', 2000, 0)).connect(g).connect(into);
  return dur;
}

/** The frog on the pond: made in code, it croaks as she comes near, and now and then while she stays. */
function makeFrog(context: AudioContext): void {
  addOccasional(context, 'frog', { play: croak, rest: () => between(SOUND_REST.frog), prompt: true });
}

/**
 * A croak, "rib-bit", as a cartoon frog says it: a low rattling "rib" that
 * climbs, then a shorter, higher "bit" that jumps up, each through a mouth
 * that opens as it goes. Now and then the frog says it twice.
 */
function croak(context: AudioContext, into: GainNode, t: number): number {
  const times = Math.random() < 0.3 ? 2 : 1, each = 0.55, end = t + times * each;
  const o = voice(context, 'sawtooth', t, end), rattle = voice(context, 'sine', t, end);
  const shake = context.createGain(), depth = context.createGain(), g = context.createGain();
  const mouth = filter(context, 'bandpass', 600, 2.5);
  rattle.frequency.value = 42;
  shake.gain.value = 0.55; depth.gain.value = 0.45;       // the rattle swings the buzz between 0.1 and 1
  rattle.connect(depth).connect(shake.gain);
  g.gain.setValueAtTime(0, t);
  for (let k = 0; k < times; k++) {
    const at = t + k * each, pitch = 0.92 + Math.random() * 0.16;
    // start, seconds, Hz from and to, mouth from and to, loudness
    const pulses: [number, number, number, number, number, number, number][] = [
      [at, 0.15, 95, 135, 550, 950, 0.8],                  // rib
      [at + 0.2, 0.11, 165, 250, 1000, 1700, 1],           // bit
    ];
    for (const [s, len, from, to, open0, open1, vol] of pulses) {
      o.frequency.setValueAtTime(from * pitch, s);
      o.frequency.exponentialRampToValueAtTime(to * pitch, s + len);
      mouth.frequency.setValueAtTime(open0, s);
      mouth.frequency.exponentialRampToValueAtTime(open1, s + len);
      g.gain.setValueAtTime(0, s);
      g.gain.linearRampToValueAtTime(vol, s + 0.012);
      g.gain.setValueAtTime(vol, s + len - 0.025);
      g.gain.linearRampToValueAtTime(0, s + len);
    }
  }
  o.connect(shake).connect(mouth).connect(filter(context, 'lowpass', 2600, 0)).connect(g).connect(into);
  return end - t;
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

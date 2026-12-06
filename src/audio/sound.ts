/**
 * Every sound in the game. The villagers' mumble, the sale chime and the pick
 * pluck are synthesised, ported from the spike's tone(); the page turn is a
 * short burst of filtered noise. The ambient loop plays `audio/ambient.mp3`
 * only if `available.json` lists it, and asks for nothing otherwise.
 * Everything goes through one master gain, so mute silences all of it.
 * Nothing plays until `unlock()`, which browsers require a press for.
 */
import { availableAudio } from '../art/loader';

const AMBIENT_FILE = 'ambient.mp3';
const AMBIENT_LEVEL = 0.4;          // the loop at full volume, under the voices
const AMBIENT_FADE = 3;             // seconds to cross-fade to a new volume
// The file is 45 s of sound that repeats, plus its first second again on the end. Looping a
// 45 s stretch well inside it is exact to the sample, whatever padding the MP3 encoder added.
const AMBIENT_LOOP_START = 0.5;
const AMBIENT_LOOP_SECONDS = 45;

let ac: AudioContext | null = null;
let master: GainNode | null = null;
let muted = savedMute();
const muteHeard: ((muted: boolean) => void)[] = [];
let ambientWanted = 0;
let ambientGain: GainNode | null = null;
let ambientStarting = false;
let failed = false;                 // the audio context could not be made: no sound this visit

/** The context and master gain, only while the context is running, so notes never pile up while it sleeps. */
function live(): { ac: AudioContext; master: GainNode } | null {
  return ac && master && ac.state === 'running' ? { ac, master } : null;
}

/** One enveloped note, as the spike's tone(). */
function tone(freq: number, dur: number, type: OscillatorType = 'triangle', vol = 0.05, when = 0): void {
  const a = live();
  if (!a) return;
  const { ac, master } = a;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + when;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}

/**
 * Call on every key or pointer press: makes the audio context on the first,
 * and wakes it on any later one if the browser left or put it to sleep (a
 * touch only counts as a gesture on release, and phones suspend audio).
 */
export function unlock(): void {
  if (failed) return;
  try {
    if (!ac) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) { failed = true; return; }
      ac = new Ctx();
      master = ac.createGain();
      master.gain.value = muted ? 0 : 1;
      master.connect(ac.destination);
      void applyAmbient();
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  } catch {
    // Hardware limits or a restricted embed: the game goes on in silence.
    failed = true;
    ac?.close().catch(() => {});
    ac = null; master = null;
  }
}

/** A villager's blip, at about `pitch` Hz. */
export function mumble(pitch: number): void {
  tone(pitch * (0.9 + Math.random() * 0.3), 0.07, 'triangle', 0.035);
}

/** A flower changes hands. */
export function chime(): void {
  tone(660, 0.7, 'sine', 0.05); tone(880, 0.9, 'sine', 0.04, 0.12); tone(1320, 1.1, 'sine', 0.025, 0.24);
}

/** A flower is picked. */
export function pluck(): void {
  tone(520 + Math.random() * 120, 0.25, 'sine', 0.04);
}

/** A page of the book turning: a soft swish of noise, falling in pitch. */
export function pageTurn(): void {
  const a = live();
  if (!a) return;
  const { ac, master } = a;
  const dur = 0.45, t = ac.currentTime;
  const buffer = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource(), filter = ac.createBiquadFilter(), g = ac.createGain();
  src.buffer = buffer;
  filter.type = 'bandpass'; filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(2400, t); filter.frequency.exponentialRampToValueAtTime(700, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t); src.stop(t + dur);
}

/** The ambient loop's volume, 0 to 1; it cross-fades there over three seconds. */
export function setAmbient(volume: number): void {
  ambientWanted = Math.min(1, Math.max(0, volume));
  void applyAmbient();
}

/** Starts the loop if its file is listed and sound is unlocked, then fades to the wanted volume. */
async function applyAmbient(): Promise<void> {
  if (!ac || !master) return;
  try {
    if (!ambientGain) {
      if (ambientStarting) return;
      ambientStarting = true;
      const listed = (await availableAudio()).includes(AMBIENT_FILE);
      if (!listed || !ac || !master) return;                // stays "starting": never asks again
      const data = await (await fetch(`audio/${AMBIENT_FILE}`)).arrayBuffer();
      const buffer = await ac.decodeAudioData(data);
      if (!ac || !master) return;
      const src = ac.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.loopStart = AMBIENT_LOOP_START;
      src.loopEnd = AMBIENT_LOOP_START + AMBIENT_LOOP_SECONDS;
      ambientGain = ac.createGain();
      ambientGain.gain.value = 0;
      src.connect(ambientGain).connect(master);
      src.start(0, AMBIENT_LOOP_START);                     // silent until the context runs; unlock() wakes it
    }
    const g = ambientGain.gain, now = ac.currentTime;
    g.cancelScheduledValues(now);
    g.setValueAtTime(g.value, now);
    g.linearRampToValueAtTime(ambientWanted * AMBIENT_LEVEL, now + AMBIENT_FADE);
  } catch {
    // The loop could not be set up: the game goes on without it.
  }
}

/** M: silences every sound, or brings them back. */
const MUTE_KEY = 'flower-shop-sound-off';   // the player's choice, kept apart from the saved game

/** Whether the player turned the sound off on an earlier visit. */
function savedMute(): boolean {
  try { return globalThis.localStorage?.getItem(MUTE_KEY) === '1'; } catch { return false; }
}

/** Whether the sound is off. */
export function isMuted(): boolean { return muted; }

/** Turns all sound off or on, remembers the choice, and tells whoever asked to hear of it. */
export function setMuted(next: boolean): void {
  if (next === muted) return;
  muted = next;
  if (ac && master) {
    master.gain.cancelScheduledValues(ac.currentTime);
    master.gain.setValueAtTime(muted ? 0 : 1, ac.currentTime);
  }
  try {
    if (muted) globalThis.localStorage?.setItem(MUTE_KEY, '1');
    else globalThis.localStorage?.removeItem(MUTE_KEY);
  } catch { /* private browsing: the choice lasts for this visit only */ }
  for (const hear of muteHeard) hear(muted);
}

/** `hear` is called each time the sound is turned off or on, by the M key or the about panel. */
export function onMuteChange(hear: (muted: boolean) => void): void { muteHeard.push(hear); }

export function toggleMute(): void { setMuted(!muted); }

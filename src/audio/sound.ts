/**
 * Every sound in the game. The villagers' mumble, the sale chime and the pick
 * pluck are synthesised, ported from the spike's tone(); the page turn is a
 * short burst of filtered noise. The town's layers (the birdsong, the wind and
 * the rest) are in layers.ts, which builds them on this context once it is made.
 * Everything goes through one master gain, so mute silences all of it.
 * Nothing plays until `unlock()`, which browsers require a press for. While
 * the page is hidden the context sleeps, so nothing plays in a tab out of view.
 */
import { MUMBLE_VOLUME, CHIME_VOLUMES, PLUCK_VOLUME, PAGE_TURN_VOLUME } from '../config';

const MUTE_KEY = 'flower-shop-sound-off';   // the player's choice, kept apart from the saved game

let ac: AudioContext | null = null;
let master: GainNode | null = null;
let muted = savedMute();
const muteHeard: ((muted: boolean) => void)[] = [];
const readyHeard: ((ac: AudioContext, master: GainNode) => void)[] = [];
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
      document.addEventListener('visibilitychange', followVisibility);
      for (const ready of readyHeard.splice(0)) {
        try { ready(ac, master); } catch { /* that part stays silent; the rest goes on */ }
      }
    }
    if (ac.state !== 'running') ac.resume().catch(() => {});
  } catch {
    // Hardware limits or a restricted embed: the game goes on in silence.
    failed = true;
    ac?.close().catch(() => {});
    ac = null; master = null;
  }
}

/** Puts the context to sleep while the page is hidden and wakes it when it is shown again; mute is left as it is. */
function followVisibility(): void {
  try {
    if (!ac) return;
    if (document.hidden) ac.suspend().catch(() => {});
    else ac.resume().catch(() => {});   // whatever the state says: a suspend may still be pending
  } catch {
    // The context could not be put to sleep or woken: it stays as it is.
  }
}

/** A villager's blip, at about `pitch` Hz. */
export function mumble(pitch: number): void {
  tone(pitch * (0.9 + Math.random() * 0.3), 0.07, 'triangle', MUMBLE_VOLUME);
}

/** A flower changes hands. */
export function chime(): void {
  const [low, mid, high] = CHIME_VOLUMES;
  tone(660, 0.7, 'sine', low); tone(880, 0.9, 'sine', mid, 0.12); tone(1320, 1.1, 'sine', high, 0.24);
}

/** A flower is picked. */
export function pluck(): void {
  tone(520 + Math.random() * 120, 0.25, 'sine', PLUCK_VOLUME);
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
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(PAGE_TURN_VOLUME, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t); src.stop(t + dur);
}

/** `ready` is called once with the audio context and the master gain, when the first press makes them (at once if it already has). */
export function onAudioReady(ready: (ac: AudioContext, master: GainNode) => void): void {
  if (ac && master) ready(ac, master);
  else readyHeard.push(ready);
}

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

/** M: silences every sound, or brings them back. */
export function toggleMute(): void { setMuted(!muted); }

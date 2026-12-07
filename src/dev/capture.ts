/**
 * DEVELOPMENT ONLY (`?capture`, from the dev panel): plays every scene worth reviewing, one after another, in a
 * frame the game's own size, and saves a picture of each to `review/shots/<name>.png` (the dev server's /__shot,
 * vite.config.ts). The dialogue box and the book are page overlays, not the canvas, so they are not in the pictures.
 * It also saves `art-used.json`: every picture id the scenes asked for, and every one in the manifest they never did
 * (the gifts held up at the cart and the book's plates are asked for only when served or read, so check those by hand).
 */
import { DAYS } from '../config';
import { TOWNS } from '../world/towns';
import { ASSETS } from '../art/manifest';
import { devUrl } from './panel';

interface Shot { name: string; params: Record<string, string | number | true>; at: number[] }

/** Every town: each morning, each afternoon as it opens and after six are served, the last morning and the leaving. */
export function shotList(): Shot[] {
  const out: Shot[] = [];
  for (let town = 0; town < TOWNS; town++) {
    for (let day = 1; day <= DAYS; day++) {
      out.push({ name: `t${town}-d${day}-meadow`, params: { reset: true, town, day }, at: [5] });
      out.push({ name: `t${town}-d${day}-street`, params: { reset: true, town, day, phase: 'afternoon', served: 0 }, at: [5] });
      out.push({ name: `t${town}-d${day}-street-six-served`, params: { reset: true, town, day, phase: 'afternoon', served: 6 }, at: [4] });
    }
    out.push({ name: `t${town}-last-morning`, params: { reset: true, town, day: 6 }, at: [3] });
    out.push({ name: `t${town}-leaving`, params: { reset: true, town, day: 6, phase: 'leaving' }, at: [3, 7, 12] });
    out.push({ name: `t${town}-book`, params: { reset: true, town, day: 6, phase: 'book' }, at: [4] });
  }
  return out;
}

export async function runCapture(): Promise<void> {
  document.body.innerHTML = '';
  document.body.style.cssText = 'background:#222;color:#ddd;font:13px monospace;margin:12px';
  const log = document.createElement('div');
  document.body.append(log);
  // `?capture=t1-` captures only the scenes whose names start so (and does not write art-used.json).
  const only = new URLSearchParams(location.search).get('capture') ?? '';
  const shots = shotList().filter(s => s.name.startsWith(only)), used = new Set<string>(), blank: string[] = [];
  const sleep = (s: number) => new Promise(r => setTimeout(r, s * 1000));
  // A fresh frame for every scene: one frame reloaded fifty times wears out (its pictures came back empty after
  // a score of scenes), and a scene that still comes back empty is tried once more.
  const play = async (shot: Shot) => {
    const frame = document.createElement('iframe');
    frame.width = '1376'; frame.height = '768';
    frame.style.cssText = 'border:0;transform:scale(.5);transform-origin:0 0;display:block;margin-bottom:-384px';
    document.body.append(frame);
    frame.src = devUrl(shot.params, new URLSearchParams());
    await new Promise(r => frame.addEventListener('load', r, { once: true }));
    // The times count from the scene's first picture: loading every picture takes a fresh frame a varying while.
    const drawn = () => { const c = frame.contentDocument?.querySelector('canvas'); return !!c && c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0); };
    for (let waitedFor = 0; !drawn() && waitedFor < 20; waitedFor += 0.25) await sleep(0.25);
    let waited = 0, empty = false;
    for (const [k, at] of shot.at.entries()) {
      await sleep(at - waited); waited = at;
      const canvas = frame.contentDocument?.querySelector('canvas');
      if (!canvas) continue;
      const name = shot.at.length > 1 ? `${shot.name}-${k + 1}` : shot.name;
      empty ||= !canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data.some((v, i) => i % 4 === 3 && v > 0);
      await fetch(`/__shot/${name}.png`, { method: 'POST', body: canvas.toDataURL('image/png') });
    }
    (frame.contentWindow as unknown as { __artUsed?: Set<string> } | null)?.__artUsed?.forEach(id => used.add(id));
    frame.src = 'about:blank';
    frame.remove();
    await sleep(0.3);
    return !empty;
  };
  for (const [i, shot] of shots.entries()) {
    log.textContent = `${i + 1} of ${shots.length}: ${shot.name}`;
    if (!(await play(shot)) && !(await play(shot))) blank.push(shot.name);
  }
  const never = ASSETS.map(a => a.id).filter(id => !used.has(id));
  if (!only) await fetch('/__shot/art-used.json', { method: 'POST', body: JSON.stringify({ blank, used: [...used].sort(), never }, null, 1) });
  log.innerHTML = `Saved ${shots.length} scenes to review/shots${blank.length ? ` (${blank.length} came back empty: ${blank.join(', ')})` : ''}. <a style="color:#9cf" href="${devUrl({})}">Back to the game</a>`;
}

/**
 * DEVELOPMENT ONLY (`?gallery`, from the dev panel): every picture the game knows, grouped, at a common height, with
 * whether it is its own picture, an interim (another picture standing in) or a placeholder; and every numbered set
 * (walks, waves, the seller's steps, the cart's wheels, butterflies, decay variants, flowers) playing as it loops,
 * so a frame out of place or variants too alike show at a glance.
 */
import { ASSETS, resolve } from '../art/manifest';
import type { Art } from '../art/loader';
import { devUrl } from './panel';

const CSS = `
body.gallery { background: #26262e; color: #ddd; font: 12px/1.3 monospace; margin: 0; padding: 12px 16px; overflow: auto; }
body.gallery #stage, body.gallery #cv { display: none !important; }
.g-head { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; position: sticky; top: 0; background: #26262e; padding: 6px 0; z-index: 2; }
.g-head a, .g-head label { color: #9cf; }
.g-group h2 { font-size: 14px; color: #fff; margin: 18px 0 6px; border-bottom: 1px solid #444; padding-bottom: 4px; }
.g-row { display: flex; flex-wrap: wrap; gap: 8px; }
.g-cell { background: #33333d; border: 1px solid #444; border-radius: 4px; padding: 4px; text-align: center; }
.g-cell.interim { border-color: #a83; }
.g-cell.placeholder { border-color: #c44; }
.g-cell canvas { display: block; margin: 0 auto 3px; background: repeating-conic-gradient(#3a3a44 0 25%, #30303a 0 50%) 0 0 / 12px 12px; image-rendering: pixelated; }
.g-cell .id { color: #ccc; } .g-cell .meta { color: #888; }
`;

/** The family a picture belongs to, for grouping: its id up to the first number. */
const family = (id: string) => id.replace(/-\d.*$/, '').replace(/-(front|back|left|right|up|down)$/, '');

/** Numbered sets: an id ending in -N, with at least one other of the same stem. */
function sets(ids: string[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const id of ids) {
    const m = /^(.*)-(\d+)$/.exec(id);
    if (!m) continue;
    const list = out.get(m[1]) ?? [];
    list.push(id);
    out.set(m[1], list);
  }
  for (const [k, v] of out) {
    if (v.length < 2) out.delete(k);
    else v.sort((a, b) => Number(/(\d+)$/.exec(a)![1]) - Number(/(\d+)$/.exec(b)![1]));
  }
  return out;
}

export async function showGallery(art: Art): Promise<void> {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  document.body.classList.add('gallery');
  const available = new Set<string>(await fetch('available.json').then(r => r.json()).then(j => j.art as string[]).catch(() => []));

  let tall = 120;
  const root = document.createElement('div');
  document.body.append(root);
  const ids = ASSETS.map(a => a.id);
  const animated: { canvas: HTMLCanvasElement; frames: string[]; fps: number; k: number }[] = [];

  const cell = (id: string, frames?: string[]) => {
    const { placeholder, use } = resolve(id, available);
    const kind = placeholder ? 'placeholder' : use !== id ? 'interim' : 'own';
    const img = art.get(id) as HTMLImageElement | HTMLCanvasElement;
    const w0 = 'naturalWidth' in img ? img.naturalWidth : img.width, h0 = 'naturalHeight' in img ? img.naturalHeight : img.height;
    const k = Math.min(tall / h0, 260 / w0, 1.5), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    if (frames) { c.width = Math.round(c.width * 1.4); animated.push({ canvas: c, frames, fps: frames.length <= 4 ? 6 : 1.5, k }); }   // room for a wider frame
    const d = document.createElement('div');
    d.className = `g-cell ${kind}`;
    d.title = kind === 'interim' ? `shown as ${use}` : kind;
    d.append(c);
    d.insertAdjacentHTML('beforeend', `<div class="id">${frames ? `${id.replace(/-\d+$/, '')} (${frames.length})` : id}</div><div class="meta">${w0}x${h0}${kind === 'own' ? '' : ` ${kind}${kind === 'interim' ? `: ${use}` : ''}`}</div>`);
    return d;
  };

  const render = () => {
    animated.length = 0;
    const groups = new Map<string, string[]>();
    for (const id of ids) { const f = family(id); groups.set(f, [...(groups.get(f) ?? []), id]); }
    const loops = sets(ids);
    const own = ids.filter(id => !resolve(id, available).placeholder && resolve(id, available).use === id).length;
    root.innerHTML = `<div class="g-head"><b>Gallery</b> ${ids.length} pictures: ${own} their own,
      ${ids.length - own} interim or placeholder (amber: interim, red: placeholder) ·
      <label>height <input type="range" min="40" max="300" value="${tall}" id="g-tall"></label> ·
      <a href="${devUrl({})}">back to the game</a></div>`;
    const loopSection = document.createElement('div');
    loopSection.className = 'g-group';
    loopSection.innerHTML = '<h2>Animations and variants (looping)</h2>';
    const loopRow = document.createElement('div'); loopRow.className = 'g-row';
    for (const [stem, frames] of loops) loopRow.append(cell(frames[0], frames), Object.assign(document.createElement('span'), { hidden: true, textContent: stem }));
    loopSection.append(loopRow);
    root.append(loopSection);
    for (const [name, list] of groups) {
      const g = document.createElement('div'); g.className = 'g-group';
      g.innerHTML = `<h2>${name} (${list.length})</h2>`;
      const row = document.createElement('div'); row.className = 'g-row';
      list.forEach(id => row.append(cell(id)));
      g.append(row); root.append(g);
    }
    root.querySelector<HTMLInputElement>('#g-tall')!.addEventListener('change', e => { tall = Number((e.target as HTMLInputElement).value); render(); });
  };
  render();

  const t0 = performance.now();
  const tick = (now: number) => {
    for (const a of animated) {
      const id = a.frames[Math.floor(Math.max(0, now - t0) / 1000 * a.fps) % a.frames.length], g = a.canvas.getContext('2d')!;
      g.clearRect(0, 0, a.canvas.width, a.canvas.height);
      const img = art.get(id), w = 'naturalWidth' in img ? (img as HTMLImageElement).naturalWidth : (img as HTMLCanvasElement).width;
      const h = 'naturalHeight' in img ? (img as HTMLImageElement).naturalHeight : (img as HTMLCanvasElement).height;
      const dw = w * a.k, dh = h * a.k;                                                       // one scale for the whole set
      g.drawImage(img, (a.canvas.width - dw) / 2, a.canvas.height - dh, dw, dh);   // on one baseline, as in the game
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

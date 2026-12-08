/**
 * DEVELOPMENT ONLY (imported from main.ts behind import.meta.env.DEV, so none of it is in the build).
 *
 * The dev panel: press ` (backquote) or the small "dev" tab at the bottom left. It jumps to any day and scene of the first town
 * (each link reloads the page with the dev URL parameters in readme.md), resets the game, sets the speed, turns the
 * debug overlay on and off, and opens the gallery of every picture and animation and the capture of every scene for
 * review (`review/shots/`).
 */
import { DAYS, QUEUE } from '../config';
import type { GameState } from '../state/game';

/** The parameters that stay in the address from page to page: the speed and the debug overlay. */
const KEPT = ['speed', 'debug'];

/** The address for a game state asked for with the dev parameters, keeping the speed and the overlay. */
export function devUrl(params: Record<string, string | number | true>, keep: URLSearchParams = new URLSearchParams(location.search)): string {
  const q = new URLSearchParams();
  for (const k of KEPT) if (keep.has(k)) q.set(k, keep.get(k) ?? '');
  for (const [k, v] of Object.entries(params)) q.set(k, v === true ? '' : String(v));
  return `${location.pathname}?${q.toString().replace(/=(&|$)/g, '$1')}`;
}

const CSS = `
#dev-tab { position: fixed; left: 6px; bottom: 6px; z-index: 9998; font: 12px/1 monospace; padding: 4px 8px;
  background: #222c; color: #eee; border: 1px solid #666; border-radius: 4px; cursor: pointer; }
#dev-panel { position: fixed; left: 6px; bottom: 34px; z-index: 9999; max-height: calc(100vh - 50px); overflow: auto;
  font: 12px/1.4 monospace; background: #1b1b22f2; color: #ddd; border: 1px solid #555; border-radius: 6px; padding: 10px 12px; }
#dev-panel[hidden] { display: none; }
#dev-panel h3 { margin: 10px 0 4px; font-size: 12px; color: #fff; }
#dev-panel table { border-collapse: collapse; }
#dev-panel td, #dev-panel th { padding: 2px 4px; text-align: left; font-weight: normal; color: #aaa; }
#dev-panel a { color: #9cf; text-decoration: none; padding: 1px 4px; border: 1px solid #456; border-radius: 3px; display: inline-block; margin: 1px; }
#dev-panel a:hover { background: #345; }
#dev-panel a.on { background: #456; color: #fff; }
#dev-panel .now { color: #fc6; }
`;

export function mountDevPanel(current: () => GameState): void {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  const tab = document.createElement('button');
  tab.id = 'dev-tab'; tab.type = 'button'; tab.textContent = 'dev';
  const panel = document.createElement('div');
  panel.id = 'dev-panel'; panel.hidden = true;
  document.body.append(tab, panel);

  const here = new URLSearchParams(location.search);
  const a = (label: string, href: string, on = false) => `<a href="${href}"${on ? ' class="on"' : ''}>${label}</a>`;
  const speed = Number(here.get('speed') ?? 1);

  const render = () => {
    const s = current();
    // Only the first town: the others are the same days in another layout (reach them with ?town=N, readme.md).
    const rows = [0].map(town => {
      const days = Array.from({ length: DAYS }, (_, i) => {
        const day = i + 1;
        return `<td>${a(`d${day}`, devUrl({ reset: true, town, day }))}${a('pm', devUrl({ reset: true, town, day, phase: 'afternoon', served: 0 }))}${a('pm6', devUrl({ reset: true, town, day, phase: 'afternoon', served: 6 }))}</td>`;
      }).join('');
      const end = a('last', devUrl({ reset: true, town, day: 6 })) + a('book', devUrl({ reset: true, town, day: 6, phase: 'book' })) + a('leave', devUrl({ reset: true, town, day: 6, phase: 'leaving' }));
      return `<tr><th>town ${town}</th>${days}<td>${end}</td><td>${a('arrive', devUrl({ reset: true, town }))}</td></tr>`;
    }).join('');
    const speeds = [1, 2, 4, 8].map(k => {
      const q = new URLSearchParams(location.search); q.set('speed', String(k));
      return a(`${k}x`, `${location.pathname}?${q}`, speed === k);
    }).join('');
    const debugOn = here.has('debug'), dq = new URLSearchParams(location.search);
    if (debugOn) dq.delete('debug'); else dq.set('debug', '');
    panel.innerHTML = `
      <div class="now">town ${s.town}, day ${s.day}, ${s.phase}${s.phase === 'afternoon' ? `, served ${s.served} of ${QUEUE}` : ''}, picked ${s.flowers.filter(f => f.pickedDay !== null).length}</div>
      <h3>Jump to (morning: dN, afternoon: pm, after six served: pm6)</h3>
      <table>${rows}</table>
      <h3>Game</h3>
      ${a('reset: the welcome', devUrl({ reset: true }))}
      ${a(debugOn ? 'debug overlay: on' : 'debug overlay: off', `${location.pathname}?${dq.toString().replace(/=(&|$)/g, '$1')}`, debugOn)}
      <h3>Speed (the scenes; fades and the book keep their time)</h3>${speeds}
      <h3>Review</h3>
      ${a('gallery: every picture and animation', devUrl({ gallery: true }))}
      ${a('capture every scene to review/shots', devUrl({ capture: true }))}
      <div style="margin-top:8px;color:#888">\` toggles this panel</div>`;
  };
  const toggle = () => { panel.hidden = !panel.hidden; if (!panel.hidden) render(); };
  tab.addEventListener('click', toggle);
  addEventListener('keydown', e => { if (e.key === '`') { e.preventDefault(); toggle(); } });
}

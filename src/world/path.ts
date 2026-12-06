/**
 * Where she can walk to: a grid search around everything solid in a town,
 * straightened into a few clear legs. Pure; the meadow scene follows the route.
 */
import { W, H } from '../config';
import type { TownMap } from './towns';
import { blocked } from './movement';

type Point = { x: number; y: number };

const PATH_CELL = 12;
/** Where a click on a flower sends her: beside it, within picking reach. */
const BESIDE_FLOWER = { dx: 26, dy: 8 };

/** The spot beside flower `f` that a click on it walks her to. */
export const besideFlower = (f: Point): Point => ({ x: f.x + BESIDE_FLOWER.dx, y: f.y + BESIDE_FLOWER.dy });

/** Whether she can walk the straight line from a to b without touching anything solid. */
export const segmentClear = (a: Point, b: Point, m: TownMap) => {
  const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4));
  for (let i = 1; i <= n; i++) if (blocked(a.x + (b.x - a.x) * i / n, a.y + (b.y - a.y) * i / n, m)) return false;
  return true;
};

const cols = Math.ceil(W / PATH_CELL), rows = Math.ceil(H / PATH_CELL);
const centre = (i: number): Point => ({ x: (i % cols) * PATH_CELL + PATH_CELL / 2, y: Math.floor(i / cols) * PATH_CELL + PATH_CELL / 2 });
const openCellsOf = new Map<TownMap, Uint8Array>();   // per town; a map never changes

/** Per grid cell, 1 where she can stand at its centre, else 0. */
export function openCells(m: TownMap): Uint8Array {
  let open = openCellsOf.get(m);
  if (!open) {
    open = new Uint8Array(cols * rows);
    for (let i = 0; i < open.length; i++) { const c = centre(i); open[i] = blocked(c.x, c.y, m) ? 0 : 1; }
    openCellsOf.set(m, open);
  }
  return open;
}

function nearestOpen(open: Uint8Array, p: Point): number {
  let best = -1, bestD = Infinity;
  for (let i = 0; i < open.length; i++) if (open[i]) { const c = centre(i), d = Math.hypot(c.x - p.x, c.y - p.y); if (d < bestD) { bestD = d; best = i; } }
  return best;
}

/** Breadth-first from cell `start` over open cells (eight ways, no cutting corners), until `goal` is reached if given; each cell's predecessor, -1 where not reached. */
function search(open: Uint8Array, start: number, goal = -1): Int32Array {
  const prev = new Int32Array(open.length).fill(-1);
  prev[start] = start;
  const queue = [start];
  for (let q = 0; q < queue.length && (goal < 0 || prev[goal] < 0); q++) {
    const i = queue[q], c = i % cols, r = Math.floor(i / cols);
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nc = c + dc, nr = r + dr;
      if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
      const j = nr * cols + nc;
      if (!open[j] || prev[j] >= 0) continue;
      if (dr && dc && (!open[r * cols + nc] || !open[nr * cols + c])) continue;   // no cutting corners
      prev[j] = i;
      queue.push(j);
    }
  }
  return prev;
}

/** Per grid cell, 1 where the grid search can reach it from `from`, else 0. */
export function reachableCells(from: Point, m: TownMap): Uint8Array {
  const open = openCells(m), start = nearestOpen(open, from), reached = new Uint8Array(open.length);
  if (start < 0) return reached;
  search(open, start).forEach((p, i) => { if (p >= 0) reached[i] = 1; });
  return reached;
}

/**
 * A walkable route from `from` towards `to` around everything solid (grid search, then
 * straightened). When `to` is blocked (a click on the pond), it ends at the nearest open ground.
 */
export function findPath(from: Point, to: Point, m: TownMap): Point[] {
  if (!blocked(to.x, to.y, m) && segmentClear(from, to, m)) return [to];
  const open = openCells(m);
  const start = nearestOpen(open, from), goal = nearestOpen(open, to);
  if (start < 0 || goal < 0) return [to];
  const end = blocked(to.x, to.y, m) ? centre(goal) : to;
  const prev = search(open, start, goal);
  if (prev[goal] < 0) return [end];
  const cells: Point[] = [];
  for (let i = goal; i !== start; i = prev[i]) cells.unshift(centre(i));
  cells.push(end);
  const route: Point[] = [];
  let at = from;
  for (let i = 0; i < cells.length;) {
    let j = cells.length - 1;
    while (j > i && !segmentClear(at, cells[j], m)) j--;
    route.push(cells[j]);
    at = cells[j];
    i = j + 1;
  }
  return route;
}

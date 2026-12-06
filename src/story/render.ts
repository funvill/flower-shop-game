/**
 * Writes the per-day part of docs/01.script.md from src/story/script.ts, so the
 * wording is edited in one place. `npm run script` puts it between the markers;
 * tests/story.test.ts fails if the document and the data differ.
 * Imports only ./script, so Node can run it with its built-in type stripping.
 */
import { CAST, DOC, GIFTS, SCRIPT, type Bubble, type PersonId, type Turn } from './script';

export const SCRIPT_START = '<!-- script:start (generated from src/story/script.ts by npm run script; do not edit by hand) -->';
export const SCRIPT_END = '<!-- script:end -->';

const DAY_NAMES = ['one', 'two', 'three', 'four', 'five'];
const SERVED = 6;

const name = (p: PersonId): string => CAST[p].name;
const gift = (id: string) => {
  const g = GIFTS.find((x) => x.id === id);
  if (!g) throw new Error(`gift ${id} is not in GIFTS`);
  return g;
};
const isTreasure = (id: string | null): boolean => id !== null && CAST.some((p) => p.treasure === id);

function treasuresColumn(day: number): string {
  const served = SCRIPT[day].queue.slice(0, SERVED);
  const given = served.filter((t) => isTreasure(t.gift)).map((t) => `${name(t.person)}'s ${gift(t.gift!).label}`);
  const goneBefore = new Set(SCRIPT.slice(0, day).flatMap((d) => d.queue.map((t) => t.gift)).filter(isTreasure));
  const idle = served.filter((t) => t.gift === null);
  const restHaveNothing = idle.length > 0 && idle.every((t) => goneBefore.has(CAST[t.person].treasure));
  const list = given.length ? given.join(', ') : 'none (small gifts)';
  return restHaveNothing ? `${list}; the rest have nothing left` : list;
}

function queueSection(): string[] {
  const out = ['## Who is served each day', '', DOC.queue, '',
    '| Day | Served, in order | Go without | Treasured things given |', '|---|---|---|---|'];
  SCRIPT.forEach((d, i) => {
    const people = d.queue.map((t) => name(t.person));
    out.push(`| ${i + 1} | ${people.slice(0, SERVED).join(', ')} | ${people.slice(SERVED).join(', ')} | ${treasuresColumn(i)} |`);
  });
  for (const p of DOC.afterQueue) out.push('', p);
  return out;
}

function bubbleLine(b: Bubble): string {
  let who = `**${name(b.person)}**`;
  if (b.how) who += `, ${b.how}`;
  if (b.to !== null) who += `${b.how ? ',' : ''} to ${name(b.to)}`;
  return `- ${who}: "${b.line}"`;
}

function turnLines(t: Turn, place: number): string[] {
  const who = `**${name(t.person)}**`;
  const n = `${place + 1}.`;
  if (t.apology !== null) {
    return [
      `${n} ${who} (none left)${t.stage ? `, ${t.stage}` : ''}.`,
      `   *Seller:* "${t.apology}"`,
      ...(t.line !== null ? [`   ${who}: "${t.line}"`] : []),
    ];
  }
  if (t.line === null) return [`${n} ${who}: nods.`];
  const g = t.gift !== null ? gift(t.gift).note : `none${t.stage ? `; ${t.stage}` : ''}`;
  return [`${n} ${who}: "${t.line}"`, `   *Gift:* ${g}.`];
}

function daySection(i: number): string[] {
  const d = SCRIPT[i];
  const out = [`## Day ${DAY_NAMES[i]}`, '', DOC.days[i].intro, '',
    i === 0 ? '### In the meadow (speech bubbles; the player only overhears)' : '### In the meadow', ''];
  if (d.bubbles.length) out.push(...d.bubbles.map(bubbleLine));
  else out.push(DOC.days[i].silent);
  out.push('', '### At the cart', '');
  d.queue.forEach((t, place) => out.push(...turnLines(t, place)));
  return out;
}

/** Reasons in the order the plates first show them: the order each person is first served. */
function bookSection(): string[] {
  const order: PersonId[] = [];
  for (const d of SCRIPT) for (const t of d.queue.slice(0, SERVED)) if (!order.includes(t.person)) order.push(t.person);
  return ['## The book', '', DOC.book, '', ...order.map((p) => `- "${CAST[p].reason}"`)];
}

/** The generated part of docs/01.script.md: exactly the text between the two markers. */
export function renderScript(): string {
  const parts = [queueSection(), ...SCRIPT.map((_, i) => daySection(i)), bookSection()];
  return `\n\n${parts.map((p) => p.join('\n')).join('\n\n')}\n\n`;
}

/** `markdown` (with \n line endings) with the text between the markers replaced by renderScript(). */
export function spliceScript(markdown: string): string {
  const a = markdown.indexOf(SCRIPT_START);
  const b = markdown.indexOf(SCRIPT_END);
  if (a < 0 || b < a) throw new Error('docs/01.script.md is missing the script:start / script:end markers');
  return markdown.slice(0, a + SCRIPT_START.length) + renderScript() + markdown.slice(b);
}

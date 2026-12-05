import { FADED } from '../config';

const channel = (l: number) => Math.min(255, Math.max(0, Math.round(((l - 128) * FADED.contrast + 128) * FADED.brightness)));

/** The faded colour of one pixel: grey, a little flatter and a little darker. */
export function fadedPixel(r: number, g: number, b: number): [number, number, number] {
  const v = channel(0.299 * r + 0.587 * g + 0.114 * b);
  return [v, v, v];
}

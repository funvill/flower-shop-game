import { W, H } from './config';

const cv = document.querySelector<HTMLCanvasElement>('#cv');
const ctx = cv?.getContext('2d');
if (cv && ctx) {
  cv.width = W;
  cv.height = H;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, W, H);
}

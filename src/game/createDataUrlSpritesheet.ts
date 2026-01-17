type FrameColor = { r: number; g: number; b: number };

function drawPixelArtRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: FrameColor,
) {
  ctx.fillStyle = `rgb(${color.r}, ${color.g}, ${color.b})`;
  ctx.fillRect(x, y, w, h);
}

export function createPlayerSpritesheetDataUrl(): { url: string; frameWidth: number; frameHeight: number } {
  const frameWidth = 16;
  const frameHeight = 16;
  const frames = 4;

  const canvas = document.createElement('canvas');
  canvas.width = frameWidth * frames;
  canvas.height = frameHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to create canvas context');

  ctx.imageSmoothingEnabled = false;

  const frameColors: FrameColor[] = [
    { r: 255, g: 102, b: 153 },
    { r: 255, g: 153, b: 51 },
    { r: 102, g: 204, b: 255 },
    { r: 153, g: 255, b: 102 },
  ];

  for (let i = 0; i < frames; i++) {
    const ox = i * frameWidth;

    // Transparent background
    ctx.clearRect(ox, 0, frameWidth, frameHeight);

    // Body
    drawPixelArtRect(ctx, ox + 5, 6, 6, 7, frameColors[i]);

    // Head
    drawPixelArtRect(ctx, ox + 6, 3, 4, 3, { r: 255, g: 240, b: 220 });

    // Feet (simple walk cycle)
    if (i % 2 === 0) {
      drawPixelArtRect(ctx, ox + 5, 13, 2, 2, { r: 40, g: 40, b: 40 });
      drawPixelArtRect(ctx, ox + 9, 13, 2, 2, { r: 40, g: 40, b: 40 });
    } else {
      drawPixelArtRect(ctx, ox + 6, 13, 2, 2, { r: 40, g: 40, b: 40 });
      drawPixelArtRect(ctx, ox + 8, 13, 2, 2, { r: 40, g: 40, b: 40 });
    }
  }

  return {
    url: canvas.toDataURL('image/png'),
    frameWidth,
    frameHeight,
  };
}

export function createIsoTilesSpritesheetDataUrl(): { url: string; frameWidth: number; frameHeight: number } {
  // Each tile is a 64x32 diamond-ish sprite (drawn on a 64x32 canvas)
  const frameWidth = 64;
  const frameHeight = 32;
  const frames = 2;

  const canvas = document.createElement('canvas');
  canvas.width = frameWidth * frames;
  canvas.height = frameHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Failed to create canvas context');

  const ctx2d = ctx;

  ctx.imageSmoothingEnabled = false;

  function drawDiamond(ox: number, fill: string, stroke: string) {
    ctx2d.clearRect(ox, 0, frameWidth, frameHeight);

    ctx2d.beginPath();
    ctx2d.moveTo(ox + frameWidth / 2, 0);
    ctx2d.lineTo(ox + frameWidth, frameHeight / 2);
    ctx2d.lineTo(ox + frameWidth / 2, frameHeight);
    ctx2d.lineTo(ox, frameHeight / 2);
    ctx2d.closePath();

    ctx2d.fillStyle = fill;
    ctx2d.fill();

    ctx2d.strokeStyle = stroke;
    ctx2d.lineWidth = 2;
    ctx2d.stroke();

    // Simple highlight
    ctx2d.beginPath();
    ctx2d.moveTo(ox + frameWidth / 2, 2);
    ctx2d.lineTo(ox + frameWidth - 4, frameHeight / 2);
    ctx2d.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx2d.lineWidth = 2;
    ctx2d.stroke();
  }

  // Grass
  drawDiamond(0, '#2e8b57', '#184a2d');

  // Path
  drawDiamond(frameWidth, '#c2a36b', '#7a623b');

  return {
    url: canvas.toDataURL('image/png'),
    frameWidth,
    frameHeight,
  };
}

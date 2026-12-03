// HUD furniture shared by every frame: panels, the computing headline banner,
// resource chips and world-space threat labels. One palette with the world
// (render-world.js) so the HUD reads as part of the same picture.

import { PALETTE } from './render-world.js';

export const FONT = `'DejaVu Sans', 'Segoe UI', sans-serif`;
export const MONO = `'DejaVu Sans Mono', 'Courier New', monospace`;

export function panel(ctx, x, y, w, h, edge = PALETTE.panelEdge) {
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, { size = 16, colour = PALETTE.ink, font = FONT, weight = 700, align = 'left' } = {}) {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
  ctx.restore();
}

// The headline banner: a strip whose text is computed from live state by the caller
// (bank + rate − cost = result). Slogans are not allowed up here.
export function drawBanner(ctx, w, headline, subline, line3) {
  const h = line3 ? 88 : subline ? 64 : 44;
  ctx.save();
  ctx.fillStyle = 'rgba(10,13,18,0.92)';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = PALETTE.amber;
  ctx.fillRect(0, h - 2, w, 2);
  text(ctx, headline, w / 2, 30, { size: 21, colour: PALETTE.amber, font: MONO, align: 'center' });
  if (subline) text(ctx, subline, w / 2, 54, { size: 13.5, colour: PALETTE.dim, align: 'center', weight: 600 });
  if (line3) text(ctx, line3, w / 2, 78, { size: 13, colour: PALETTE.teal, align: 'center', weight: 700 });
  ctx.restore();
}

// A row of resource chips: each is a name, a value and the rate it is moving at.
export function drawChips(ctx, x, y, chips) {
  let cx = x;
  ctx.save();
  for (const chip of chips) {
    const w = chip.w || 168;
    panel(ctx, cx, y, w, 56, chip.edge || PALETTE.panelEdge);
    text(ctx, chip.name, cx + 12, y + 20, { size: 11.5, colour: PALETTE.dim, weight: 700 });
    text(ctx, chip.value, cx + 12, y + 45, { size: 19, colour: chip.colour || PALETTE.ink, font: MONO });
    if (chip.rate) text(ctx, chip.rate, cx + w - 10, y + 45, { size: 13, colour: chip.rateColour || PALETTE.teal, font: MONO, align: 'right' });
    cx += w + 10;
  }
  ctx.restore();
  return cx - x;
}

// A leader line from a car to its tag (screen space). The tag itself is threatTag:
// INTENT + DISTANCE/STATE + COUNTER. An unlabelled threat does not exist.
export function leaderLine(ctx, fromX, fromY, toX, toY, colour = PALETTE.red) {
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(fromX, fromY); ctx.lineTo(toX, toY); ctx.stroke();
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.arc(fromX, fromY, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function threatTag(ctx, x, y, w, title, sub, colour = PALETTE.red) {
  panel(ctx, x, y, w, 52, colour);
  text(ctx, title, x + 12, y + 22, { size: 14.5, colour });
  text(ctx, sub, x + 12, y + 42, { size: 12.5, colour: PALETTE.ink, weight: 600 });
}

// The damage diagram: a top-view car outline with every hurt part called out —
// percentage now, points lost in the incident, the cause, and what it costs in
// speed. Own failure, itemised and explained, the way the flight winners draw it.

import { panel, text, MONO } from './hud-banner.js';
import { PALETTE } from './render-world.js';
import { PARTS } from './damage-ledger.js';

export function drawDamageDiagram(ctx, x, y, damage, tyres, incident) {
  const w = 400, h = 300;
  panel(ctx, x, y, w, h, PALETTE.red);
  text(ctx, 'DAMAGE — WHAT THE CONTACT COST', x + 14, y + 24, { size: 13.5, colour: PALETTE.red });
  if (incident) text(ctx, incident, x + 14, y + 44, { size: 12.5, colour: PALETTE.dim, weight: 600 });

  // Car outline, top view, nose up.
  const cx = x + 78, cy = y + 158;
  ctx.save();
  ctx.strokeStyle = PALETTE.ink; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(cx - 26, cy - 74, 52, 148, 16); ctx.stroke();
  ctx.strokeStyle = damage.parts.WING < 90 ? PALETTE.red : PALETTE.dim;
  ctx.beginPath(); ctx.roundRect(cx - 34, cy - 84, 68, 10, 4); ctx.stroke(); // front wing (top)
  ctx.strokeStyle = damage.parts.FLOOR < 95 ? PALETTE.red : PALETTE.dim;
  ctx.beginPath(); ctx.roundRect(cx - 20, cy - 30, 40, 62, 8); ctx.stroke(); // floor
  ctx.strokeStyle = damage.parts.SIDEPOD < 95 ? PALETTE.red : PALETTE.dim;
  ctx.beginPath(); ctx.roundRect(cx - 33, cy - 6, 10, 34, 4); ctx.stroke();  // left sidepod
  ctx.beginPath(); ctx.roundRect(cx + 23, cy - 6, 10, 34, 4); ctx.stroke();  // right sidepod
  ctx.restore();

  // Callouts with bars.
  let ry = y + 78;
  const rows = [
    ...PARTS.map((p) => ({ label: p.label, pct: damage.parts[p.id], note: p.effectPer10 })),
    { label: 'TYRES', pct: Math.round(tyres.health), note: 'grip fades as health falls' },
  ];
  for (const r of rows) {
    const hurt = r.pct < 100;
    text(ctx, r.label, x + 128, ry, { size: 13, colour: hurt ? '#ffb59f' : PALETTE.ink });
    text(ctx, `${r.pct}%`, x + w - 14, ry, { size: 14, colour: hurt ? PALETTE.red : PALETTE.teal, font: MONO, align: 'right' });
    ctx.save();
    ctx.fillStyle = '#2a2f37'; ctx.fillRect(x + 128, ry + 6, w - 142, 6);
    ctx.fillStyle = hurt ? PALETTE.red : PALETTE.teal; ctx.fillRect(x + 128, ry + 6, (w - 142) * (r.pct / 100), 6);
    ctx.restore();
    ry += 34;
  }
  text(ctx, 'TOTAL COST NOW', x + 14, y + h - 32, { size: 11.5, colour: PALETTE.dim });
  text(ctx, `top speed −${damage.topSpeedLossKmh()} km/h · corner grip −${damage.gripLossPct()}%`,
    x + 14, y + h - 12, { size: 12.5, colour: PALETTE.amber, font: MONO });
  return { w, h };
}

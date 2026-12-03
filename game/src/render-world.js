// World rendering: one art direction everywhere — a night harbour circuit drawn
// flat: deep blue-green water and runoff, charcoal asphalt, warm floodlight pools
// at the corners, amber/teal HUD light. The same palette draws the panels, so the
// world and the HUD are one picture, not two layers.

import { pointAt } from './track-geometry.js';
import { CONE_MIN_M, CONE_MAX_M, CONE_HALF_WIDTH_M } from './config.js';

export const PALETTE = {
  water: '#0b2231', runoff: '#12291f', grass: '#14301f', asphalt: '#23262c',
  asphaltEdge: '#3a3f47', kerbA: '#c33d31', kerbB: '#e8e4da', line: '#cfd4da',
  amber: '#f2b035', teal: '#2fd3c6', red: '#e5483c', ink: '#e9edf2',
  dim: '#9aa7b4', panel: 'rgba(13,17,23,0.88)', panelEdge: '#46505c',
};

function ribbon(ctx, track, halfWidth, fill) {
  const sm = track.samples;
  ctx.beginPath();
  for (let i = 0; i <= sm.length; i++) {
    const a = sm[i % sm.length];
    const x = a.x + a.nx * halfWidth, y = a.y + a.ny * halfWidth;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  for (let i = sm.length - 1; i >= 0; i--) {
    const a = sm[i];
    ctx.lineTo(a.x - a.nx * halfWidth, a.y - a.ny * halfWidth);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

// Fills the screen behind the world (the harbour water), in screen space.
export function drawBackdrop(ctx, w, h) {
  ctx.fillStyle = PALETTE.water;
  ctx.fillRect(0, 0, w, h);
}

// Draws the circuit itself. The caller has already applied the camera transform.
export function drawWorld(ctx, track) {
  ctx.save();
  // Land mass under the circuit, then the runoff apron, then the asphalt.
  ribbon(ctx, track, track.width / 2 + 26, PALETTE.grass);
  ribbon(ctx, track, track.width / 2 + 7, PALETTE.runoff);
  ribbon(ctx, track, track.width / 2, PALETTE.asphalt);

  // Kerbs on corners: alternating red/white blocks along both edges.
  const sm = track.samples;
  for (let i = 0; i < sm.length; i += 2) {
    const a = sm[i];
    if (Math.abs(a.curve) < 0.0095) continue;
    for (const side of [1, -1]) {
      const x1 = a.x + a.nx * side * (track.width / 2 - 0.55);
      const y1 = a.y + a.ny * side * (track.width / 2 - 0.55);
      ctx.fillStyle = (i >> 1) % 2 === 0 ? PALETTE.kerbA : PALETTE.kerbB;
      ctx.beginPath(); ctx.arc(x1, y1, 0.62, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Edge lines + centre dashes.
  ctx.strokeStyle = PALETTE.asphaltEdge; ctx.lineWidth = 0.35;
  for (const side of [1, -1]) {
    ctx.beginPath();
    for (let i = 0; i <= sm.length; i++) {
      const a = sm[i % sm.length];
      const x = a.x + a.nx * side * (track.width / 2 - 0.4), y = a.y + a.ny * side * (track.width / 2 - 0.4);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(207,212,218,0.4)'; ctx.lineWidth = 0.28; ctx.setLineDash([3.2, 4.2]);
  ctx.beginPath();
  for (let i = 0; i <= sm.length; i++) {
    const a = sm[i % sm.length];
    if (i === 0) ctx.moveTo(a.x, a.y); else ctx.lineTo(a.x, a.y);
  }
  ctx.stroke();
  ctx.setLineDash([]);

  // Start/finish line.
  const s0 = pointAt(track, 0);
  ctx.save();
  ctx.translate(s0.x, s0.y);
  ctx.rotate(Math.atan2(s0.ty, s0.tx));
  for (let r = 0; r < 2; r++) for (let c = 0; c < 8; c++) {
    ctx.fillStyle = (r + c) % 2 ? '#101216' : '#e8e4da';
    ctx.fillRect(-0.8 + r * 0.8, -track.width / 2 + c * (track.width / 8), 0.8, track.width / 8);
  }
  ctx.restore();

  // Floodlight pools at every corner apex — the light that keeps night frames readable.
  for (const c of track.corners) {
    const p = pointAt(track, c.s, c.curve > 0 ? -track.width / 2 - 4 : track.width / 2 + 4);
    const g = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 30);
    g.addColorStop(0, 'rgba(255,196,92,0.34)');
    g.addColorStop(1, 'rgba(255,196,92,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(p.x, p.y, 34, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.arc(p.x, p.y, 0.55, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// The slipstream cone behind a car: a translucent wedge from CONE_MIN to CONE_MAX.
// The player's active cone burns amber; everyone else's is a faint draft hint.
export function drawCone(ctx, track, aheadCar, active) {
  const back = (dist, half) => {
    const p = pointAt(track, aheadCar.s - dist, aheadCar.d);
    return p;
  };
  const near = back(CONE_MIN_M, 0), far = back(CONE_MAX_M, 0);
  const nL = pointAt(track, aheadCar.s - CONE_MIN_M, aheadCar.d + 1.2);
  const nR = pointAt(track, aheadCar.s - CONE_MIN_M, aheadCar.d - 1.2);
  const fL = pointAt(track, aheadCar.s - CONE_MAX_M, aheadCar.d + CONE_HALF_WIDTH_M);
  const fR = pointAt(track, aheadCar.s - CONE_MAX_M, aheadCar.d - CONE_HALF_WIDTH_M);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(nL.x, nL.y); ctx.lineTo(fL.x, fL.y); ctx.lineTo(fR.x, fR.y); ctx.lineTo(nR.x, nR.y);
  ctx.closePath();
  ctx.fillStyle = active ? 'rgba(242,176,53,0.30)' : 'rgba(160,180,200,0.10)';
  ctx.fill();
  ctx.strokeStyle = active ? 'rgba(242,176,53,0.85)' : 'rgba(160,180,200,0.25)';
  ctx.lineWidth = 0.3;
  ctx.stroke();
  ctx.restore();
  return { near, far };
}

// Whole-track map for the standings board: sector-coloured ribbon, corner numbers,
// live car dots. Returns nothing; drawn in screen space inside the given box.
export function drawTrackMap(ctx, track, cars, x, y, w, h) {
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const a of track.samples) {
    minX = Math.min(minX, a.x); maxX = Math.max(maxX, a.x);
    minY = Math.min(minY, a.y); maxY = Math.max(maxY, a.y);
  }
  const sc = Math.min(w / (maxX - minX + 30), h / (maxY - minY + 30));
  const ox = x + w / 2 - ((minX + maxX) / 2) * sc;
  const oy = y + h / 2 - ((minY + maxY) / 2) * sc;
  const px = (wx, wy) => [ox + wx * sc, oy + wy * sc];
  const sectorColours = ['#2fd3c6', '#f2b035', '#e87fb0'];
  ctx.save();
  ctx.lineWidth = Math.max(2, track.width * sc);
  ctx.lineCap = 'round';
  for (let sec = 0; sec < 3; sec++) {
    ctx.strokeStyle = sectorColours[sec];
    ctx.beginPath();
    const from = track.sectors[sec], to = sec < 2 ? track.sectors[sec + 1] : track.length;
    let started = false;
    for (const a of track.samples) {
      if (a.s < from || a.s > to) continue;
      const [X, Y] = px(a.x, a.y);
      if (!started) { ctx.moveTo(X, Y); started = true; } else ctx.lineTo(X, Y);
    }
    ctx.stroke();
  }
  ctx.fillStyle = '#e9edf2';
  ctx.font = `700 ${Math.max(9, 11)}px 'DejaVu Sans', sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const c of track.corners) {
    const p = pointAt(track, c.s, c.curve > 0 ? -track.width - 4 : track.width + 4);
    const [X, Y] = px(p.x, p.y);
    ctx.fillText(String(c.num), X, Y);
  }
  for (const car of cars) {
    const p = pointAt(track, car.s, car.d);
    const [X, Y] = px(p.x, p.y);
    ctx.fillStyle = car.driver.colour;
    ctx.strokeStyle = '#0b0e13';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(X, Y, car.isPlayer ? 5 : 3.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

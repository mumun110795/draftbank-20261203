// Top-down cars in the same flat style as the world: a 4.4 m single-seater with a
// livery body, accent stripe, cockpit, wings and a number. Brake lights flare when
// the car is braking (Vex's brake-check telegraph), headlights pool ahead at night,
// and a burning car trails boost flame — spending you can see.

import { pointAt } from './track-geometry.js';

export function drawCar(ctx, track, car) {
  const p = pointAt(track, car.s, car.d);
  const ang = Math.atan2(p.ty, p.tx);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ang);

  // Headlight pool.
  const g = ctx.createRadialGradient(3.2, 0, 0.5, 3.2, 0, 8);
  g.addColorStop(0, 'rgba(255,220,150,0.22)');
  g.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(5.2, 0, 6.6, 3.4, 0, 0, Math.PI * 2); ctx.fill();

  // Boost flame while burning.
  if (car.burning) {
    ctx.fillStyle = 'rgba(47,211,198,0.75)';
    ctx.beginPath();
    ctx.moveTo(-2.4, -0.5); ctx.lineTo(-4.6 - Math.random() * 1.4, 0); ctx.lineTo(-2.4, 0.5);
    ctx.closePath(); ctx.fill();
  }

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.roundRect(-2.1, -0.85, 4.5, 2.0, 0.5); ctx.fill();

  // Tyres.
  ctx.fillStyle = '#0c0d10';
  for (const [tx, ty] of [[1.35, -1.12], [1.35, 1.12], [-1.45, -1.12], [-1.45, 1.12]]) {
    ctx.beginPath(); ctx.roundRect(tx - 0.42, ty - 0.24, 0.84, 0.48, 0.16); ctx.fill();
  }
  // Rear wing + body + nose.
  ctx.fillStyle = car.driver.accent;
  ctx.beginPath(); ctx.roundRect(-2.35, -1.25, 0.55, 2.5, 0.2); ctx.fill();
  ctx.fillStyle = car.driver.colour;
  ctx.beginPath();
  ctx.moveTo(2.45, 0);
  ctx.quadraticCurveTo(2.1, -0.62, 0.9, -0.78);
  ctx.lineTo(-1.9, -0.95);
  ctx.quadraticCurveTo(-2.3, 0, -1.9, 0.95);
  ctx.lineTo(0.9, 0.78);
  ctx.quadraticCurveTo(2.1, 0.62, 2.45, 0);
  ctx.fill();
  // Accent stripe + cockpit.
  ctx.fillStyle = car.driver.accent;
  ctx.fillRect(-1.7, -0.24, 3.1, 0.48);
  ctx.fillStyle = '#14161c';
  ctx.beginPath(); ctx.ellipse(-0.25, 0, 0.78, 0.52, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d8b25a';
  ctx.beginPath(); ctx.arc(-0.25, 0, 0.3, 0, Math.PI * 2); ctx.fill(); // helmet
  // Front wing, scaled by wing damage so damage is visible on the car itself.
  const wingW = 2.3 * (car.isPlayer ? Math.max(0.45, car.damage.parts.WING / 100) : 1);
  ctx.fillStyle = car.driver.accent;
  ctx.beginPath(); ctx.roundRect(2.2, -wingW / 2, 0.4, wingW, 0.15); ctx.fill();

  // Brake lights.
  if (car.brakeLight) {
    ctx.fillStyle = '#ff2d1e';
    ctx.shadowColor = '#ff2d1e'; ctx.shadowBlur = 6;
    ctx.fillRect(-2.42, -0.8, 0.22, 0.5);
    ctx.fillRect(-2.42, 0.3, 0.22, 0.5);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

// Name tag in SCREEN space (called with the car's projected position), so the
// label stays horizontal whatever the camera rotation is.
export function drawNameTag(ctx, sx, sy, car) {
  ctx.save();
  ctx.font = `700 12px 'DejaVu Sans', sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = car.driver.short;
  const w = ctx.measureText(label).width + 12;
  ctx.fillStyle = 'rgba(10,13,18,0.78)';
  ctx.beginPath(); ctx.roundRect(sx - w / 2, sy - 9, w, 18, 4); ctx.fill();
  ctx.fillStyle = car.isPlayer ? '#2fd3c6' : '#e9edf2';
  ctx.fillText(label, sx, sy + 1);
  ctx.restore();
}

// DRAFTBANK — boot and game loop. Modes: title → race → (TAB) standings board →
// receipt. With ?shot=<scene> the game instead stages one of the four dossier
// scenes from shots.js and renders it, frozen, for the screenshot pipeline.

import { VIEW_W, VIEW_H, RACE_LAPS, PLAYER_INDEX } from './config.js';
import { TRACKS, pointAt } from './track-geometry.js';
import { Race } from './race-sim.js';
import { LapTiming, runningOrder, gapSeconds, fmtTime } from './lap-timing.js';
import { draftState } from './slipstream-cone.js';
import { priceDilemma } from './dilemma-pricing.js';
import { buildReceipt } from './race-ledger.js';
import { Input } from './input.js';
import { drawBackdrop, drawWorld, drawCone, PALETTE } from './render-world.js';
import { drawCar, drawNameTag } from './render-cars.js';
import { drawBanner, drawChips, panel, text, threatTag, MONO } from './hud-banner.js';
import { drawDilemmaBox } from './dilemma-box.js';
import { drawVexPortrait } from './portrait-vex.js';
import { drawStandingsBoard } from './standings-board.js';
import { drawReceipt } from './receipt-screen.js';
import { setupScene } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 7);

const input = new Input();
let mode = 'title';
let track = TRACKS[0];
let race = null;
let timing = null;
let lastTs = 0;
let upgradePick = 0;

const totalCorners = TRACKS.reduce((a, t) => a + t.corners.length, 0);
const COUNTS = `8 DRIVERS · 3 TRACKS · ${totalCorners} CORNERS · 2 TYRE COMPOUNDS · ${RACE_LAPS} LAPS A RACE`;

function startRace(trackIdx) {
  track = TRACKS[trackIdx];
  race = new Race(track, seed);
  timing = new LapTiming(track, RACE_LAPS);
  mode = 'race';
}

function playerPos() {
  const order = runningOrder(race.cars.map((car) => ({ car, driver: car.driver })));
  return order.findIndex((e) => e.car.isPlayer) + 1;
}

function stepGame(dt) {
  const prevS = race.player.s;
  race.step(dt, {
    throttle: input.throttle, brake: input.brake, steer: input.steer, burn: input.burn,
  });
  timing.update(race.time, race.player.s, prevS);
  if (timing.finished && mode === 'race') mode = 'receipt';
}

function camForPlayer() {
  const p = race.player;
  const ahead = pointAt(track, p.s + p.v * 0.55 + 10, p.d * 0.45);
  return { cx: ahead.x, cy: ahead.y, scale: VIEW_W / 150, w: VIEW_W, h: VIEW_H, rot: -Math.atan2(ahead.ty, ahead.tx) };
}

// Camera: centres (cx, cy), scales, and rotates so the direction of travel at the
// anchor points right — the chase reads left-to-right in every frame.
function applyCam(cam) {
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(cam.scale, cam.scale);
  ctx.rotate(cam.rot || 0);
  ctx.translate(-cam.cx, -cam.cy);
}
function projectWith(cam) {
  const rot = cam.rot || 0;
  const cos = Math.cos(rot), sin = Math.sin(rot);
  return (car) => {
    const p = pointAt(track, car.s, car.d);
    const dx = p.x - cam.cx, dy = p.y - cam.cy;
    return [VIEW_W / 2 + (dx * cos - dy * sin) * cam.scale, VIEW_H / 2 + (dx * sin + dy * cos) * cam.scale];
  };
}

function drawWorldAndCars(cam) {
  drawBackdrop(ctx, VIEW_W, VIEW_H);
  ctx.save();
  applyCam(cam);
  drawWorld(ctx, track);
  // Cones: the player's active cone burns amber; AI draft cones are faint.
  for (const car of race.cars) {
    if (car === race.player) continue;
    const follower = race.cars.find((c) => c !== car && draftState(track, c, car));
    if (follower) drawCone(ctx, track, car, follower === race.player);
  }
  for (const car of race.cars) drawCar(ctx, track, car);
  ctx.restore();
  const project = projectWith(cam);
  for (const car of race.cars) {
    const [sx, sy] = project(car);
    drawNameTag(ctx, sx, sy - 30, car);
  }
}

function drawRaceHud() {
  const p = race.player;
  const pos = playerPos();
  const order = runningOrder(race.cars.map((car) => ({ car, driver: car.driver })));
  const aheadEntry = order[pos - 2];
  const draft = race.player.coneAhead ? draftState(track, p, race.player.coneAhead) : null;
  let headline;
  if (draft) {
    headline = `BANK ${p.bank.balance.toFixed(1)} + ${draft.rate}/s IN ${p.coneAhead.driver.short}’S CONE − 18.0 TO PULL OUT = ${(p.bank.balance - 18).toFixed(1)} LEFT IF YOU GO NOW`;
  } else if (aheadEntry) {
    headline = `P${pos} · GAP TO ${aheadEntry.car.driver.short} ${gapSeconds(track, p, aheadEntry.car).toFixed(1)}s · BANK ${p.bank.balance.toFixed(1)} — GET IN A CONE TO EARN`;
  } else {
    headline = `P1 · BANK ${p.bank.balance.toFixed(1)} · BEST LAP ${fmtTime(timing.bestLap)}`;
  }
  drawBanner(ctx, VIEW_W, headline, `LAP ${Math.min(timing.lap, RACE_LAPS)}/${RACE_LAPS} · ${track.name} · LAP TIME ${fmtTime(timing.currentLapTime(race.time))} · BEST ${fmtTime(timing.bestLap)}`);
  drawChips(ctx, 24, VIEW_H - 76, [
    { name: 'BOOST BANK', value: p.bank.balance.toFixed(1), rate: draft ? `+${draft.rate}/s` : '—', w: 168 },
    { name: 'TYRES', value: `${Math.round(p.tyres.health)}%`, w: 118 },
    { name: 'WING', value: `${Math.round(p.damage.parts.WING)}%`, w: 108 },
    { name: 'SPEED', value: `${Math.round(p.v * 3.6)} km/h`, w: 148 },
  ]);
  if (draft) {
    const ahead = p.coneAhead;
    const pricing = priceDilemma({
      gapS: draft.gapS, myTyres: p.tyres.health, theirTyres: ahead.tyres.health,
      bank: p.bank.balance, coneSeconds: p.coneTime, aheadIsVex: ahead.idx === 2, towBonus: draft.towBonus,
    });
    drawDilemmaBox(ctx, VIEW_W - 452, VIEW_H - 252, pricing, ahead.driver.short);
  }
  if (race.vex.state === 'ARMED' || race.vex.state === 'BRAKECHECK') {
    threatTag(ctx, 24, 84, 430, race.vex.intentLine(track, race.cars[2]), 'COUNTER: LIFT + JINK — OR BE PAST HIM ALREADY', PALETTE.red);
  }
}

function drawTitle() {
  drawBackdrop(ctx, VIEW_W, VIEW_H);
  ctx.save();
  ctx.globalAlpha = 0.5;
  const cam = { cx: track.samples[120].x, cy: track.samples[120].y, scale: VIEW_W / 260, w: VIEW_W, h: VIEW_H };
  applyCam(cam);
  drawWorld(ctx, track);
  ctx.restore();
  panel(ctx, 240, 150, 800, 470);
  text(ctx, 'DRAFTBANK', 640, 240, { size: 54, colour: PALETTE.amber, font: MONO, align: 'center' });
  text(ctx, 'THE SLIPSTREAM IS YOUR SALARY', 640, 276, { size: 17, align: 'center', colour: PALETTE.teal });
  text(ctx, 'BOOST IS NEVER GIVEN, ONLY EARNED — SIT IN A RIVAL’S SLIPSTREAM', 640, 322, { size: 14.5, align: 'center', weight: 600 });
  text(ctx, 'AND YOUR BANK FILLS AT +2.4/S; EVERY OVERTAKE IS PAID OUT OF THAT BANK.', 640, 346, { size: 14.5, align: 'center', weight: 600 });
  text(ctx, COUNTS, 640, 366, { size: 14, font: MONO, align: 'center', colour: PALETTE.dim });
  drawVexPortrait(ctx, 330, 396, 84);
  text(ctx, 'MARLO VEX defends the inside and brake-checks anyone who sits', 436, 428, { size: 14, weight: 600 });
  text(ctx, 'in his cone over 2.5 s. He is labelled, telegraphed — and beatable.', 436, 452, { size: 14, weight: 600 });
  text(ctx, 'DRIVE: ↑↓←→ or WASD · SPACE: pull out & burn the bank', 640, 540, { size: 14.5, align: 'center' });
  text(ctx, 'TAB: draft ledger · 1/2/3: pick a track · ENTER: race', 640, 568, { size: 14.5, align: 'center', colour: PALETTE.dim });
}

let scene = null;
if (shotName) {
  scene = setupScene(shotName);
  if (scene) { race = scene.race; track = scene.race.track; timing = scene.timing; }
}

function frame(ts) {
  const dt = Math.min(0.033, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);

  if (scene) {
    if (scene.cam) {
      drawBackdrop(ctx, VIEW_W, VIEW_H);
      ctx.save();
      applyCam(scene.cam);
      drawWorld(ctx, scene.race.track);
      const you = scene.race.player;
      if (shotName === 'cover') {
        const vex = scene.race.cars[2];
        if (draftState(scene.race.track, you, vex)) drawCone(ctx, scene.race.track, vex, true);
      }
      for (const car of scene.race.cars) drawCar(ctx, scene.race.track, car);
      ctx.restore();
      const project = projectWith(scene.cam);
      for (const car of scene.race.cars) {
        const [sx, sy] = project(car);
        if (sx > -40 && sx < VIEW_W + 40 && sy > 40 && sy < VIEW_H + 20) drawNameTag(ctx, sx, sy - 30, car);
      }
      scene.overlay(ctx, project);
    } else {
      drawBackdrop(ctx, VIEW_W, VIEW_H);
      scene.overlay(ctx, null);
    }
    window.__shotReady = true;
    requestAnimationFrame(frame);
    return;
  }

  if (mode === 'title') {
    drawTitle();
    if (input.take('Enter')) startRace(0);
    if (input.take('Digit1')) startRace(0);
    if (input.take('Digit2')) startRace(1);
    if (input.take('Digit3')) startRace(2);
  } else if (mode === 'race' || mode === 'board') {
    if (mode === 'race') stepGame(dt);
    drawWorldAndCars(camForPlayer());
    if (mode === 'board') {
      drawBanner(ctx, VIEW_W, 'THE DRAFT LEDGER — EVERY BANK IN THE FIELD, EARNED IN A CONE, NONE GIVEN', COUNTS);
      drawStandingsBoard(ctx, VIEW_W, VIEW_H, race, timing);
    } else {
      drawRaceHud();
    }
    if (input.take('Tab')) mode = mode === 'race' ? 'board' : 'race';
  } else if (mode === 'receipt') {
    drawWorldAndCars(camForPlayer());
    const pos = playerPos();
    const cleanSector = timing.bestSectors.some((b) => b !== null) &&
      !race.player.damage.events.some((e) => e.cause.includes('CONTACT'));
    const receipt = buildReceipt({ position: pos, player: race.player, cleanSector });
    drawBanner(ctx, VIEW_W, `P${pos} — ${receipt.prize} + ${receipt.bonus} − ${receipt.repairTotal} = $${receipt.net} NET · BANK ${receipt.bankLeft} CARRIES OVER`, 'DRAFTBANK · RACE LEDGER');
    drawReceipt(ctx, VIEW_W, VIEW_H, receipt, track.name);
    if (input.take('Enter')) { mode = 'title'; }
  }
  input.endFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

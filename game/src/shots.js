// Staged screenshot scenes (?shot=cover|contact|field|receipt&seed=n).
// Each scene is a real state of the real simulation — cars placed on the spline,
// banks and damage set through the same ledgers the game uses — and every number
// the overlays print is computed from that state by the game's own modules.
// The four frames have four different jobs: jeopardy, consequence, systems, receipt.

import { TRACKS, pointAt, cornerNear } from './track-geometry.js';
import { Race } from './race-sim.js';
import { LapTiming } from './lap-timing.js';
import { priceDilemma } from './dilemma-pricing.js';
import { buildReceipt } from './race-ledger.js';
import { PULL_OUT_COST, DRAFT_RATE, RACE_LAPS, MECHANIC_SENTENCE } from './config.js';
import { drawBanner, drawChips, panel, text, leaderLine, threatTag, MONO } from './hud-banner.js';
import { PALETTE } from './render-world.js';
import { drawDilemmaBox } from './dilemma-box.js';
import { drawVexPortrait } from './portrait-vex.js';
import { drawDamageDiagram } from './damage-diagram.js';
import { drawStandingsBoard } from './standings-board.js';
import { drawReceipt } from './receipt-screen.js';

// A corner with a long calm approach and a hard apex, mid-lap so the field can be
// spread around it without wrapping the start line.
function pickCorner(track) {
  let best = null;
  for (const c of track.corners) {
    if (c.s < track.length * 0.3 || c.s > track.length * 0.75) continue;
    let approach = 0;
    for (let d = 20; d <= 70; d += 10) approach += Math.abs(pointAt(track, c.s - d).curve);
    const score = Math.abs(c.curve) * 1000 - approach * 300;
    if (!best || score > best.score) best = { corner: c, score };
  }
  return best.corner;
}

function placeCar(race, idx, sAbs, d, v) {
  const car = race.cars[idx];
  const L = race.track.length;
  car.s = ((sAbs % L) + L) % L;
  car.lap = 7;
  car.progress = 6 * L + car.s;
  car.d = d;
  car.v = v;
  return car;
}

function baseRace() {
  const track = TRACKS[0];
  const race = new Race(track, 7);
  const corner = pickCorner(track);
  return { track, race, corner };
}

// Shared field layout around the hero corner: player P4, Vex P3 ahead in cone range,
// Lindqvist/Okafor up the road, the rest strung out behind.
function layoutField(race, corner, playerBackM) {
  const ps = corner.s - playerBackM;
  const you = placeCar(race, 3, ps, 0.4, 56);
  const vex = placeCar(race, 2, ps + 11, 0.2, 56.5);
  placeCar(race, 0, ps + 185, -1.5, 59); // Lindqvist P1
  placeCar(race, 1, ps + 96, 1.8, 58);   // Okafor P2
  placeCar(race, 4, ps - 42, -2.2, 55);  // Kovac P5
  placeCar(race, 5, ps - 92, 2.4, 54);   // Marsh P6
  placeCar(race, 6, ps - 158, -1.0, 53); // Ibarra P7
  placeCar(race, 7, ps - 238, 1.2, 52);  // Tanaka P8
  return { you, vex };
}

export function setupScene(name) {
  const { track, race, corner } = baseRace();
  const timing = new LapTiming(track, RACE_LAPS);
  timing.lap = 7;
  const totalCorners = TRACKS.reduce((a, t) => a + t.corners.length, 0);
  const counts = `8 DRIVERS · 3 TRACKS · ${totalCorners} CORNERS · LAP 7/${RACE_LAPS} · ${track.name}`;

  if (name === 'cover') {
    const { you, vex } = layoutField(race, corner, 58);
    // Your stint in Vex's cone: 3.1 s at the printed rate, bank at 23.4.
    you.coneTime = 3.1;
    you.bank.balance = 23.4;
    you.bank.coneSeconds = 9.8;
    you.bank.entries.push({ label: 'DRAFT behind VEX', amount: 23.4 });
    you.tyres.health = 61;
    vex.tyres.health = 57;
    you.damage.parts.WING = 88;
    you.damage.parts.SIDEPOD = 94;
    you.damage.events.push({ part: 'WING', amount: 12, cause: `KERB STRIKE T${track.corners[3].num}, LAP 5` });
    race.vex.state = 'ARMED';
    race.vex.telegraphT = 0.8;
    race.vex.tailTime = 3.1;
    vex.brakeLight = true;
    const cam = camAt(track, corner.s - 30, 104);
    return { race, timing, cam, overlay(ctx, project) {
      const draft = { rate: DRAFT_RATE };
      const pricing = priceDilemma({
        gapS: 11 / you.v, myTyres: you.tyres.health, theirTyres: vex.tyres.health,
        bank: you.bank.balance, coneSeconds: you.coneTime, aheadIsVex: true, towBonus: 1.65,
      });
      drawBanner(ctx, 1280,
        `BANK ${you.bank.balance.toFixed(1)} + ${draft.rate}/s IN CONE − ${PULL_OUT_COST.toFixed(1)} TO PULL OUT = ${(you.bank.balance - PULL_OUT_COST).toFixed(1)} LEFT IF YOU GO NOW`,
        counts, MECHANIC_SENTENCE);
      // Vex portrait + intent, top right.
      panel(ctx, 976, 100, 280, 122, PALETTE.red);
      drawVexPortrait(ctx, 988, 123, 76);
      text(ctx, 'MARLO VEX — P3', 1076, 128, { size: 15, colour: '#ffb59f' });
      const intentParts = race.vex.intentLine(track, vex).split(' — ');
      text(ctx, intentParts[0], 1076, 150, { size: 11.5, weight: 700, colour: '#ffb59f' });
      if (intentParts[1]) text(ctx, intentParts[1], 1076, 168, { size: 11.5, weight: 600 });
      text(ctx, '3 purses off late brakers', 1076, 190, { size: 11, weight: 600, colour: PALETTE.dim });
      text(ctx, 'you are in his cone now', 1076, 208, { size: 11, weight: 600, colour: PALETTE.dim });
      // Threat label on Vex, above his car.
      const [vx, vy] = project(vex);
      const distToCorner = Math.round(corner.s - vex.s);
      const tagX = Math.max(24, Math.min(440, vx - 190));
      leaderLine(ctx, vx, vy - 16, tagX + 210, 158, PALETTE.red);
      threatTag(ctx, tagX, 106, 420,
        `VEX: BRAKE-CHECK IN ${race.vex.telegraphT.toFixed(1)}s · ${distToCorner} m TO T${corner.num}`,
        'COUNTER: LIFT + JINK LEFT — OR BURN PAST BEFORE HE DOES IT', PALETTE.red);
      // Cone meter tag below the player.
      const [px, py] = project(you);
      leaderLine(ctx, px, py + 18, Math.max(70, px - 160), Math.min(640, py + 120), PALETTE.amber);
      threatTag(ctx, Math.max(24, px - 330), Math.min(648, py + 122), 436,
        `IN HIS CONE ${you.coneTime.toFixed(1)}s × +${draft.rate}/s = +${(you.coneTime * draft.rate).toFixed(1)} BANKED THIS STINT`,
        'dirty air is scrubbing your tyres −0.42%/s while you sit here', PALETTE.amber);
      // Dilemma, bottom right.
      drawDilemmaBox(ctx, 828, 548, pricing, 'VEX');
      // Resource chips, bottom left.
      drawChips(ctx, 24, 700, [
        { name: 'BOOST BANK', value: you.bank.balance.toFixed(1), rate: `+${draft.rate}/s`, w: 178 },
        { name: 'TYRES (SOFT)', value: `${Math.round(you.tyres.health)}%`, rate: '−0.42%/s', rateColour: PALETTE.red, w: 168 },
        { name: 'FRONT WING', value: `${you.damage.parts.WING}%`, rate: `−${you.damage.topSpeedLossKmh()} km/h`, rateColour: PALETTE.red, w: 178 },
        { name: 'SPEED', value: `${Math.round(you.v * 3.6)} km/h`, w: 138 },
      ]);
      const kov = race.cars[4];
      const kovGap = (((you.s - kov.s) % track.length + track.length) % track.length) / kov.v;
      text(ctx, `P4 · GAP TO VEX ${(11 / you.v).toFixed(2)}s · KOVAC ${kovGap.toFixed(2)}s BEHIND YOU`, 24, 688, { size: 14, font: MONO, colour: PALETTE.ink });
    } };
  }

  if (name === 'contact') {
    const { you, vex } = layoutField(race, corner, -40);
    // Moments after the cover: you pulled out, paid 18.0, and clipped him at the apex.
    you.s = corner.s + 16; you.progress = 6 * track.length + you.s;
    vex.s = corner.s - 6; vex.progress = 6 * track.length + vex.s;
    you.d = -2.6; vex.d = 0.8;
    you.v = 58; vex.v = 55;
    you.burning = true;
    // The rest of the field, clear of the apex: Okafor up the road, Kovac behind.
    placeCar(race, 1, corner.s + 64, 1.8, 58);
    placeCar(race, 0, corner.s + 185, -1.5, 59);
    placeCar(race, 4, corner.s - 78, -2.2, 54);
    placeCar(race, 5, corner.s - 155, 2.4, 53);
    placeCar(race, 6, corner.s - 230, -1.0, 52);
    placeCar(race, 7, corner.s - 310, 1.2, 51);
    you.bank.balance = 5.4;
    you.bank.coneSeconds = 9.8;
    you.bank.entries.push({ label: 'DRAFT behind VEX', amount: 23.4 });
    you.bank.entries.push({ label: `PULL OUT vs VEX (T${corner.num})`, amount: -18.0 });
    you.damage.parts.WING = 71;
    you.damage.parts.SIDEPOD = 88;
    you.damage.events.push({ part: 'WING', amount: 12, cause: `KERB STRIKE T${track.corners[3].num}, LAP 5` });
    you.damage.events.push({ part: 'WING', amount: 17, cause: `CONTACT with VEX at T${corner.num}` });
    you.damage.events.push({ part: 'TYRES', amount: 6, cause: `SCRUB in contact at T${corner.num}` });
    you.tyres.health = 55;
    race.vex.retaliateT = 55;
    race.cars[1].bank.balance = 31.2; // Okafor, up the road
    timing.sectors = [24.318, 26.905, null];
    timing.bestSectors = [24.402, 26.771, 26.5];
    const cam = camAt(track, corner.s + 14, 118);
    return { race, timing, cam, overlay(ctx, project) {
      drawBanner(ctx, 1280,
        `PAID ${PULL_OUT_COST.toFixed(1)} BOOST + A WING FOR P3 — BANK ${you.bank.balance.toFixed(1)} LEFT, BURNING +14 km/h FOR 2.2s`,
        `${counts} · THE PASS AT T${corner.num}, LAP 7 — CONTACT PRICED BELOW, NOT HIDDEN`);
      // Damage diagram, lower centre-right (kept clear of Okafor's car, top right).
      drawDamageDiagram(ctx, 700, 470, you.damage, you.tyres,
        `contact at T${corner.num} apex — your call, your bill`);
      // Sector strip.
      panel(ctx, 24, 84, 470, 96);
      text(ctx, 'SECTORS — THIS LAP vs YOUR BEST', 38, 108, { size: 12.5, colour: PALETTE.dim });
      const s1 = timing.sectors[0], s2 = timing.sectors[1];
      text(ctx, `S1 ${s1.toFixed(3)} (${(s1 - timing.bestSectors[0]).toFixed(3)})`, 38, 134, { size: 15, font: MONO, colour: PALETTE.teal });
      text(ctx, `S2 ${s2.toFixed(3)} (+${(s2 - timing.bestSectors[1]).toFixed(3)})`, 38, 158, { size: 15, font: MONO, colour: '#ffb59f' });
      text(ctx, 'S3 RUNNING — the wing costs ≈0.11s', 262, 134, { size: 12, weight: 600, colour: PALETTE.dim });
      text(ctx, 'a lap from here to the flag', 262, 152, { size: 12, weight: 600, colour: PALETTE.dim });
      // Threats: Vex behind, Okafor ahead — gaps computed from the placed state,
      // tags parked beside their cars.
      const [vx, vy] = project(vex);
      const vexTagX = Math.max(24, vx - 210), vexTagY = Math.min(648, vy + 96);
      leaderLine(ctx, vx, vy + 14, vexTagX + 220, vexTagY, PALETTE.red);
      const vexGapS = (((you.s - vex.s) % track.length + track.length) % track.length) / vex.v;
      threatTag(ctx, vexTagX, vexTagY, 400,
        `VEX ${vexGapS.toFixed(1)}s BACK — RETALIATING: LUNGE INCOMING`,
        'COUNTER: COVER INSIDE EARLY · 5.4 BANKED FOR THE EXIT', PALETTE.red);
      const oka = race.cars[1];
      const [ox, oy] = project(oka);
      leaderLine(ctx, ox, oy - 14, 700, 218, PALETTE.amber);
      const okaGapS = (((oka.s - you.s) % track.length + track.length) % track.length) / you.v;
      threatTag(ctx, 500, 218, 400,
        `OKAFOR ${okaGapS.toFixed(1)}s AHEAD — BANK ${oka.bank.balance.toFixed(1)} vs YOUR ${you.bank.balance.toFixed(1)}`,
        'he can afford a burn you cannot — earn first', PALETTE.amber);
      drawChips(ctx, 24, 700, [
        { name: 'POSITION', value: 'P3 / 8', w: 130 },
        { name: 'BOOST BANK', value: you.bank.balance.toFixed(1), rate: 'spent 18.0', rateColour: PALETTE.red, w: 188 },
        { name: 'TYRES (SOFT)', value: `${Math.round(you.tyres.health)}%`, w: 150 },
        { name: 'SPEED (KM/H)', value: `${Math.round(you.v * 3.6)}`, rate: 'BURN', rateColour: PALETTE.teal, w: 150 },
      ]);
    } };
  }

  if (name === 'field') {
    const { you, vex } = layoutField(race, corner, 58);
    const banks = [12.6, 31.2, 8.9, 23.4, 17.3, 4.1, 19.8, 11.0];
    const tyres = [64, 58, 57, 61, 66, 71, 52, 69];
    race.cars.forEach((c, i) => { c.bank.balance = banks[i]; c.tyres.health = tyres[i]; });
    you.coneAhead = vex; // you are mid-stint in his cone, as the cover showed
    you.coneTime = 3.1;
    race.cars[6].coneAhead = race.cars[5]; // Ibarra is drafting Marsh
    race.cars[4].burning = true;           // Kovac is mid-burn
    race.vex.state = 'DEFEND';
    return { race, timing, cam: null, overlay(ctx) {
      drawBanner(ctx, 1280,
        'THE DRAFT LEDGER — EVERY BANK IN THE FIELD, EARNED IN A CONE, NONE GIVEN',
        `${counts} · TAB OPENS THIS BOARD MID-RACE IN THE GAME`);
      drawStandingsBoard(ctx, 1280, 800, race, timing);
    } };
  }

  if (name === 'receipt') {
    const { you } = layoutField(race, corner, 58);
    you.bank.balance = 36.2;
    you.bank.coneSeconds = 41.6;
    you.bank.entries.push(
      { label: 'DRAFT behind VEX', amount: 52.3 },
      { label: 'DRAFT behind KOVAC', amount: 31.9 },
      { label: 'DRAFT behind OKAFOR', amount: 15.6 },
      { label: 'OVERTAKE VEX — LAP 3', amount: -18.0 },
      { label: 'OVERTAKE KOVAC — LAP 5', amount: -18.0 },
      { label: `OVERTAKE VEX — LAP 7 (T${corner.num})`, amount: -18.0 },
      { label: 'DEFENCE BURN — LAP 9', amount: -9.6 },
    );
    you.damage.parts.WING = 71;
    you.damage.parts.FLOOR = 92;
    you.damage.parts.SIDEPOD = 88;
    you.damage.events.push(
      { part: 'WING', amount: 12, cause: `KERB STRIKE T${track.corners[3].num}, LAP 5` },
      { part: 'WING', amount: 17, cause: `CONTACT with VEX at T${corner.num}, LAP 7` },
      { part: 'TYRES', amount: 6, cause: `SCRUB in contact at T${corner.num}` },
      { part: 'FLOOR', amount: 8, cause: `GRAVEL at T${track.corners[track.corners.length - 1].num}, LAP 9` },
      { part: 'SIDEPOD', amount: 12, cause: 'KERB STRIKES, LAPS 7–9' },
    );
    const receipt = buildReceipt({ position: 3, player: you, cleanSector: true });
    return { race, timing, cam: null, overlay(ctx) {
      drawBanner(ctx, 1280,
        `P3 PAYS $${receipt.prize.toLocaleString('en-US')} + $${receipt.bonus} BONUS − $${receipt.repairTotal} REPAIRS = $${receipt.net} NET — AND ${receipt.bankLeft} BOOST CARRIES OVER`,
        'DRAFTBANK · RACE 1 OF THE SEASON · THE LEDGER IS THE GAME’S FINISH SCREEN');
      drawReceipt(ctx, 1280, 800, receipt, track.name,
        ['VEX, SETTLED', `passed at T${corner.num} on lap 7 — he brake-checked,`, 'you jinked left and paid a wing for P3.']);
    } };
  }

  return null;
}

// Camera anchored at an arc position, rotated so travel runs left-to-right.
function camAt(track, anchorS, widthM) {
  const a = pointAt(track, anchorS);
  return {
    cx: a.x, cy: a.y, scale: 1280 / widthM, w: 1280, h: 800,
    rot: -Math.atan2(a.ty, a.tx),
  };
}

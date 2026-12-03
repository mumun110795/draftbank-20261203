// The standings board (TAB in the game, frame 3 of the dossier): the full field as
// a draft ledger — position, gap, boost bank, tyres and a written intent per driver —
// beside the sector-coloured track map, over a catalogue strip that counts the game's
// content (the corner total is summed from the track data, not asserted).

import { panel, text, MONO } from './hud-banner.js';
import { PALETTE, drawTrackMap } from './render-world.js';
import { TRACKS } from './track-geometry.js';
import { runningOrder, gapSeconds } from './lap-timing.js';
import { RACE_LAPS } from './config.js';

export function drawStandingsBoard(ctx, W, H, race, timing) {
  panel(ctx, 24, 84, W - 48, H - 108);
  text(ctx, `DRAFT LEDGER — ${race.track.name} · LAP ${Math.min(timing.lap, RACE_LAPS)}/${RACE_LAPS}`, 44, 118,
    { size: 19, colour: PALETTE.amber, font: MONO });
  text(ctx, 'every bank below was earned in a cone — nobody starts with boost', 44, 140, { size: 13, colour: PALETTE.dim, weight: 600 });

  // Table.
  const entries = race.cars.map((car) => ({ car, driver: car.driver }));
  const order = runningOrder(entries);
  const tx = 44, tw = 700;
  let ry = 168;
  text(ctx, 'POS  DRIVER        GAP      BANK   TYRES  INTENT', tx, ry, { size: 12.5, colour: PALETTE.dim, font: MONO });
  ry += 10;
  ctx.save(); ctx.strokeStyle = PALETTE.panelEdge; ctx.beginPath(); ctx.moveTo(tx, ry); ctx.lineTo(tx + tw, ry); ctx.stroke(); ctx.restore();
  order.forEach((e, i) => {
    ry += 27;
    const car = e.car;
    const leader = order[0].car;
    const gap = i === 0 ? '—' : `+${gapSeconds(race.track, car, leader).toFixed(1)}s`;
    let intent = 'HOLD';
    if (car.idx === 2) intent = race.vex.state === 'ARMED' ? 'BRAKE-CHECK ARMED' : race.vex.state.toLowerCase().toUpperCase();
    else if (car.coneAhead) intent = `DRAFT ${car.coneAhead.driver.short} +2.4/s`;
    else if (car.burning) intent = 'BURNING BANK';
    const you = car.isPlayer;
    if (you) { ctx.save(); ctx.fillStyle = 'rgba(47,211,198,0.13)'; ctx.fillRect(tx - 6, ry - 17, tw + 12, 23); ctx.restore(); }
    text(ctx, `P${i + 1}`, tx, ry, { size: 14.5, font: MONO, colour: you ? PALETTE.teal : PALETTE.ink });
    ctx.save(); ctx.fillStyle = car.driver.colour; ctx.fillRect(tx + 38, ry - 11, 12, 12); ctx.restore();
    text(ctx, car.driver.name, tx + 58, ry, { size: 14.5, weight: 700 });
    text(ctx, gap, tx + 218, ry, { size: 14, font: MONO });
    text(ctx, car.bank.balance.toFixed(1), tx + 300, ry, { size: 14, font: MONO, colour: PALETTE.amber });
    text(ctx, `${Math.round(car.tyres.health)}%`, tx + 372, ry, { size: 14, font: MONO, colour: car.tyres.health < 60 ? PALETTE.red : PALETTE.ink });
    text(ctx, intent, tx + 440, ry, { size: 13, weight: 600, colour: car.idx === 2 ? '#ffb59f' : PALETTE.dim });
  });

  // Track map with live dots + sector legend.
  drawTrackMap(ctx, race.track, race.cars, 776, 150, 452, 300);
  text(ctx, 'SECTORS 1·2·3 = TEAL·AMBER·PINK', 776, 470, { size: 11.5, colour: PALETTE.dim, weight: 600 });
  text(ctx, 'dots = live positions · numbers = corners', 776, 488, { size: 11.5, colour: PALETTE.dim, weight: 600 });

  // How to read the board — the systems, explained in the frame itself.
  const ey = 486;
  text(ctx, 'HOW TO READ THIS BOARD', 44, ey, { size: 13, colour: PALETTE.teal });
  text(ctx, 'BANK — boost earned only inside a slipstream cone (+2.4/s). It is spent on burns:', 44, ey + 24, { size: 12.5, weight: 600, colour: PALETTE.dim });
  text(ctx, 'a pass costs 18.0, so a driver with 5.4 banked cannot attack — the table is the strategy.', 44, ey + 44, { size: 12.5, weight: 600, colour: PALETTE.dim });
  text(ctx, 'INTENT — what each driver is doing this lap. VEX DEFEND means the inside is covered', 44, ey + 70, { size: 12.5, weight: 600, colour: PALETTE.dim });
  text(ctx, 'and his brake-check arms the moment a tail sits 2.5s in his cone. Watch the P3 row.', 44, ey + 90, { size: 12.5, weight: 600, colour: PALETTE.dim });

  // Catalogue strip: the content, counted.
  const totalCorners = TRACKS.reduce((a, t) => a + t.corners.length, 0);
  let cx = 44;
  const cy = H - 118;
  text(ctx, `THE GAME, COUNTED: 8 DRIVERS · 3 TRACKS · ${totalCorners} CORNERS · 2 TYRE COMPOUNDS · ${RACE_LAPS} LAPS A RACE`, 44, cy - 8, { size: 13, colour: PALETTE.amber, font: MONO });
  for (const t of TRACKS) {
    const w = 368;
    panel(ctx, cx, cy + 6, w, 62, t === race.track ? PALETTE.teal : PALETTE.panelEdge);
    text(ctx, t.name, cx + 12, cy + 30, { size: 15 });
    text(ctx, `${t.corners.length} corners · ${(t.length / 1000).toFixed(2)} km · ${t.note}`, cx + 12, cy + 52, { size: 12, colour: PALETTE.dim, weight: 600 });
    cx += w + 14;
  }
}

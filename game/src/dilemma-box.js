// The priced dilemma box: the design heart of the cover. Two options, both priced
// from live state by dilemma-pricing.js — pull out now (pay the burn, take the pass
// chance) or stay in the cone (earn more, lose time, feed Vex's brake-check risk).

import { panel, text, MONO, FONT } from './hud-banner.js';
import { PALETTE } from './render-world.js';

export function drawDilemmaBox(ctx, x, y, pricing, aheadName) {
  const w = 428, h = 178;
  panel(ctx, x, y, w, h, PALETTE.amber);
  text(ctx, 'THE CALL — TWO PRICED OPTIONS', x + 14, y + 24, { size: 13, colour: PALETTE.amber });
  const { pullOut, stay } = pricing;
  // Option A: pull out.
  text(ctx, `A · PULL OUT NOW`, x + 14, y + 52, { size: 16, colour: PALETTE.teal });
  text(ctx, pullOut.affordable ? 'PAY' : 'CANNOT PAY', x + w - 14, y + 52,
    { size: 13, colour: pullOut.affordable ? PALETTE.teal : PALETTE.red, align: 'right', font: MONO });
  text(ctx, `spend ${pullOut.cost.toFixed(1)} boost · pass chance ${pullOut.passChance}%`,
    x + 14, y + 74, { size: 13.5, weight: 600 });
  text(ctx, `gain ≈${pullOut.gainS}s if it lands · bank after: ${pullOut.bankAfter}`,
    x + 14, y + 94, { size: 13.5, weight: 600 });
  // Option B: stay.
  text(ctx, `B · STAY IN ${aheadName}’S CONE ${stay.seconds.toFixed(0)}s MORE`, x + 14, y + 124, { size: 16, colour: PALETTE.amber });
  text(ctx, `+${stay.earn} bank · −${stay.loseS}s this lap${stay.brakeRisk > 0 ? ` · BRAKE-CHECK RISK ${stay.brakeRisk}%` : ' · no brake-check risk'}`,
    x + 14, y + 146, { size: 13.5, weight: 600, colour: stay.brakeRisk > 0 ? '#ffb59f' : PALETTE.ink });
  text(ctx, 'SPACE = pull out & burn · do nothing = stay and earn', x + 14, y + 168, { size: 12, colour: PALETTE.dim, weight: 600 });
  return { w, h };
}

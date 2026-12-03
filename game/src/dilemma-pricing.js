// The priced dilemma, computed live whenever the player sits in a cone:
// PULL OUT NOW (pay the burn cost, take the pass chance) vs STAY (keep earning,
// lose lap time, and — behind Vex — run the brake-check risk up). Both sides are
// priced from the same state the player can see; the numbers on the box are the
// numbers this function returns, never hand-written.

import { PULL_OUT_COST, DRAFT_RATE, VEX_TOLERANCE_S } from './config.js';

// passChance: from the gap (closer = better), the tyre delta (fresher = better)
// and whether the burn is affordable at all.
export function priceDilemma({ gapS, myTyres, theirTyres, bank, coneSeconds, aheadIsVex, towBonus }) {
  const chance = Math.max(4, Math.min(96,
    45 + (0.9 - gapS) * 45 + (myTyres - theirTyres) * 0.8 + towBonus * 2));
  const pullOut = {
    cost: PULL_OUT_COST,
    affordable: bank >= PULL_OUT_COST,
    passChance: Math.round(chance),
    gainS: +(0.55 + gapS * 0.8).toFixed(1), // track position time won if the pass lands
    bankAfter: +(bank - PULL_OUT_COST).toFixed(1),
  };
  const staySeconds = 2.0;
  const stay = {
    seconds: staySeconds,
    earn: +(DRAFT_RATE * staySeconds).toFixed(1),
    loseS: 0.6, // following pace deficit over those 2 s
    brakeRisk: aheadIsVex
      ? Math.round(Math.min(92, Math.max(0, (coneSeconds + staySeconds - VEX_TOLERANCE_S)) * 26))
      : 0,
  };
  return { pullOut, stay };
}

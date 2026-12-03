// Tyre wear: the second resource. Wear accrues from distance, from cornering load
// above the recommended speed, and — the cost of drafting — from scrub while sitting
// in a cone (dirty air chews the fronts). Grip fades with wear, which is what makes
// the dilemma real: staying in the cone earns boost but spends tyre.

import { COMPOUNDS } from './config.js';

export class Tyres {
  constructor(compoundId) {
    this.compound = COMPOUNDS.find((c) => c.id === compoundId) || COMPOUNDS[0];
    this.health = 100; // percent remaining
  }

  // One tick. loadK = |curvature| at the car, overV = amount above recommended speed.
  tick(dt, { distM, loadK, overV, inCone }) {
    let wear = (distM / 4180) * this.compound.wearPerLap;      // baseline per-lap wear
    wear += Math.max(0, overV) * dt * 0.055;                     // sliding above the limit
    wear += loadK * distM * 0.0016;                              // cornering load
    if (inCone) wear += dt * 0.42;                               // dirty-air scrub in the cone
    this.health = Math.max(0, this.health - wear);
    return wear;
  }

  // Contact scrub: a fixed chunk, itemised in the damage ledger.
  scrub(amount, ledger, label) {
    this.health = Math.max(0, this.health - amount);
    if (ledger) ledger.add('TYRES', amount, label);
  }

  grip() {
    // 100% health = compound grip; at 40% health the car has lost ~9% of corner speed.
    return this.compound.grip * (0.91 + 0.09 * (this.health / 100));
  }
}

// The rest of the field: seven AI drivers who follow the racing line, manage their
// own boost banks (they draft and burn exactly like the player), and carry a simple
// readable intent each — HOLD, DRAFT (sitting in a cone, earning), BURN (spending on
// a pass), or DEFEND. Their banks and intents are what the standings board prints.

import { pointAt, gapMetres } from './track-geometry.js';
import { draftState } from './slipstream-cone.js';
import { PULL_OUT_COST } from './config.js';

// Racing-line lateral target: swing out before a corner, clip the apex, run wide out.
export function racingLineOffset(track, s) {
  const ahead1 = pointAt(track, s + 18);
  const ahead2 = pointAt(track, s + 46);
  const curve = ahead2.curve;
  if (Math.abs(curve) < 0.004) return 0;
  const side = curve > 0 ? -1 : 1; // approach from the outside
  const entryBlend = Math.min(1, Math.abs(ahead1.curve) * 60);
  return side * (track.width / 2 - 2.6) * Math.max(0.25, entryBlend);
}

export class FieldBrain {
  constructor(driver, rng) {
    this.driver = driver;
    this.intent = 'HOLD';
    this.thinkT = rng() * 0.4;
    this.weave = (rng() - 0.5) * 1.2;
  }

  // Returns { targetD, burn } for this tick.
  update(dt, track, car, field) {
    this.thinkT -= dt;
    // Am I drafting someone?
    let myDraft = null;
    for (const o of field) {
      if (o === car) continue;
      const st = draftState(track, car, o.car);
      if (st) { myDraft = { st, other: o }; break; }
    }
    // Is someone close behind me?
    let behind = null;
    for (const o of field) {
      if (o === car) continue;
      const g = gapMetres(track, car.s, o.car.s);
      if (g < 12) { behind = o; break; }
    }
    if (this.thinkT <= 0) {
      this.thinkT = 0.3;
      if (myDraft && car.bank.balance >= PULL_OUT_COST && myDraft.st.gapM < 13) this.intent = 'BURN';
      else if (myDraft) this.intent = 'DRAFT';
      else if (behind) this.intent = 'DEFEND';
      else this.intent = 'HOLD';
    }
    let targetD = racingLineOffset(track, car.s) + this.weave;
    let burn = false;
    if (this.intent === 'BURN' && myDraft) {
      burn = car.bank.balance > 0.5;
      targetD = myDraft.other.car.d + (myDraft.other.car.d > car.d ? -3.4 : 3.4); // pull out to the open side
    } else if (this.intent === 'DRAFT' && myDraft) {
      targetD = myDraft.other.car.d; // sit square in the cone and earn
    } else if (this.intent === 'DEFEND') {
      targetD = -2.6;
    }
    return { targetD, burn };
  }
}

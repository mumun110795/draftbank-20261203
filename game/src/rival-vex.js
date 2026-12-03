// MARLO VEX — the named rival. His portrait is on the cover; his intent is printed
// before he acts on it. Vex defends the inside line, and he brake-checks: sit in his
// slipstream cone longer than his tolerance (2.5 s) and he stands on the brakes,
// telegraphed 0.8 s ahead by flashing brake lights and a HUD warning. After he has
// been passed he turns retaliatory for a lap: he will lunge at the next slow corner.
//
// States: CRUISE → DEFEND (a car within 14 m behind) → ARMED (tolerance exceeded,
// telegraph running) → BRAKECHECK (0.5 s hard brake) → COOLDOWN; RETALIATE for one
// lap after being passed.

import { VEX_TOLERANCE_S } from './config.js';
import { gapMetres } from './track-geometry.js';

export class VexBrain {
  constructor() {
    this.state = 'CRUISE';
    this.tailTime = 0;       // seconds the current tail has sat in his cone
    this.telegraphT = 0;
    this.brakeT = 0;
    this.cooldownT = 0;
    this.retaliateT = 0;
    this.tail = null;        // the car currently drafting him
  }

  // follower: the car directly behind Vex (or null). Returns a control overlay the
  // generic driver physics applies: { brake: 0..1, defendOffset: metres|null }.
  update(dt, track, vex, follower, followerInCone) {
    const out = { brake: 0, defendOffset: null };
    if (this.retaliateT > 0) this.retaliateT -= dt;
    if (this.cooldownT > 0) this.cooldownT -= dt;

    const gap = follower ? gapMetres(track, follower.s, vex.s) : Infinity;
    this.tail = followerInCone ? follower : null;
    if (followerInCone) this.tailTime += dt; else this.tailTime = Math.max(0, this.tailTime - dt * 2);

    switch (this.state) {
      case 'CRUISE':
        if (gap < 14) this.state = 'DEFEND';
        if (this.tailTime > VEX_TOLERANCE_S && this.cooldownT <= 0) { this.state = 'ARMED'; this.telegraphT = 0.8; }
        break;
      case 'DEFEND':
        out.defendOffset = -2.6; // take the inside (right) line early
        if (gap > 20) this.state = 'CRUISE';
        if (this.tailTime > VEX_TOLERANCE_S && this.cooldownT <= 0) { this.state = 'ARMED'; this.telegraphT = 0.8; }
        break;
      case 'ARMED':
        out.defendOffset = -2.6;
        this.telegraphT -= dt;
        if (!followerInCone) { this.state = 'DEFEND'; }
        else if (this.telegraphT <= 0) { this.state = 'BRAKECHECK'; this.brakeT = 0.5; }
        break;
      case 'BRAKECHECK':
        out.brake = 1;
        this.brakeT -= dt;
        if (this.brakeT <= 0) { this.state = 'COOLDOWN'; this.cooldownT = 6; this.tailTime = 0; }
        break;
      case 'COOLDOWN':
        if (this.cooldownT <= 0) this.state = 'CRUISE';
        break;
    }
    if (this.retaliateT > 0 && this.state !== 'BRAKECHECK') out.defendOffset = -2.6;
    return out;
  }

  // Called by the race when someone completes a pass on Vex.
  onPassed() {
    this.retaliateT = 55; // about a lap of menace
    this.tailTime = 0;
    if (this.state === 'ARMED') this.state = 'DEFEND';
  }

  // The written intent line the HUD prints. Intent + state, never a surprise.
  intentLine(track, vex) {
    switch (this.state) {
      case 'ARMED':
        return `VEX: BRAKE-CHECK IN ${this.telegraphT.toFixed(1)}s — TOLERANCE ${VEX_TOLERANCE_S}s EXCEEDED`;
      case 'BRAKECHECK':
        return 'VEX: BRAKING NOW — JINK OR LIFT';
      case 'DEFEND':
        return 'VEX: DEFENDING THE INSIDE — WILL BRAKE-CHECK A TAIL OVER 2.5s';
      default:
        if (this.retaliateT > 0) return 'VEX: RETALIATING — LUNGE COMING AT THE NEXT SLOW CORNER';
        return 'VEX: CRUISING — BAIT HIM BY SITTING IN HIS CONE';
    }
  }
}

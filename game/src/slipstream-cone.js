// The slipstream cone: the game's central mechanic. A car earns boost only while it
// sits inside the cone trailing the car ahead — close enough to matter, wide enough
// to jink out of. This module answers, for any pair of cars: in the cone or not,
// and how deep. It also prices the tow: while in the cone, drag drops (speed bonus).

import { CONE_MIN_M, CONE_MAX_M, CONE_HALF_WIDTH_M, DRAFT_RATE } from './config.js';
import { gapMetres } from './track-geometry.js';

// follower/ahead: { s, d, v }. Returns null outside the cone, else the draft state.
export function draftState(track, follower, ahead) {
  const gap = gapMetres(track, follower.s, ahead.s);
  if (gap < CONE_MIN_M || gap > CONE_MAX_M) return null;
  const lateral = Math.abs(follower.d - ahead.d);
  if (lateral > CONE_HALF_WIDTH_M) return null;
  // Depth: 1.0 glued to the rear bumper at centre, fading with gap and offset.
  const depth = (1 - (gap - CONE_MIN_M) / (CONE_MAX_M - CONE_MIN_M)) * (1 - lateral / (CONE_HALF_WIDTH_M * 1.6));
  return {
    gapM: gap,
    gapS: follower.v > 1 ? gap / follower.v : 0,
    lateralM: lateral,
    depth: Math.max(0, Math.min(1, depth)),
    rate: DRAFT_RATE, // boost per second — printed on the HUD exactly as earned
    towBonus: 2.6 * depth, // m/s of drag reduction while in the cone
  };
}

// Finds the best (deepest) cone a car is sitting in, across the whole field.
export function bestDraft(track, car, field) {
  let best = null;
  for (const other of field) {
    if (other === car) continue;
    const st = draftState(track, car, other);
    if (st && (!best || st.depth > best.depth)) best = { ...st, ahead: other };
  }
  return best;
}

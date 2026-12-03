// Lap timing, sectors, gaps and running order. Positions come from total progress
// (lap × track length + s); gaps are printed in seconds at the follower's speed,
// the way a real timing screen shows them.

import { gapMetres, sectorOf } from './track-geometry.js';

export class LapTiming {
  constructor(track, laps) {
    this.track = track;
    this.raceLaps = laps;
    this.reset();
  }

  reset() {
    this.lap = 1;
    this.armed = false; // the grid sits behind the line: the first crossing starts the clock, it is not a lap
    this.sector = 0;
    this.lapStart = 0;
    this.sectorStart = 0;
    this.lastLap = null;
    this.bestLap = null;
    this.sectors = [null, null, null]; // current lap's sector times as they complete
    this.bestSectors = [null, null, null];
    this.finished = false;
  }

  // now = race clock seconds; s = player arc position. Call every tick.
  update(now, s, prevS) {
    const L = this.track.length;
    const sec = sectorOf(this.track, s);
    if (sec !== this.sector) {
      const t = now - this.sectorStart;
      this.sectors[this.sector] = t;
      if (this.bestSectors[this.sector] === null || t < this.bestSectors[this.sector]) this.bestSectors[this.sector] = t;
      this.sectorStart = now;
      this.sector = sec;
    }
    if (prevS > L * 0.75 && s < L * 0.25) { // crossed the line
      if (!this.armed) { this.armed = true; this.lapStart = now; this.sectorStart = now; return; }
      const t = now - this.lapStart;
      this.lastLap = t;
      if (this.bestLap === null || t < this.bestLap) this.bestLap = t;
      this.lapStart = now;
      this.sectorStart = now;
      this.sectors = [null, null, null];
      this.lap += 1;
      if (this.lap > this.raceLaps) this.finished = true;
    }
  }

  currentLapTime(now) { return now - this.lapStart; }
  currentSectorTime(now) { return now - this.sectorStart; }
}

// Running order for a field of { car, driver } entries.
export function runningOrder(entries) {
  return [...entries].sort((a, b) => b.car.progress - a.car.progress);
}

// Gap from follower to the car ahead, in seconds at follower speed.
export function gapSeconds(track, follower, ahead) {
  return gapMetres(track, follower.s, ahead.s) / Math.max(8, follower.v);
}

export function fmtTime(t) {
  if (t === null || t === undefined) return '—';
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return m > 0 ? `${m}:${s.toFixed(3).padStart(6, '0')}` : s.toFixed(3);
}

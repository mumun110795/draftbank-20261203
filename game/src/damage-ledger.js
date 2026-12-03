// Own damage, itemised — never a single "health" number. Each part carries its own
// percentage, its cause, and its priced effect, so a frame can show exactly what a
// kerb strike or a clipped overtake cost and what the repair bill will be.

import { REPAIR_PRICES } from './config.js';

export const PARTS = [
  { id: 'WING', label: 'FRONT WING', effectPer10: '−1.1 km/h top speed per 10 pts lost' },
  { id: 'FLOOR', label: 'FLOOR', effectPer10: '−0.8% corner grip per 10 pts lost' },
  { id: 'SIDEPOD', label: 'SIDEPOD', effectPer10: '−0.5 km/h top speed per 10 pts lost' },
];

export class DamageLedger {
  constructor() {
    this.parts = { WING: 100, FLOOR: 100, SIDEPOD: 100 };
    this.events = []; // { part, amount, cause }
  }

  add(part, amount, cause) {
    if (part === 'TYRES') { this.events.push({ part, amount, cause }); return; }
    this.parts[part] = Math.max(0, this.parts[part] - amount);
    this.events.push({ part, amount, cause });
  }

  topSpeedLossKmh() {
    const wing = (100 - this.parts.WING) * 0.11;
    const pod = (100 - this.parts.SIDEPOD) * 0.05;
    return +(wing + pod).toFixed(1);
  }

  gripLossPct() {
    return +((100 - this.parts.FLOOR) * 0.08).toFixed(1);
  }

  // Repair bill: priced per part, only for parts actually damaged.
  repairBill() {
    const lines = [];
    let total = 0;
    for (const p of PARTS) {
      if (this.parts[p.id] < 100) {
        lines.push({ label: `${p.label} repair (${Math.round(this.parts[p.id])}%)`, amount: REPAIR_PRICES[p.id] });
        total += REPAIR_PRICES[p.id];
      }
    }
    if (this.events.some((e) => e.part === 'TYRES')) {
      lines.push({ label: 'TYRE SET (scrubbed in contact)', amount: REPAIR_PRICES.TYRES });
      total += REPAIR_PRICES.TYRES;
    }
    return { lines, total };
  }
}

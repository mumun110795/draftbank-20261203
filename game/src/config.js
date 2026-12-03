// DRAFTBANK — central tuning and content tables.
// Every number the HUD prints comes from here or from live state; nothing is decorative.

export const VIEW_W = 1280;
export const VIEW_H = 800;

// The one-sentence mechanic, printed on the cover and on the receipt:
// "Boost is never given, only earned: sit in a rival's slipstream cone and your
//  boost bank fills at a shown rate — every overtake is paid out of that bank."
export const MECHANIC_SENTENCE =
  'BOOST IS NEVER GIVEN, ONLY EARNED — SIT IN A RIVAL’S SLIPSTREAM AND YOUR BANK FILLS AT +2.4/S; EVERY OVERTAKE IS PAID OUT OF THAT BANK.';

export const DRAFT_RATE = 2.4;        // boost per second inside a slipstream cone
export const CONE_MIN_M = 4;          // cone starts this far behind the car ahead (m)
export const CONE_MAX_M = 26;         // ...and ends here
export const CONE_HALF_WIDTH_M = 3.4; // lateral half-width of the cone
export const PULL_OUT_COST = 18.0;    // boost charged for one boost-burn overtake burn
export const BOOST_BURN_RATE = 8.0;   // boost per second while the burn is held
export const BOOST_TOP_BONUS = 4.2;   // m/s of extra top speed while burning
export const VEX_TOLERANCE_S = 2.5;   // seconds Vex tolerates a car in his cone before the brake-check

export const RACE_LAPS = 9;

// Tyre compounds: wear per lap at reference pace, grip multiplier on corner speed.
export const COMPOUNDS = [
  { id: 'SOFT', wearPerLap: 6.5, grip: 1.03 },
  { id: 'MED', wearPerLap: 4.2, grip: 1.0 },
];

// The field: 8 drivers. pace = base top speed (m/s) before damage and tyres.
export const DRIVERS = [
  { name: 'LINDQVIST', short: 'LIN', colour: '#e8e8f0', accent: '#3a3f8f', pace: 61.5, compound: 'MED' },
  { name: 'OKAFOR', short: 'OKA', colour: '#f2b035', accent: '#20242c', pace: 61.1, compound: 'SOFT' },
  { name: 'VEX', short: 'VEX', colour: '#d8402e', accent: '#14161c', pace: 60.8, compound: 'SOFT' },
  { name: 'ARDEN (YOU)', short: 'YOU', colour: '#2fd3c6', accent: '#0d2b29', pace: 60.6, compound: 'SOFT' },
  { name: 'KOVAC', short: 'KOV', colour: '#7ac74f', accent: '#1d2b16', pace: 60.2, compound: 'MED' },
  { name: 'MARSH', short: 'MAR', colour: '#b06ee8', accent: '#241433', pace: 59.8, compound: 'MED' },
  { name: 'IBARRA', short: 'IBA', colour: '#e87fb0', accent: '#33141f', pace: 59.4, compound: 'SOFT' },
  { name: 'TANAKA', short: 'TAN', colour: '#5f8df7', accent: '#16233d', pace: 59.0, compound: 'MED' },
];
export const PLAYER_INDEX = 3;

// Prize table for the receipt (race-ledger.js does the arithmetic).
export const PRIZES = { P1: 2500, P2: 1800, P3: 1200, P4: 800, P5: 500, P6: 300, P7: 150, P8: 0 };
export const CLEAN_SECTOR_BONUS = 150; // per race, for a personal-best sector with zero contact
export const REPAIR_PRICES = { WING: 210, TYRES: 90, SIDEPOD: 130, FLOOR: 170 };

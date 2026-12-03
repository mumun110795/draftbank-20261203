// The race ledger: frame 4's receipt, and the finish screen of the playable game.
// Every line is arithmetic over the actual race state — the boost bank's entries,
// the damage ledger's repair bill, the prize table — so the totals always foot.

import { PRIZES, CLEAN_SECTOR_BONUS, DRAFT_RATE } from './config.js';

export const UPGRADES = [
  { name: 'AERO KIT', price: 600, effect: 'top speed +4 km/h', risk: 'RISK: none' },
  { name: 'CONE SENSOR', price: 350, effect: 'draft rate 2.4 → 2.9 /s', risk: 'RISK: none' },
  { name: 'TYRE PROGRAMME', price: 450, effect: 'wear −20% every lap', risk: 'RISK: −2 km/h top speed' },
];

export function buildReceipt({ position, player, cleanSector }) {
  const bank = player.bank;
  const earned = bank.totalEarned();
  const spent = bank.totalSpent();
  const prize = PRIZES[`P${position}`] || 0;
  const bonus = cleanSector ? CLEAN_SECTOR_BONUS : 0;
  const repairs = player.damage.repairBill();
  const net = prize + bonus - repairs.total;
  return {
    position,
    coneSeconds: bank.coneSeconds,
    draftRate: DRAFT_RATE,
    earned: +earned.toFixed(1),
    spent: +spent.toFixed(1),
    spendLines: bank.spends().map((e) => ({ label: e.label, amount: +e.amount.toFixed(1) })),
    bankLeft: +bank.balance.toFixed(1),
    prize, bonus,
    repairLines: repairs.lines,
    repairTotal: repairs.total,
    net,
    damageEvents: player.damage.events,
    upgrades: UPGRADES.map((u) => ({ ...u, affordable: net >= u.price, leftAfter: net - u.price })),
  };
}

// The boost bank: boost is a currency with a ledger, not a meter that refills.
// Every unit in or out is an entry, so the race receipt (race-ledger.js) can show
// the full account: seconds in cone × rate = earned; each overtake priced as spent.

export class BoostBank {
  constructor() {
    this.balance = 0;
    this.coneSeconds = 0;   // total time spent earning
    this.entries = [];      // { label, amount } — amount > 0 earned, < 0 spent
  }

  // Called every tick the car sits in a cone. dt in seconds, rate from the cone.
  earn(dt, rate, aheadName) {
    const amount = dt * rate;
    this.balance += amount;
    this.coneSeconds += dt;
    const last = this.entries[this.entries.length - 1];
    if (last && last.label === `DRAFT behind ${aheadName}`) last.amount += amount;
    else this.entries.push({ label: `DRAFT behind ${aheadName}`, amount });
    return amount;
  }

  // A priced spend (an overtake burn, a defensive burn). Refuses if the bank is short:
  // you cannot spend boost you have not earned.
  spend(amount, label) {
    if (this.balance < amount) return false;
    this.balance -= amount;
    this.entries.push({ label, amount: -amount });
    return true;
  }

  totalEarned() {
    return this.entries.filter((e) => e.amount > 0).reduce((a, e) => a + e.amount, 0);
  }
  totalSpent() {
    return -this.entries.filter((e) => e.amount < 0).reduce((a, e) => a + e.amount, 0);
  }
  spends() {
    return this.entries.filter((e) => e.amount < 0);
  }
}

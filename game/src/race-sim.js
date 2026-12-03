// The race simulation: car physics on the spline, draft earning, boost burning,
// contacts with itemised damage, and Vex's behaviours wired in. Both the playable
// game and the staged screenshot scenes run this same simulation.

import { DRIVERS, PLAYER_INDEX, BOOST_BURN_RATE, BOOST_TOP_BONUS, PULL_OUT_COST } from './config.js';
import { pointAt, gapMetres } from './track-geometry.js';
import { BoostBank } from './boost-bank.js';
import { Tyres } from './tyre-wear.js';
import { DamageLedger } from './damage-ledger.js';
import { draftState } from './slipstream-cone.js';
import { VexBrain } from './rival-vex.js';
import { FieldBrain } from './rival-field.js';
import { makeRng } from './random.js';

export class Car {
  constructor(driver, idx) {
    this.driver = driver;
    this.idx = idx;
    this.s = 0; this.d = 0; this.v = 0;
    this.lap = 1;
    this.progress = 0;
    this.bank = new BoostBank();
    this.tyres = new Tyres(driver.compound);
    this.damage = new DamageLedger();
    this.coneTime = 0;        // seconds in the current cone stint
    this.coneAhead = null;
    this.burning = false;
    this.contactCd = 0;
    this.finished = false;
  }
  get isPlayer() { return this.idx === PLAYER_INDEX; }
}

export class Race {
  constructor(track, seed = 1) {
    this.track = track;
    this.rng = makeRng(seed);
    this.time = 0;
    this.cars = DRIVERS.map((d, i) => new Car(d, i));
    this.brains = this.cars.map((c, i) =>
      i === 2 ? new VexBrain() : new FieldBrain(c.driver, makeRng(seed * 31 + i * 7 + 3)));
    this.vex = this.brains[2];
    this.events = []; // { t, text } — race log the receipt and boards can quote
    // Grid: two columns behind the line.
    this.cars.forEach((c, i) => {
      const row = Math.floor(i / 2);
      c.s = track.length - 14 - row * 11;
      c.d = (i % 2 === 0 ? -3.1 : 3.1);
      c.v = 0;
      c.progress = c.s - track.length; // lap 0 progress so the first crossing counts cleanly
    });
    this.player = this.cars[PLAYER_INDEX];
    this.started = false;
  }

  log(text) { this.events.push({ t: this.time, text }); }

  // input: { throttle, brake, steer (-1..1), burn } for the player.
  step(dt, input) {
    const track = this.track;
    this.time += dt;
    const field = this.cars;

    for (const car of field) {
      if (car.finished) continue;
      const brain = this.brains[car.idx];
      const pt = pointAt(track, car.s);
      // Who is directly ahead of me (for draft + brain context)?
      let aheadCar = null, aheadGap = Infinity;
      for (const o of field) {
        if (o === car) continue;
        const g = gapMetres(track, car.s, o.s);
        if (g > 0.5 && g < aheadGap) { aheadGap = g; aheadCar = o; }
      }
      const draft = aheadCar ? draftState(track, car, aheadCar) : null;

      // --- decisions ---
      let throttle = 1, brake = 0, steerTarget = null, wantBurn = false;
      if (car.isPlayer) {
        throttle = input.throttle; brake = input.brake;
        wantBurn = !!input.burn;
        steerTarget = null; // player steers directly below
        car.brakeLight = brake > 0;
      } else if (car.idx === 2) {
        // Vex: find the car tailing him.
        let tail = null;
        for (const o of field) {
          if (o === car) continue;
          const g = gapMetres(track, o.s, car.s);
          if (g > 0.5 && g < 30) { tail = o; break; }
        }
        const tailDraft = tail ? draftState(track, tail, car) : null;
        const ctl = this.vex.update(dt, track, car, tail, !!tailDraft);
        brake = ctl.brake;
        steerTarget = ctl.defendOffset; // null = take the racing line
        // Vex burns his bank to stretch a lead on the straight.
        wantBurn = aheadGap > 30 && car.bank.balance > 20;
        car._vexCtl = ctl;
        car.brakeLight = ctl.brake > 0;
      } else {
        const ctl = brain.update(dt, track, car, field.map((c) => ({ car: c })));
        steerTarget = ctl.targetD;
        wantBurn = ctl.burn;
      }

      // --- draft earning ---
      if (draft) {
        car.coneTime += dt;
        car.coneAhead = aheadCar;
        car.bank.earn(dt, draft.rate, aheadCar.driver.short);
      } else {
        car.coneTime = 0;
        car.coneAhead = null;
      }

      // --- boost burn ---
      car.burning = false;
      if (wantBurn && car.bank.balance > 0.2) {
        const spend = Math.min(car.bank.balance, BOOST_BURN_RATE * dt);
        car.bank.balance -= spend;
        car.burning = spend > 0;
        if (car.isPlayer) car.burnAccum = (car.burnAccum || 0) + spend;
      } else if (car.isPlayer && car.burnAccum > 0.5) {
        // Flush the player's burn into the bank ledger so the receipt can price it.
        car.bank.entries.push({ label: 'BOOST BURN (overtake/defence)', amount: -car.burnAccum });
        car.burnAccum = 0;
      }

      // --- longitudinal physics ---
      const dmgTopLoss = car.damage.topSpeedLossKmh() / 3.6;
      let topSpeed = car.driver.pace - dmgTopLoss + (draft ? draft.towBonus : 0) + (car.burning ? BOOST_TOP_BONUS : 0);
      const cornerV = pt.vmax * car.tyres.grip() * (car.isPlayer ? 1 : 0.985 + (car.idx % 3) * 0.008);
      const look = pointAt(track, car.s + car.v * 0.9 + 14);
      const cornerTarget = Math.min(topSpeed, Math.max(cornerV, look.vmax * car.tyres.grip() * (car.isPlayer ? 1 : 0.99)));
      if (car.isPlayer) {
        const accel = throttle > 0 ? 7.2 : 0;
        const brakeDecel = brake > 0 ? 13.5 : 0;
        car.v += (accel - brakeDecel) * dt;
        car.v -= car.v * 0.011 * dt * 60 * 0.016; // rolling drag
        if (car.burning) car.v += 3.4 * dt;
        car.v = Math.max(0, Math.min(car.v, topSpeed + 2));
        // Off-line / over-speed scrub: past the corner limit costs speed and tyre.
        if (car.v > cornerV + 2.5) {
          car.v -= (car.v - cornerV) * 1.7 * dt;
          car.tyres.tick(dt, { distM: car.v * dt, loadK: Math.abs(pt.curve), overV: car.v - cornerV, inCone: !!draft });
        } else {
          car.tyres.tick(dt, { distM: car.v * dt, loadK: Math.abs(pt.curve), overV: 0, inCone: !!draft });
        }
      } else {
        const tv = car._vexCtl && car._vexCtl.brake > 0 ? car.v * 0.4 : cornerTarget;
        const rate = tv > car.v ? 6.4 : 14.5;
        car.brakeLight = tv < car.v - 1.5;
        car.v += Math.max(-rate * dt, Math.min(rate * dt, tv - car.v));
        car.tyres.tick(dt, { distM: car.v * dt, loadK: Math.abs(pt.curve), overV: 0, inCone: !!draft });
      }

      // --- lateral ---
      if (car.isPlayer) {
        car.d += input.steer * (9.5 - Math.min(4, car.v * 0.05)) * dt * 3.2;
        car.d = Math.max(-track.width / 2 - 3.5, Math.min(track.width / 2 + 3.5, car.d));
        if (Math.abs(car.d) > track.width / 2 + 1.2 && car.v > cornerV) car.v -= 6 * dt; // grass drag
      } else {
        let target = steerTarget;
        if (target === null || target === undefined) {
          // Vex cruising: racing line.
          target = this._lineOffset(car.s);
        }
        const dd = target - car.d;
        car.d += Math.max(-5.2 * dt, Math.min(5.2 * dt, dd * 2.2 * dt * 3));
        car.d = Math.max(-track.width / 2 + 1.4, Math.min(track.width / 2 - 1.4, car.d));
      }

      // --- advance ---
      const prevS = car.s;
      car.s += car.v * dt;
      if (car.s >= track.length) {
        car.s -= track.length;
        car.lap += 1;
        if (car.isPlayer) this.log(`LAP ${car.lap - 1} DONE — ${car.driver.short}`);
      }
      car.progress = (car.lap - 1) * track.length + car.s;
      if (car.contactCd > 0) car.contactCd -= dt;
    }

    this._contacts(dt);
    // The brake-check telegraph: while ARMED, Vex's brake lights flash so the
    // warning is visible on the car, not just in the HUD text.
    if (this.vex.state === 'ARMED') field[2].brakeLight = Math.floor(this.time * 6) % 2 === 0;
    // Pass detection: anyone who was behind Vex and is now ahead has made him retaliate.
    const order = [...field].sort((a, b) => b.progress - a.progress);
    if (this._prevOrder) {
      const vexRank = order.indexOf(field[2]);
      const prevVexRank = this._prevOrder.indexOf(field[2]);
      if (vexRank > prevVexRank) this.vex.onPassed();
    }
    this._prevOrder = order;
    this.started = true;
  }

  _lineOffset(s) {
    // Local import-free copy of the racing-line heuristic (kept in sync with rival-field).
    const a2 = pointAt(this.track, s + 46);
    if (Math.abs(a2.curve) < 0.004) return 0;
    const side = a2.curve > 0 ? -1 : 1;
    return side * (this.track.width / 2 - 2.6) * 0.85;
  }

  _contacts(dt) {
    const cars = this.cars;
    for (let i = 0; i < cars.length; i++) {
      for (let j = i + 1; j < cars.length; j++) {
        const a = cars[i], b = cars[j];
        const g = gapMetres(this.track, a.s, b.s);
        const gRev = gapMetres(this.track, b.s, a.s);
        const longGap = Math.min(g, gRev);
        if (longGap > 4.6) continue;
        const lat = Math.abs(a.d - b.d);
        if (lat > 3.1) continue;
        const rear = g < gRev ? a : b;
        const front = g < gRev ? b : a;
        if (rear.contactCd > 0) continue;
        rear.contactCd = 1.2; front.contactCd = 1.2;
        const impact = Math.max(0, rear.v - front.v);
        rear.v = Math.min(rear.v, front.v - 0.5);
        // Itemised damage: the rear car pays with its front wing; both scrub tyres.
        rear.damage.add('WING', 6 + impact * 1.6, `CONTACT with ${front.driver.short}`);
        rear.tyres.scrub(3.5, rear.damage, `CONTACT with ${front.driver.short}`);
        front.tyres.scrub(2.0, front.damage, `CLIPPED by ${rear.driver.short}`);
        if (rear.isPlayer || front.isPlayer) {
          this.log(`CONTACT — ${rear.driver.short} × ${front.driver.short}: wing −${(6 + impact * 1.6).toFixed(0)} pts, tyres scrubbed`);
        }
      }
    }
  }
}

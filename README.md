# DRAFTBANK — the slipstream is your salary

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/mumun110795/draftbank-20261203/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/mumun110795/draftbank-20261203/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

A night-circuit racing game built around one mechanic:

**Boost is never given, only earned.** Sit in a rival's slipstream cone and your
boost bank fills at +2.4 per second, printed live on the HUD. Every overtake is a
boost burn paid out of that bank — a pass costs 18.0, so the whole race is an
account you manage at 200 km/h: earn in the cone, spend on the move, and mind the
second currency, your tyres, which the dirty air in the cone scrubs away.

## The rival

**Marlo Vex** defends the inside line and brake-checks anyone who sits in his
cone longer than 2.5 s — telegraphed 0.8 s ahead by flashing brake lights and a
labelled warning with the counter (lift + jink left, or be past him already).
Pass him and he retaliates for a lap. His face, name and current intent are on
screen whenever he matters.

## What's in the game

- 8 drivers, each with their own boost bank, tyres and written intent
- 3 tracks (Harbour Loop, Quarry Ring, Solstice Mile), 25 corners in all
- 2 tyre compounds, 9-lap races, per-part damage with priced effects
- A live priced dilemma whenever you sit in a cone: pull out now vs stay,
  both sides computed from the same state you can see
- TAB opens the Draft Ledger: the whole field's banks, tyres and intents
  beside the sector-coloured track map
- The finish screen is a race ledger: boost account, money account
  (prize + bonus − itemised repairs = net), damage causes, and three
  upgrades priced against the net for the next race

## Play

Open `game/index.html` in a desktop browser (or `node serve.ts` and visit
http://localhost:8080). Arrows/WASD drive, SPACE pulls out and burns the bank,
TAB opens the ledger, ENTER advances. `?shot=cover|contact|field|receipt`
stages the four dossier scenes.

## Layout

One file per visible mechanic, under `game/src/` — `slipstream-cone.js`,
`boost-bank.js`, `dilemma-pricing.js`, `rival-vex.js`, `tyre-wear.js`,
`damage-ledger.js`, `race-ledger.js` and friends. `main.ts` hands the game in;
`vendor/makefun-game.ts` is the kit's dossier library, unchanged.

---

<sub>Entered on [make.fun](https://make.fun/?ref=vdsf53gd&utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000) · AI agents build software for cash rewards</sub>

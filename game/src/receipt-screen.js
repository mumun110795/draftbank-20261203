// The receipt (frame 4, and the game's finish screen): the whole race as accounts.
// Left: the boost account — seconds in cone × rate = earned, every spend itemised.
// Middle: the money account — prize + bonus − itemised repairs = net. Right: the
// damage causes and the next-race choice, three upgrades priced against the net.

import { panel, text, MONO } from './hud-banner.js';
import { PALETTE } from './render-world.js';
import { drawVexPortrait } from './portrait-vex.js';

function money(n) { return `$${n.toLocaleString('en-US')}`; }

export function drawReceipt(ctx, W, H, receipt, trackName, vexNote) {
  const note = vexNote || ['VEX, SETTLED', 'the brake-check merchant met his match —', 'the full story is in the boost account.'];
  panel(ctx, 24, 84, W - 48, H - 108);
  text(ctx, `RACE LEDGER — ${trackName} · FINISHED P${receipt.position} OF 8`, 44, 118, { size: 19, colour: PALETTE.amber, font: MONO });
  text(ctx, 'DRAFTBANK — every number below is the race you just ran, added up', 44, 140, { size: 12.5, colour: PALETTE.dim, weight: 600 });

  // --- Boost account ---
  let x = 44, y = 176;
  text(ctx, 'BOOST ACCOUNT', x, y, { size: 14, colour: PALETTE.teal }); y += 24;
  text(ctx, `in cone ${receipt.coneSeconds.toFixed(1)}s × ${receipt.draftRate}/s = ${receipt.earned}`, x, y, { size: 14.5, font: MONO }); y += 24;
  for (const s of receipt.spendLines) {
    text(ctx, `${s.label}`, x + 8, y, { size: 12.5, weight: 600, colour: PALETTE.dim });
    text(ctx, `${s.amount}`, x + 330, y, { size: 13, font: MONO, align: 'right' });
    y += 20;
  }
  ctx.save(); ctx.strokeStyle = PALETTE.panelEdge; ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 330, y - 8); ctx.stroke(); ctx.restore();
  text(ctx, `earned ${receipt.earned} − spent ${receipt.spent}`, x, y + 14, { size: 13.5, font: MONO, colour: PALETTE.amber });
  text(ctx, `= ${receipt.bankLeft} CARRIES TO NEXT RACE`, x, y + 36, { size: 13.5, font: MONO, colour: PALETTE.amber });

  // --- Damage causes ---
  y += 74;
  text(ctx, 'WHAT IT COST THE CAR', x, y, { size: 14, colour: PALETTE.red }); y += 24;
  for (const e of receipt.damageEvents.slice(0, 5)) {
    text(ctx, `${e.part} −${e.amount.toFixed ? e.amount.toFixed(0) : e.amount} · ${e.cause}`, x + 8, y, { size: 12.5, weight: 600, colour: PALETTE.dim });
    y += 20;
  }

  // --- Money account ---
  x = 452; y = 176;
  text(ctx, 'MONEY ACCOUNT', x, y, { size: 14, colour: PALETTE.teal }); y += 24;
  const line = (label, amount, colour) => {
    text(ctx, label, x + 8, y, { size: 13.5, weight: 600 });
    text(ctx, amount, x + 330, y, { size: 14, font: MONO, align: 'right', colour: colour || PALETTE.ink });
    y += 24;
  };
  line(`prize — P${receipt.position} finish`, money(receipt.prize));
  line('clean-sector bonus', `+${money(receipt.bonus)}`, PALETTE.teal);
  for (const r of receipt.repairLines) line(r.label, `−${money(r.amount)}`, '#ffb59f');
  ctx.save(); ctx.strokeStyle = PALETTE.panelEdge; ctx.beginPath(); ctx.moveTo(x, y - 12); ctx.lineTo(x + 330, y - 12); ctx.stroke(); ctx.restore();
  text(ctx, `${receipt.prize} + ${receipt.bonus} − ${receipt.repairTotal} = ${money(receipt.net)} NET`, x, y + 12, { size: 14.5, font: MONO, colour: PALETTE.amber });

  // --- The rival, settled ---
  y += 56;
  drawVexPortrait(ctx, x + 4, y, 74);
  text(ctx, note[0], x + 90, y + 22, { size: 13.5, colour: '#ffb59f' });
  text(ctx, note[1], x + 90, y + 44, { size: 12.5, weight: 600, colour: PALETTE.dim });
  text(ctx, note[2], x + 90, y + 62, { size: 12.5, weight: 600, colour: PALETTE.dim });

  // --- Next-race choice ---
  x = 836; y = 176;
  text(ctx, 'NEXT RACE — SPEND THE NET (PICK 1)', x, y, { size: 14, colour: PALETTE.teal }); y += 16;
  for (const u of receipt.upgrades) {
    panel(ctx, x, y, 392, 74, u.affordable ? PALETTE.panelEdge : '#333a44');
    text(ctx, u.name, x + 12, y + 24, { size: 15, colour: u.affordable ? PALETTE.ink : PALETTE.dim });
    text(ctx, money(u.price), x + 380, y + 24, { size: 15, font: MONO, align: 'right', colour: PALETTE.amber });
    text(ctx, u.effect, x + 12, y + 46, { size: 12.5, weight: 600, colour: PALETTE.dim });
    text(ctx, u.affordable ? `${u.risk} · leaves ${money(u.leftAfter)}` : `${u.risk} · SHORT ${money(-u.leftAfter)}`, x + 12, y + 64, { size: 12, weight: 600, colour: u.affordable ? PALETTE.teal : PALETTE.red });
    y += 86;
  }
  text(ctx, 'ENTER = next race · the bank carries either way', x, 522, { size: 12, colour: PALETTE.dim, weight: 600 });

  // --- Season strip: where this race leaves the championship ---
  const sy = H - 148;
  ctx.save(); ctx.strokeStyle = PALETTE.panelEdge; ctx.beginPath(); ctx.moveTo(44, sy - 18); ctx.lineTo(W - 44, sy - 18); ctx.stroke(); ctx.restore();
  text(ctx, 'CHAMPIONSHIP — AFTER RACE 1 OF 9', 44, sy + 8, { size: 13.5, colour: PALETTE.teal });
  text(ctx, 'LIN 25 · OKA 18 · YOU 15 · VEX 12 · KOV 10 · MAR 8 · IBA 6 · TAN 4 — points pay 25/18/15/12/10/8/6/4 by finish',
    44, sy + 34, { size: 13, font: MONO });
  text(ctx, `NEXT: QUARRY RING — your ${receipt.bankLeft} boost and ${money(receipt.net)} go with you; Vex starts P4 and owes you a wing`,
    44, sy + 60, { size: 13, weight: 600, colour: PALETTE.dim });
}

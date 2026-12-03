// Marlo Vex's face, drawn in the same flat style as the world: cropped dark hair,
// a scar through the left eyebrow, amber eyes, race suit collar. The rival is a
// person with a name and a grudge, not a red car — his portrait rides the cover,
// the contact frame and the receipt.

export function drawVexPortrait(ctx, x, y, size) {
  const s = size / 100;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  // Backing card.
  ctx.fillStyle = '#1a1410';
  ctx.strokeStyle = '#d8402e';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(0, 0, 100, 100, 10); ctx.fill(); ctx.stroke();
  ctx.save();
  ctx.beginPath(); ctx.roundRect(3, 3, 94, 94, 8); ctx.clip();
  // Suit shoulders.
  ctx.fillStyle = '#d8402e';
  ctx.beginPath(); ctx.moveTo(8, 100); ctx.quadraticCurveTo(50, 66, 92, 100); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#14161c';
  ctx.beginPath(); ctx.moveTo(38, 100); ctx.quadraticCurveTo(50, 78, 62, 100); ctx.closePath(); ctx.fill();
  // Neck + face.
  ctx.fillStyle = '#c98a5e';
  ctx.fillRect(43, 58, 14, 14);
  ctx.fillStyle = '#d99e6b';
  ctx.beginPath(); ctx.ellipse(50, 40, 21, 25, 0, 0, Math.PI * 2); ctx.fill();
  // Hair.
  ctx.fillStyle = '#191512';
  ctx.beginPath(); ctx.ellipse(50, 19, 22, 11, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(28, 16, 44, 7);
  // Brows + scar through the left brow.
  ctx.strokeStyle = '#191512'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(33, 36); ctx.lineTo(45, 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(55, 34); ctx.lineTo(67, 36); ctx.stroke();
  ctx.strokeStyle = '#a86a42'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(38, 29); ctx.lineTo(41, 40); ctx.stroke();
  // Eyes — amber, narrowed.
  ctx.fillStyle = '#f2b035';
  ctx.beginPath(); ctx.ellipse(39, 41, 3.4, 2.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(61, 41, 3.4, 2.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14161c';
  ctx.beginPath(); ctx.ellipse(39, 41, 1.4, 1.4, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(61, 41, 1.4, 1.4, 0, 0, Math.PI * 2); ctx.fill();
  // Nose + flat mouth (unimpressed).
  ctx.strokeStyle = '#b57a4c'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(50, 42); ctx.lineTo(48, 52); ctx.lineTo(52, 53); ctx.stroke();
  ctx.strokeStyle = '#7a4a2c'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(41, 63); ctx.lineTo(59, 63); ctx.stroke();
  ctx.restore();
  ctx.restore();
}

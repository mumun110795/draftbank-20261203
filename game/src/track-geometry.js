// Track geometry: each circuit is a closed Catmull-Rom loop through control points.
// Builds the sampled centreline, curvature, sector boundaries and corner list that the
// renderer, the AI and the lap timer all share — one source of truth for the map.

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return {
    x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
    y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
  };
}

const RAW_TRACKS = [
  {
    name: 'HARBOUR LOOP', lapsNote: 'night harbour circuit',
    width: 13,
    points: [
      [0, 120], [150, 96], [300, 110], [430, 70], [520, 120], [560, 230],
      [520, 330], [560, 430], [470, 500], [340, 470], [230, 520], [110, 480],
      [30, 400], [-40, 300], [-30, 200],
    ],
  },
  {
    name: 'QUARRY RING', lapsNote: 'floodlit quarry bowl',
    width: 12,
    points: [
      [0, 90], [170, 60], [330, 90], [430, 190], [390, 320], [450, 430],
      [300, 490], [140, 450], [20, 480], [-60, 360], [-40, 210],
    ],
  },
  {
    name: 'SOLSTICE MILE', lapsNote: 'dawn causeway',
    width: 14,
    points: [
      [0, 140], [140, 80], [300, 60], [470, 100], [600, 60], [700, 160],
      [640, 280], [720, 380], [600, 480], [430, 440], [300, 520], [150, 470],
      [40, 520], [-60, 420], [-90, 280], [-40, 180],
    ],
  },
];

export const TRACKS = RAW_TRACKS.map((raw) => buildTrack(raw));

function buildTrack(raw) {
  const pts = raw.points.map(([x, y]) => ({ x, y }));
  const n = pts.length;
  const samples = [];
  const PER = 26; // samples per control segment
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    for (let j = 0; j < PER; j++) samples.push(catmull(p0, p1, p2, p3, j / PER));
  }
  // Arc lengths and tangents.
  let L = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = samples[i], b = samples[(i + 1) % samples.length];
    a.s = L;
    a.dx = b.x - a.x; a.dy = b.y - a.y;
    L += Math.hypot(a.dx, a.dy);
  }
  for (const a of samples) {
    const len = Math.hypot(a.dx, a.dy) || 1;
    a.tx = a.dx / len; a.ty = a.dy / len;
    a.nx = -a.ty; a.ny = a.tx;
  }
  // Curvature from tangent angle change per metre.
  for (let i = 0; i < samples.length; i++) {
    const a = samples[(i - 3 + samples.length) % samples.length];
    const b = samples[(i + 3) % samples.length];
    let dAng = Math.atan2(b.ty, b.tx) - Math.atan2(a.ty, a.tx);
    while (dAng > Math.PI) dAng -= 2 * Math.PI;
    while (dAng < -Math.PI) dAng += 2 * Math.PI;
    const ds = ((b.s - a.s + L) % L) || 1;
    samples[i].curve = dAng / ds; // rad per metre, signed
  }
  // Corners: local maxima of |curvature| above threshold, at least 55 m apart.
  const corners = [];
  const M = samples.length;
  for (let i = 0; i < M; i++) {
    const c = Math.abs(samples[i].curve);
    if (c < 0.011) continue;
    let isMax = true;
    for (let k = -6; k <= 6; k++) if (Math.abs(samples[(i + k + M) % M].curve) > c) { isMax = false; break; }
    if (!isMax) continue;
    if (corners.length && ((samples[i].s - corners[corners.length - 1].s + L) % L) < 55) continue;
    corners.push({ s: samples[i].s, curve: samples[i].curve, num: corners.length + 1 });
  }
  corners.forEach((c, i) => (c.num = i + 1));
  // Recommended speed at each sample from curvature (used by AI and the player's scrub model).
  for (const a of samples) {
    const k = Math.abs(a.curve);
    a.vmax = k < 0.002 ? 68 : Math.min(68, Math.sqrt(95 / Math.max(k, 0.004)));
  }
  return {
    name: raw.name, note: raw.lapsNote, width: raw.width,
    samples, length: L, corners,
    sectors: [0, L / 3, (2 * L) / 3],
  };
}

// Position on the track at arc length s and lateral offset d (metres, + = left of travel).
export function pointAt(track, s, d = 0) {
  const L = track.length;
  const wrapped = ((s % L) + L) % L;
  const sm = track.samples;
  let lo = 0, hi = sm.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (sm[mid].s <= wrapped) lo = mid; else hi = mid - 1;
  }
  const a = sm[lo], b = sm[(lo + 1) % sm.length];
  const segLen = ((b.s - a.s + L) % L) || 1;
  const t = (wrapped - a.s) / segLen;
  return {
    x: a.x + (b.x - a.x) * t + a.nx * d,
    y: a.y + (b.y - a.y) * t + a.ny * d,
    tx: a.tx, ty: a.ty, nx: a.nx, ny: a.ny,
    curve: a.curve, vmax: a.vmax, s: wrapped,
  };
}

// Signed forward distance from sFrom to sTo along the track (always in [0, L)).
export function gapMetres(track, sFrom, sTo) {
  return ((sTo - sFrom) % track.length + track.length) % track.length;
}

export function sectorOf(track, s) {
  if (s < track.sectors[1]) return 0;
  if (s < track.sectors[2]) return 1;
  return 2;
}

export function cornerNear(track, s, withinM) {
  let best = null;
  for (const c of track.corners) {
    const d = gapMetres(track, s, c.s);
    if (d <= withinM && (!best || d < best.dist)) best = { ...c, dist: d };
  }
  return best;
}

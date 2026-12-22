// Bulls up: each player throws one dart at the bull; the closest starts.
//
// A result is either a quick pick — 'bull' (50), '25' or 'out' — or a spot
// tapped on the board: { ring, d, x, y } with the distance d from the centre in
// mm (the real board's size) and ring worked out from it.
// Ring decides first (bull beats 25 beats outside); within the same ring two
// tapped spots are compared by distance. Anything that can't be told apart is a
// tie, and the tied players throw again.

export const BULL_RANK = { bull: 2, 25: 1, out: 0 };
export const BULL_LABEL = { bull: 'Bull', 25: '25', out: 'Udenfor' };
export const R_BULL_MM = 6.35;
export const R_OUTER_BULL_MM = 15.9;

export const ringOf = (r) => (r && typeof r === 'object' ? r.ring : r);
export const distOf = (r) => (r && typeof r === 'object' && typeof r.d === 'number' ? r.d : null);
export const ringFromDist = (d) => (d <= R_BULL_MM ? 'bull' : (d <= R_OUTER_BULL_MM ? '25' : 'out'));

// A tapped spot as a result.
export function spotResult(x, y) {
  const d = Math.round(Math.hypot(x, y) * 10) / 10;
  return { ring: ringFromDist(d), d, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
}

export const fmtDist = (d) => (d < 10 ? d.toFixed(1).replace('.', ',') : String(Math.round(d)));

// "Bull", "25 · 9,4 mm", "Udenfor · 31 mm".
export function bullText(r) {
  const ring = ringOf(r);
  if (!ring) return '';
  const d = distOf(r);
  return d === null ? BULL_LABEL[ring] : `${BULL_LABEL[ring]} · ${fmtDist(d)} mm`;
}

// > 0 when a is better than b, < 0 when worse, 0 when they can't be told apart.
export function compareBull(a, b) {
  const ra = BULL_RANK[ringOf(a)];
  const rb = BULL_RANK[ringOf(b)];
  if (ra !== rb) return ra - rb;
  const da = distOf(a);
  const db = distOf(b);
  if (da === null || db === null) return 0;
  if (Math.abs(da - db) < 0.05) return 0;
  return db - da;
}

// Returns { status: 'waiting' | 'winner' | 'rethrow', winner?: 0 | 1 }.
export function resolveBull(a, b) {
  if (!a || !b) return { status: 'waiting' };
  const c = compareBull(a, b);
  if (c === 0) return { status: 'rethrow' };
  return { status: 'winner', winner: c > 0 ? 0 : 1 };
}

// Map a simulated dart (from dartBot.throwDart) to a bulls-up result: the exact spot.
export const dartToBull = (dart) => spotResult(dart.x, dart.y);

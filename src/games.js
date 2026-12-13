// Rules for the dart-by-dart games besides Cricket: Shanghai and Around the Clock.
// They run on the same screen and state as Cricket (see CricketGame.vue); this
// file holds what differs per game.
//
// Shanghai: round 1 is played on 1, round 2 on 2 … (7 or 20 rounds). Only the
// round's number scores: single/double/triple = 1/2/3 x the number. Hitting
// single, double AND triple of the number in one visit is a "Shanghai" and wins
// the leg at once. Otherwise the highest total after the last round wins; a tie
// at the top plays on with the next numbers (and then the bull) until it's decided.
//
// Around the Clock: hit 1, 2, 3 … 20 and finally the bull, in order. The bull is
// finished with two 25s or one bullseye (50); first to do it wins. With "skip", a
// double moves you 2 numbers on and a triple 3 (you can't skip past the bull).

// 11 til 6: a straight line across the board, from double 11 through the bull to
// double 6: D11, S11 (outer), T11, S11 (inner), 25, 50, 25, S6 (inner), T6, S6 (outer),
// D6. You only tap HIT or MISS for each dart; the first to the end wins. It can be
// played the other way too (D6 … D11).

// Bob's 27: everyone starts on 27 and throws three darts per round at D1, D2 …
// D20 and finally the bull. Every hit scores the double's value; a round without
// a hit loses it. Below 0 you're out; the last player standing wins, otherwise
// the highest score after the bull (a tie plays extra bull rounds).

export const GAME_TITLES = { cricket: 'CRICKET', shanghai: 'SHANGHAI', atc: 'AROUND THE CLOCK', walk: '11 TIL 6', bobs: "BOB'S 27" };
export const GAME_NAMES = { cricket: 'Cricket', cutthroat: 'Cut-throat', shanghai: 'Shanghai', atc: 'Around the Clock', walk: '11 til 6', bobs: "Bob's 27" };

export const BOBS_ROUNDS = 21; // D1-D20 and the bull
export const bobsNumber = (round) => (round <= 20 ? round : 25);
export const bobsValue = (round) => (round <= 20 ? round * 2 : 50);
export const bobsLabel = (round) => (round <= 20 ? `D${round}` : 'BULL');
// Easier versions: 'noout' = you can't go out (play all rounds, below 0 is fine);
// 'half' = a round without a hit costs only half the double's value.
export const bobsPenalty = (s) => (s.bobsMode === 'half' ? bobsValue(s.round) / 2 : bobsValue(s.round));
export const bobsCanGoOut = (s) => s.bobsMode !== 'noout';

// ring: D, SO (outer single), T, SI (inner single), OB (outer bull, left or right half), BULL.
// m: the multiplier the dart is entered with (shown on the dart chips).
export const WALK_FIELDS = [
  { n: 11, ring: 'D', m: 2, label: 'D11' },
  { n: 11, ring: 'SO', m: 1, label: 'S11' },
  { n: 11, ring: 'T', m: 3, label: 'T11' },
  { n: 11, ring: 'SI', m: 1, label: 'S11' },
  { n: 25, ring: 'OB', side: 'L', m: 1, label: '25' },
  { n: 25, ring: 'BULL', m: 2, label: '50' },
  { n: 25, ring: 'OB', side: 'R', m: 1, label: '25' },
  { n: 6, ring: 'SI', m: 1, label: 'S6' },
  { n: 6, ring: 'T', m: 3, label: 'T6' },
  { n: 6, ring: 'SO', m: 1, label: 'S6' },
  { n: 6, ring: 'D', m: 2, label: 'D6' },
];
// The other way round: D6 to D11.
export const WALK_FIELDS_REV = [...WALK_FIELDS].reverse();
// "Rundt": the long version over the top half of the board, 11, 14, 9 … 13, 6,
// with D, S (outer), T, S (inner) on every number: 44 fields.
export const WALK_ARC_NUMBERS = [11, 14, 9, 12, 5, 20, 1, 18, 4, 13, 6];
export const WALK_ARC_FIELDS = WALK_ARC_NUMBERS.flatMap(n => [
  { n, ring: 'D', m: 2, label: `D${n}` },
  { n, ring: 'SO', m: 1, label: `S${n}` },
  { n, ring: 'T', m: 3, label: `T${n}` },
  { n, ring: 'SI', m: 1, label: `S${n}` },
]);
export const walkFields = (s) => {
  if (s && s.arc) return WALK_ARC_FIELDS;
  return s && s.reverse ? WALK_FIELDS_REV : WALK_FIELDS;
};
export const walkField = (s, p) => {
  const fields = walkFields(s);
  return fields[Math.min(s.progress[p] || 0, fields.length - 1)];
};
const RING_TEXT = { D: 'double', SO: 'ydre single', T: 'triple', SI: 'indre single', OB: 'ydre bull', BULL: 'bullseye' };
export const walkFieldText = (f) => `${f.label} · ${RING_TEXT[f.ring]}`;

// The number a Shanghai round is played on (after 20 rounds: the bull).
export const shanghaiNumber = (round) => (round <= 20 ? round : 25);
export const ATC_SEQUENCE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25];
export const atcTarget = (s, p) => ATC_SEQUENCE[Math.min(s.progress[p] || 0, ATC_SEQUENCE.length - 1)];
export const numLabel = (t) => (t === 25 ? 'BULL' : String(t));

export function freshGameLeg(game, n) {
  if (game === 'shanghai') {
    return { round: 1, points: Array.from({ length: n }, () => 0), roundScores: Array.from({ length: n }, () => ({})) };
  }
  if (game === 'bobs') {
    return {
      round: 1,
      points: Array.from({ length: n }, () => 27),
      roundScores: Array.from({ length: n }, () => ({})),
      out: Array.from({ length: n }, () => false),
    };
  }
  if (game === 'walk') {
    return { progress: Array.from({ length: n }, () => 0), points: Array.from({ length: n }, () => 0) };
  }
  if (game === 'atc') {
    return {
      progress: Array.from({ length: n }, () => 0),
      bullHits: Array.from({ length: n }, () => 0), // 25 = 1, bullseye = 2; 2 finishes
      points: Array.from({ length: n }, () => 0),
    };
  }
  return {};
}

// The number the player is aiming at right now.
export function currentNumber(s, p) {
  if (s.game === 'shanghai') return shanghaiNumber(s.round);
  if (s.game === 'atc') return atcTarget(s, p);
  if (s.game === 'walk') return walkField(s, p).n;
  if (s.game === 'bobs') return bobsNumber(s.round);
  return null;
}

// Apply one dart; returns { marked, gave, to } like Cricket's applyDart.
// `marked` is 1 when the dart counted (used for colours and hit rate).
export function applyGameDart(s, p, t, m) {
  const res = { t, m, marked: 0, gave: 0, to: [] };
  const n = currentNumber(s, p);
  if (s.game === 'shanghai') {
    const key = `r${s.round}`;
    const before = s.roundScores[p][key] || 0;
    if (t === n && m) {
      const pts = (n === 25 ? 25 : n) * m;
      s.points[p] += pts;
      s.roundScores[p][key] = before + pts;
      Object.assign(res, { marked: 1, gave: pts, to: [p] });
    } else {
      s.roundScores[p][key] = before; // marks the round as thrown
    }
    return res;
  }
  if (s.game === 'bobs') {
    const key = `r${s.round}`;
    const before = s.roundScores[p][key] || 0;
    if (t === n && m === 2) {
      const pts = bobsValue(s.round);
      s.points[p] += pts;
      s.roundScores[p][key] = before + pts;
      Object.assign(res, { marked: 1, gave: pts, to: [p] });
    } else {
      s.roundScores[p][key] = before;
    }
    return res;
  }
  if (s.game === 'walk') {
    // The dart is entered as the field itself (HIT) or a miss.
    const f = walkField(s, p);
    if (t === f.n && m === f.m && s.progress[p] < walkFields(s).length) {
      s.progress[p] += 1;
      s.points[p] = s.progress[p];
      res.marked = 1;
    }
    return res;
  }
  if (s.game === 'atc') {
    // "Kun doubles": only the double counts, one number at a time, and the bullseye finishes.
    if (s.doubles) {
      if (t === n && m === 2) {
        s.progress[p] += 1;
        s.points[p] = s.progress[p];
        res.marked = 1;
      }
      return res;
    }
    if (t === n && m) {
      const last = ATC_SEQUENCE.length - 1;
      const step = s.skip && t !== 25 ? m : 1;
      const at = s.progress[p];
      if (t === 25) {
        // The bull needs two 25s or one bullseye.
        s.bullHits[p] = Math.min(2, (s.bullHits[p] || 0) + m);
        if (s.bullHits[p] >= 2) s.progress[p] = last + 1;
      } else {
        // Skipping can take you to the bull, never past it.
        s.progress[p] = Math.min(last, at + step);
      }
      s.points[p] = s.progress[p];
      res.marked = 1;
    }
    return res;
  }
  return res;
}

// Winner decided by a single dart (Shanghai! / reached the end), else -1.
export function gameWinnerAfterDart(s, p) {
  if (s.game === 'shanghai') {
    const n = shanghaiNumber(s.round);
    const ms = new Set(s.visit.filter(d => d.t === n && d.marked).map(d => d.m));
    if (n !== 25 && ms.has(1) && ms.has(2) && ms.has(3)) return p;
    return -1;
  }
  if (s.game === 'atc') return s.progress[p] >= ATC_SEQUENCE.length ? p : -1;
  if (s.game === 'walk') return s.progress[p] >= walkFields(s).length ? p : -1;
  return -1;
}

// Shanghai: the player who throws last in a round has just finished. After the
// final round the highest total wins; a tie at the top plays on.
export function shanghaiRoundWinner(s, legStarter) {
  const n = s.players.length;
  if ((s.turn + 1) % n !== legStarter) return -1; // the round isn't over yet
  if (s.round < s.rounds) return -1;
  const top = Math.max(...s.points);
  const leaders = s.points.map((v, i) => (v === top ? i : -1)).filter(i => i >= 0);
  return leaders.length === 1 ? leaders[0] : -1;
}

// Bob's 27 after a visit: a round without a hit loses the double's value, and
// below 0 you're out. Returns the winner when the leg is decided, else -1.
export function bobsVisitEnd(s, p, legStarter) {
  const key = `r${s.round}`;
  if (!s.visit.some(d => d.marked)) {
    const val = bobsPenalty(s);
    s.points[p] -= val;
    s.roundScores[p][key] = -val;
    if (s.points[p] < 0 && bobsCanGoOut(s)) s.out[p] = true;
  }
  const n = s.players.length;
  const alive = s.players.map((x, i) => i).filter(i => !s.out[i]);
  if (n > 1 && alive.length === 1) return alive[0];
  if (!alive.length) return p;
  // Is this the last player of the round?
  const pos = (i) => (i - legStarter + n) % n;
  const next = bobsNextTurn(s, p);
  if (pos(next) > pos(p) || s.round < BOBS_ROUNDS) return -1;
  const top = Math.max(...alive.map(i => s.points[i]));
  const leaders = alive.filter(i => s.points[i] === top);
  return leaders.length === 1 ? leaders[0] : -1;
}

// The next player still in the game.
export function bobsNextTurn(s, p) {
  const n = s.players.length;
  for (let k = 1; k <= n; k++) {
    const i = (p + k) % n;
    if (!s.out[i]) return i;
  }
  return p;
}

// 1 = best. Shanghai / Bob's 27: most points (Bob's 27: players who are out come last).
// Around the Clock / 11 til 6: furthest along.
export function gameStanding(s) {
  const val = (i) => {
    if (s.game === 'atc' || s.game === 'walk') return s.progress[i];
    if (s.game === 'bobs' && s.out[i]) return -10000 + s.round;
    return s.points[i];
  };
  const n = s.players.length;
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => val(b) - val(a));
  const rank = new Array(n);
  order.forEach((p, pos) => {
    const prev = order[pos - 1];
    rank[p] = pos > 0 && val(prev) === val(p) ? rank[prev] : pos + 1;
  });
  return rank;
}

// Where the bot aims: the treble of the number (bull: the middle). In plain
// Around the Clock every hit counts the same, so it aims for the fat single.
export function gameBotAim(s, p) {
  if (s.game === 'bobs' || (s.game === 'atc' && s.doubles)) {
    const n = currentNumber(s, p);
    return n === 25 ? { t: 25, ring: 'DB' } : { t: n, ring: 'D' };
  }
  if (s.game === 'walk') {
    const f = walkField(s, p);
    return { t: f.n, ring: { D: 'D', SO: 'S', T: 'T', SI: 'SI', OB: 'SB', BULL: 'DB' }[f.ring] };
  }
  const n = currentNumber(s, p);
  if (n === 25) return { t: 25, ring: 'SB' };
  if (s.game === 'atc' && !s.skip) return { t: n, ring: 'S' };
  return { t: n, ring: 'T' };
}

// A simulated dart (dartBot.throwDart) as { t, m }.
export function dartToHit(dart) {
  if (dart.ring === 'DB') return { t: 25, m: 2 };
  if (dart.ring === 'SB') return { t: 25, m: 1 };
  const m = { S: 1, D: 2, T: 3 }[dart.ring] || 0;
  return m ? { t: dart.n, m } : { t: 0, m: 0 };
}

// 11 til 6: did a simulated dart land in the field the bot aimed at?
export function walkDartToHit(dart, f, rTrebleIn) {
  if (f.ring === 'OB') return dart.ring === 'SB' ? { t: 25, m: 1 } : { t: 0, m: 0 };
  if (f.ring === 'BULL') return dart.ring === 'DB' ? { t: 25, m: 2 } : { t: 0, m: 0 };
  if (dart.n !== f.n) return { t: 0, m: 0 };
  const inner = dart.ring === 'S' && dart.dist < rTrebleIn;
  const ok = (f.ring === 'D' && dart.ring === 'D') || (f.ring === 'T' && dart.ring === 'T')
    || (f.ring === 'SO' && dart.ring === 'S' && !inner) || (f.ring === 'SI' && inner);
  return ok ? { t: f.n, m: f.m } : { t: 0, m: 0 };
}

// The input buttons for the current number.
export function quickKeys(n) {
  if (n === 25) return [{ t: 25, m: 1, label: '25' }, { t: 25, m: 2, label: 'BULL' }];
  return [{ t: n, m: 1, label: String(n) }, { t: n, m: 2, label: `D${n}` }, { t: n, m: 3, label: `T${n}` }];
}

// "7", "BULL", "BULL ½" (one 25 hit) or "I mål".
export function atcStatus(s, i) {
  if (s.progress[i] >= ATC_SEQUENCE.length) return 'I mål';
  const t = atcTarget(s, i);
  if (s.doubles) return t === 25 ? 'BULL' : `D${t}`;
  if (t === 25 && (s.bullHits || [])[i] >= 1) return 'BULL ½';
  return numLabel(t);
}

const pct = (a, b) => (b ? `${Math.round((a / b) * 100)}%` : '–');

export function gameStatRows(s, freshStats) {
  const per = (fn) => s.players.map((p, i) => fn(s.stats[i] || freshStats(), i));
  if (s.game === 'shanghai') {
    return [
      { label: 'Point pr. runde', values: per(st => (st.visits ? (st.given / st.visits).toFixed(1) : '–')) },
      { label: 'Træfprocent', values: per(st => pct(st.marks, st.darts)) },
      { label: 'Triples', values: per(st => st.triples) },
      { label: 'Pile', values: per(st => st.darts) },
    ];
  }
  if (s.game === 'bobs') {
    return [
      { label: 'Status', values: per((st, i) => (s.out[i] ? 'Ude' : 'Med')) },
      { label: 'Double-%', values: per(st => pct(st.marks, st.darts)) },
      { label: 'Ramte doubles', values: per(st => st.marks) },
      { label: 'Pile', values: per(st => st.darts) },
    ];
  }
  if (s.game === 'walk') {
    return [
      { label: 'Nået til', values: per((st, i) => (s.progress[i] >= walkFields(s).length ? 'I mål' : walkField(s, i).label)) },
      { label: 'Felter', values: per((st, i) => `${s.progress[i]}/${walkFields(s).length}`) },
      { label: 'Træfprocent', values: per(st => pct(st.marks, st.darts)) },
      { label: 'Pile', values: per(st => st.darts) },
    ];
  }
  return [
    { label: 'Nået til', values: per((st, i) => atcStatus(s, i)) },
    { label: 'Træfprocent', values: per(st => pct(st.marks, st.darts)) },
    { label: 'Triples', values: per(st => st.triples) },
    { label: 'Pile', values: per(st => st.darts) },
  ];
}

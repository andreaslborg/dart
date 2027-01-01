// Sets: a set is won by the first to LEGS_PER_SET legs; the match by the first to `setsToWin` sets.
// setsToWin = 0 means the plain legs format (first to `legsToWin` legs, 0 = no limit).
export const LEGS_PER_SET = 3;

const sum = (a) => (a || []).reduce((t, v) => t + (v || 0), 0);

// State after side `w` wins a leg. Arrays are copied, never changed in place.
// `legs` is always the total legs won in the match (used for stats and history).
export function afterLegWin(st, w, cfg) {
  const legs = [...st.legs];
  let sets = [...(st.sets || legs.map(() => 0))];
  let setLegs = [...(st.setLegs || legs.map(() => 0))];
  legs[w] = (legs[w] || 0) + 1;
  let setWon = false;
  let matchWon = false;
  // cfg.playOn: the match was decided, but the players chose to keep playing (no end).
  if (cfg.setsToWin > 0) {
    setLegs[w] = (setLegs[w] || 0) + 1;
    if (setLegs[w] >= (cfg.legsPerSet || LEGS_PER_SET)) {
      sets[w] = (sets[w] || 0) + 1;
      setLegs = setLegs.map(() => 0);
      setWon = true;
      matchWon = !cfg.playOn && sets[w] >= cfg.setsToWin;
    }
  } else {
    matchWon = !cfg.playOn && cfg.legsToWin > 0 && legs[w] >= cfg.legsToWin;
  }
  return { legs, sets, setLegs, setWon, matchWon };
}

// Which side (0-based) starts the next leg. In sets the start of each set rotates,
// and within a set the legs rotate from that player (as on TV). `first` = match starter.
export function nextLegStarter(first, n, { setsToWin, sets, setLegs, legNo }) {
  if (setsToWin > 0) return (first + sum(sets) + sum(setLegs)) % n;
  return (first + legNo - 1) % n;
}

// Set number and leg-in-set of the leg being played (1-based).
export function setPosition(sets, setLegs) {
  return { setNo: sum(sets) + 1, legInSet: sum(setLegs) + 1 };
}

export const formatLabel = (legsToWin, setsToWin) => {
  if (setsToWin > 0) return `Først til ${setsToWin} ${setsToWin === 1 ? 'set' : 'sets'}`;
  if (legsToWin > 0) return `Først til ${legsToWin} ${legsToWin === 1 ? 'leg' : 'legs'}`;
  return 'Ingen grænse';
};

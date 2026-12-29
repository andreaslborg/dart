// Helpers for entering an X01 visit: the "+" calculator for the normal keypad,
// and dart-by-dart entry with the finish that's left.
import { ref, computed, watch, onScopeDispose } from 'vue';

// ---------- "+" calculator: 60 + 19 + 3 → 82 ----------
// `current` is the page's own score ref (what's being typed now).
export function useCalc(current) {
  const terms = ref([]);
  const num = (v) => {
    const n = parseInt(String(v || '').trim(), 10);
    return Number.isNaN(n) ? 0 : n;
  };
  const total = computed(() => terms.value.reduce((a, b) => a + b, 0) + num(current.value));
  const active = computed(() => terms.value.length > 0);
  const text = computed(() => {
    if (!terms.value.length) return '';
    const cur = String(current.value || '').trim();
    return `${[...terms.value, ...(cur ? [cur] : [])].join(' + ')} = ${total.value}`;
  });
  // Add what's typed as a term and start the next one.
  const plus = () => {
    const cur = String(current.value || '').trim();
    if (!cur) return;
    terms.value = [...terms.value, num(cur)];
    current.value = '';
  };
  // Delete a digit; when the number is empty, step back into the previous term.
  const del = () => {
    const cur = String(current.value || '');
    if (cur.length) {
      current.value = cur.slice(0, -1);
    } else if (terms.value.length) {
      const t = [...terms.value];
      current.value = String(t.pop());
      terms.value = t;
    }
  };
  // Before submitting: put the sum in the score field.
  const finalize = () => {
    if (!terms.value.length) return;
    current.value = String(total.value);
    terms.value = [];
  };
  const clear = () => { terms.value = []; };
  return { terms, total, active, text, plus, del, finalize, clear };
}

// ---------- dart by dart ----------
export const dartValue = (d) => (d && d.n ? (d.n === 25 ? 25 * d.m : d.n * d.m) : 0);
export const dartName = (d) => {
  if (!d || !d.n) return '–';
  if (d.n === 25) return d.m === 2 ? 'BULL' : '25';
  return `${d.m === 3 ? 'T' : d.m === 2 ? 'D' : ''}${d.n}`;
};

// Every dart you can throw, with a preference order for checkouts.
const DARTS = (() => {
  const out = [];
  for (let n = 20; n >= 1; n--) out.push({ n, m: 3 });
  out.push({ n: 25, m: 2 });
  out.push({ n: 25, m: 1 });
  for (let n = 20; n >= 1; n--) out.push({ n, m: 1 });
  for (let n = 20; n >= 1; n--) out.push({ n, m: 2 });
  return out;
})();
const FINISHERS = [...DARTS.filter(d => d.m === 2)];
const FAV_DOUBLES = [20, 16, 18, 12, 10, 8, 19, 14, 17, 15, 6, 13, 11, 9, 7, 5, 4, 3, 2, 1];
const finishScore = (d) => (d.n === 25 ? 30 : FAV_DOUBLES.indexOf(d.n));

// A way to finish `rem` with at most `darts` darts (ending on a double when
// doubleOut), or null. Fewest darts first, then the friendliest double.
export function finishFor(rem, darts, doubleOut = true) {
  if (rem <= 0 || darts <= 0) return null;
  const last = doubleOut ? FINISHERS : DARTS;
  const sorted = [...last].sort((a, b) => finishScore(a) - finishScore(b));
  for (let k = 1; k <= darts; k++) {
    for (const f of sorted) {
      const left = rem - dartValue(f);
      if (k === 1) {
        if (left === 0) return [f];
        continue;
      }
      if (left <= 0) continue;
      if (k === 2) {
        const a = DARTS.find(d => dartValue(d) === left);
        if (a) return [a, f];
        continue;
      }
      for (const a of DARTS) {
        const l2 = left - dartValue(a);
        if (l2 <= 0) continue;
        const b = DARTS.find(d => dartValue(d) === l2);
        if (b) return [a, b, f];
      }
    }
  }
  return null;
}

// ---------- queue: enter your score while it isn't your turn ----------
// `ready(item)` turns true when the queued score may be entered.
// Then it waits `delay` seconds (so you can still cancel) and calls fire(item).
export function useScoreQueue({ ready, fire, delay = 3 }) {
  const queued = ref(null); // { value, label?, player? }
  const countdown = ref(0);
  let timer = null;
  const stop = () => {
    clearInterval(timer);
    timer = null;
    countdown.value = 0;
  };
  const clear = () => {
    stop();
    queued.value = null;
  };
  const enqueue = (item) => {
    stop();
    queued.value = item;
  };
  // ready(item) → true when the queued item may be entered now
  watch(() => Boolean(queued.value) && Boolean(ready(queued.value)), (ok) => {
    if (!ok) {
      if (timer) stop();
      return;
    }
    if (timer) return;
    countdown.value = delay;
    timer = setInterval(() => {
      countdown.value -= 1;
      if (countdown.value <= 0) {
        const item = queued.value;
        stop();
        queued.value = null;
        if (item) fire(item);
      }
    }, 1000);
  });
  onScopeDispose(stop);
  return { queued, countdown, enqueue, clear };
}

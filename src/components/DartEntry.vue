<template>
  <div class="dart-entry" :class="{ off: disabled }" :style="{ '--c': color || 'var(--accent)' }">
    <!-- the three darts, what's scored and what's left -->
    <div class="de-status" aria-live="polite">
      <div class="de-darts">
        <span v-for="k in 3" :key="'d' + k" class="de-dart" :class="{ empty: !darts[k - 1], next: k - 1 === darts.length && !done }">
          {{ darts[k - 1] ? dartName(darts[k - 1]) : '–' }}
        </span>
      </div>
      <div class="de-sum">
        <span class="de-scored">{{ scored }}</span>
        <span class="de-left">
          <template v-if="bustReason">BUST</template>
          <template v-else>Mangler {{ left }}</template>
        </span>
      </div>
    </div>
    <p class="de-hint" :class="{ bust: bustReason, none: !finish && !bustReason }">
      <template v-if="bustReason">{{ bustReason }}</template>
      <template v-else-if="left === 0">Checkout!</template>
      <template v-else-if="dartsLeft === 0">Runden er slut</template>
      <template v-else-if="finish">Luk: <strong>{{ finish.map(dartName).join(' · ') }}</strong></template>
      <template v-else-if="left <= 170 && dartsLeft > 0">Kan ikke lukkes med {{ dartsLeft }} {{ dartsLeft === 1 ? 'pil' : 'pile' }}</template>
      <template v-else>{{ dartsLeft }} {{ dartsLeft === 1 ? 'pil' : 'pile' }} tilbage</template>
    </p>

    <div class="de-mult" role="group" aria-label="Ring">
      <button v-for="m in [1, 2, 3]" :key="'m' + m" type="button" :class="{ selected: mult === m }" :disabled="disabled || done" @click="mult = m">
        {{ ['Single', 'Double', 'Triple'][m - 1] }}
      </button>
    </div>
    <div class="keypad de-pad">
      <button
        v-for="n in 20" :key="'n' + n" type="button" class="key"
        :class="{ hint: finish && finish[0] && finish[0].n === n && finish[0].m === mult }"
        :disabled="disabled || done" @click="dart(n)"
      >{{ prefix }}{{ n }}</button>
      <button type="button" class="key" :disabled="disabled || done || mult === 3" @click="dart(25)">{{ mult === 2 ? 'BULL' : '25' }}</button>
      <button type="button" class="key miss" :disabled="disabled || done" @click="dart(0)">MISS</button>
      <button type="button" class="key" aria-label="Fortryd pil" :disabled="disabled || !darts.length" @click="undo">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z" /><path d="M17 9l-5 6M12 9l5 6" /></svg>
      </button>
      <button type="button" class="key enter" :class="{ queue }" :disabled="disabled" @click="submit">{{ queue ? 'SÆT I KØ' : 'ENTER' }}</button>
    </div>
  </div>
</template>

<script>
import { ref, computed, watch } from 'vue';
import { buzz } from '@/settings';
import { dartValue, dartName, finishFor } from '@/x01Entry';

// Dart-by-dart entry for X01. Emits `visit` with the total to submit when the
// visit is over (3 darts, checkout or bust). A finish that isn't on a double
// (with double-out) is a bust: then the total is sent as remaining + 1, which
// every scoreboard treats as a bust.
export default {
  name: 'DartEntry',
  props: {
    remaining: { type: Number, required: true },
    doubleOut: { type: Boolean, default: true },
    disabled: { type: Boolean, default: false },
    color: { type: String, default: '' },
    // Not this phone's turn: the visit goes in the queue (orange button).
    queue: { type: Boolean, default: false },
  },
  emits: ['visit'],
  setup(props, { emit }) {
    const darts = ref([]);
    const mult = ref(1);
    let timer = null;

    const scored = computed(() => darts.value.reduce((a, d) => a + dartValue(d), 0));
    const leftRaw = computed(() => props.remaining - scored.value);
    const lastDart = computed(() => darts.value[darts.value.length - 1]);
    const bustReason = computed(() => {
      const l = leftRaw.value;
      if (l < 0) return `Over med ${-l}`;
      if (props.doubleOut && l === 1) return 'Der kan ikke lukkes på 1';
      if (props.doubleOut && l === 0 && lastDart.value && lastDart.value.m !== 2) return 'Sidste pil skal være en double';
      return '';
    });
    const left = computed(() => Math.max(0, leftRaw.value));
    const dartsLeft = computed(() => 3 - darts.value.length);
    const done = computed(() => darts.value.length >= 3 || leftRaw.value <= 0 || Boolean(bustReason.value));
    const finish = computed(() => (done.value ? null : finishFor(left.value, dartsLeft.value, props.doubleOut)));
    const prefix = computed(() => (mult.value === 3 ? 'T' : mult.value === 2 ? 'D' : ''));

    const send = () => {
      clearTimeout(timer);
      const total = bustReason.value && leftRaw.value === 0 ? props.remaining + 1 : scored.value;
      darts.value = [];
      mult.value = 1;
      emit('visit', total);
    };
    // The visit ends by itself after the third dart, a checkout or a bust (a short pause to see it).
    watch(done, (d) => {
      clearTimeout(timer);
      if (d) timer = setTimeout(send, 700);
    });
    // A new turn (or a new leg) starts fresh.
    watch(() => props.remaining, () => {
      clearTimeout(timer);
      darts.value = [];
      mult.value = 1;
    });

    const dart = (n) => {
      if (props.disabled || done.value) return;
      buzz();
      darts.value = [...darts.value, n ? { n, m: n === 25 ? Math.min(mult.value, 2) : mult.value } : { n: 0, m: 0 }];
      mult.value = 1;
    };
    const undo = () => {
      if (!darts.value.length) return;
      buzz();
      clearTimeout(timer);
      darts.value = darts.value.slice(0, -1);
    };
    // ENTER: the darts not entered count as misses.
    const submit = () => {
      if (props.disabled) return;
      buzz();
      send();
    };

    return { darts, mult, scored, left, dartsLeft, done, finish, bustReason, prefix, dartName, dart, undo, submit };
  },
};
</script>

<style scoped>
.dart-entry {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
}

.dart-entry.off {
  opacity: 0.55;
}

.de-status {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 12px;
  background: var(--surface);
  box-shadow: inset 3px 0 0 var(--c);
}

.de-darts {
  display: flex;
  gap: 6px;
}

.de-dart {
  min-width: 48px;
  height: 38px;
  padding: 0 6px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--key);
  color: var(--text);
  font-family: var(--display);
  font-weight: 800;
  font-size: 19px;
}

.de-dart.empty {
  background: transparent;
  border: 1px dashed var(--line);
  color: var(--faint);
  font-size: 14px;
}

.de-dart.next {
  border-color: var(--c);
  color: var(--c);
}

.de-sum {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  line-height: 1;
}

.de-scored {
  font-family: var(--display);
  font-weight: 800;
  font-size: 30px;
}

.de-left {
  margin-top: 3px;
  font-size: 13px;
  font-weight: 600;
  color: var(--muted);
  white-space: nowrap;
}

.de-hint {
  margin: -2px 2px 0;
  min-height: 18px;
  font-size: 14px;
  color: var(--soft);
}

.de-hint strong {
  font-family: var(--display);
  font-size: 17px;
  letter-spacing: 0.02em;
  color: var(--c);
}

.de-hint.bust {
  color: var(--danger);
  font-weight: 700;
}

.de-hint.none {
  color: var(--muted);
}

.de-mult {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 4px;
  padding: 4px;
  border-radius: 12px;
  background: var(--surface);
}

.de-mult button {
  height: 38px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--muted);
  font-family: var(--display);
  font-weight: 700;
  font-size: 17px;
  text-transform: uppercase;
  cursor: pointer;
}

.de-mult button.selected {
  background: var(--accent);
  color: var(--on-accent);
}

.de-pad {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}

.de-pad .key {
  height: 46px;
  border: 0;
  border-radius: 10px;
  background: var(--key);
  color: var(--text);
  font-family: var(--display);
  font-weight: 700;
  font-size: 19px;
  cursor: pointer;
  padding: 0;
}

.de-pad .key:disabled {
  opacity: 0.4;
  cursor: default;
}

.de-pad .key.hint {
  box-shadow: inset 0 0 0 2px var(--c);
}

.de-pad .key.miss {
  background: var(--key2);
  font-size: 14px;
  color: var(--soft);
}

.de-pad .key.enter {
  grid-column: span 2;
  background: var(--c);
  color: var(--on-accent);
  font-size: 20px;
  font-weight: 800;
}

.de-pad .key.enter.queue {
  background: var(--gold);
  color: var(--on-gold);
  font-size: 17px;
}
</style>
